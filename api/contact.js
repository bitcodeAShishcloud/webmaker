'use strict';

/**
 * POST /api/contact - SMTP lead-capture endpoint for the Webmaker site.
 *
 * Deployed as a Vercel Node function. When enabled as CONFIG.formEndpoint, the
 * form posts JSON here and the lead is delivered over SMTP to the company
 * mailbox (CONTACT_TO, default sales@webmaker.bond). By default the site's HTML
 * forms submit directly to Web3Forms (https://api.web3forms.com/submit).
 *
 * Required environment variables (Vercel -> Project -> Settings -> Environment):
 *   SMTP_HOST    SMTP server hostname
 *   SMTP_PORT    465 (implicit TLS) or 587 (STARTTLS); default 587
 *   SMTP_USER    mailbox login, normally sales@webmaker.bond
 *   SMTP_PASS    mailbox password / app password (Secret, never committed)
 *   SMTP_SECURE  'true'/'false'; defaults to true when SMTP_PORT is 465
 *   CONTACT_TO   recipient; default sales@webmaker.bond
 *   CONTACT_FROM envelope From; default SMTP_USER
 */

const MAX_BODY_BYTES = 16 * 1024;
const RATE_WINDOW_MS = 10 * 60 * 1000;
const RATE_MAX = 5;
const DEFAULT_TO = 'sales@webmaker.bond';

// Best-effort per-instance limiter. Vercel may run several instances; this
// stops casual form spam, not a distributed attack.
const hits = new Map();

const ALLOWED_ORIGINS = new Set([
  'https://webmaker.bond',
  'https://www.webmaker.bond'
]);

const INTERESTS = new Set([
  'Website', 'Online store', 'Mobile app development', 'SEO', 'Google & Meta ads',
  'Social media', 'Local business growth', 'Email marketing', 'Brand identity',
  'Hosting & care', 'Not sure yet', 'General'
]);

function json(res, status, payload) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.end(JSON.stringify(payload));
}

function allowOrigin(origin) {
  if (!origin) return true; // same-origin fetches may omit Origin
  if (ALLOWED_ORIGINS.has(origin)) return true;
  // Local previews only; never in production.
  return process.env.VERCEL_ENV !== 'production' &&
    /^http:\/\/(?:127\.0\.0\.1|localhost)(?::\d+)?$/.test(origin);
}

function cleanLine(value, max) {
  if (typeof value !== 'string') return '';
  return value.replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max);
}

function cleanMessage(value, max) {
  if (typeof value !== 'string') return '';
  return value
    .replace(/\r\n?/g, '\n')
    .replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g, ' ')
    .trim()
    .slice(0, max);
}

function isEmail(value) {
  return value.length <= 160 && /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value);
}

async function readBody(req) {
  if (req.body && typeof req.body === 'object' && !Buffer.isBuffer(req.body)) return req.body;
  let raw = '';
  if (typeof req.body === 'string') raw = req.body;
  else if (Buffer.isBuffer(req.body)) raw = req.body.toString('utf8');
  else {
    for await (const chunk of req) {
      raw += chunk;
      if (Buffer.byteLength(raw) > MAX_BODY_BYTES) throw new Error('too_large');
    }
  }
  if (Buffer.byteLength(raw) > MAX_BODY_BYTES) throw new Error('too_large');
  if (!raw.trim()) return {};
  const type = String(req.headers['content-type'] || '');
  if (type.includes('application/x-www-form-urlencoded')) {
    return Object.fromEntries(new URLSearchParams(raw));
  }
  return JSON.parse(raw);
}

function smtpConfig() {
  const host = process.env.SMTP_HOST;
  const port = Number(process.env.SMTP_PORT || 587);
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;
  if (!host || !user || !pass) return null;
  const secure = process.env.SMTP_SECURE
    ? process.env.SMTP_SECURE === 'true'
    : port === 465;
  return { host, port, secure, auth: { user, pass } };
}

function rateLimited(ip) {
  const now = Date.now();
  const entry = hits.get(ip);
  if (!entry || entry.resetAt <= now) {
    hits.set(ip, { count: 1, resetAt: now + RATE_WINDOW_MS });
    return false;
  }
  entry.count += 1;
  return entry.count > RATE_MAX;
}

function escapeHtml(value) {
  return value.replace(/[&<>"']/g, (ch) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[ch]));
}

function validate(data) {
  const lead = {
    name: cleanLine(data.name, 80),
    email: cleanLine(data.email, 160),
    phone: cleanLine(data.phone, 20),
    company: cleanLine(data.company, 100),
    website: cleanLine(data.website, 200),
    interest: cleanLine(data.interest, 60),
    budget: cleanLine(data.budget, 60),
    adSpend: cleanLine(data.ad_spend, 60),
    whatsapp: cleanLine(data.whatsapp, 20),
    message: cleanMessage(data.message, 1200),
    consent: data.consent === true || data.consent === 'true' || data.consent === 'on'
  };
  const errors = [];
  if (lead.name.length < 2) errors.push('name');
  if (!isEmail(lead.email)) errors.push('email');
  if (!lead.consent) errors.push('consent');
  if (lead.message.length > 1200) errors.push('message');
  return { lead, errors };
}

function buildMessage(lead) {
  const interest = INTERESTS.has(lead.interest) ? lead.interest : (lead.interest || 'General');
  const rows = [
    ['Name', lead.name],
    ['Email', lead.email],
    ['Phone / WhatsApp', lead.phone],
    ['Company', lead.company],
    ['Website', lead.website],
    ['Interested in', interest],
    ['Budget', lead.budget],
    ['Monthly ad spend', lead.adSpend],
    ['WhatsApp', lead.whatsapp]
  ].filter((row) => row[1]);

  const text = rows.map(([k, v]) => k + ': ' + v).join('\n') +
    '\n\nMessage:\n' + (lead.message || '-') +
    '\n\nConsent: yes (Privacy Policy accepted)\nSource: webmaker.bond website form';

  const html = '<h2>New website enquiry</h2><table cellpadding="4">' +
    rows.map(([k, v]) => '<tr><th align="left">' + escapeHtml(k) + '</th><td>' +
      escapeHtml(v) + '</td></tr>').join('') +
    '</table><p><strong>Message</strong><br>' +
    escapeHtml(lead.message || '-').replace(/\n/g, '<br>') +
    '</p><p>Consent: yes (Privacy Policy accepted)<br>Source: webmaker.bond website form</p>';

  return {
    subject: 'Website enquiry: ' + interest + ' - ' + lead.name,
    text,
    html,
    interest
  };
}

async function sendSmtp(smtp, lead, mail) {
  const nodemailer = require('nodemailer');
  const transport = nodemailer.createTransport({
    host: smtp.host,
    port: smtp.port,
    secure: smtp.secure,
    auth: smtp.auth,
    connectionTimeout: 8000,
    greetingTimeout: 8000,
    socketTimeout: 10000
  });
  await transport.sendMail({
    from: cleanLine(process.env.CONTACT_FROM, 160) || smtp.auth.user,
    to: cleanLine(process.env.CONTACT_TO, 160) || DEFAULT_TO,
    replyTo: lead.email,
    subject: mail.subject,
    text: mail.text,
    html: mail.html
  });
}

async function handler(req, res) {
  if (req.method === 'OPTIONS') {
    res.statusCode = 204;
    res.setHeader('Allow', 'POST, OPTIONS');
    res.end();
    return;
  }
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST, OPTIONS');
    json(res, 405, { ok: false, error: 'method_not_allowed' });
    return;
  }

  const origin = req.headers.origin;
  if (!allowOrigin(origin)) {
    json(res, 403, { ok: false, error: 'origin_not_allowed' });
    return;
  }

  const smtp = smtpConfig();
  if (!smtp) {
    // The frontend turns this into the mailto/WhatsApp fallback.
    json(res, 503, { ok: false, error: 'not_configured' });
    return;
  }

  let data;
  try {
    data = await readBody(req);
  } catch (err) {
    const tooLarge = err && err.message === 'too_large';
    json(res, tooLarge ? 413 : 400, { ok: false, error: tooLarge ? 'too_large' : 'invalid_json' });
    return;
  }

  // Honeypot: answer 200 so bots do not learn, but send nothing.
  if (cleanLine(data.company_url, 200) || data.botcheck === true || cleanLine(String(data.botcheck || ''), 200)) {
    json(res, 200, { ok: true });
    return;
  }

  const { lead, errors } = validate(data);
  if (errors.length) {
    json(res, 400, { ok: false, error: 'validation_failed', fields: errors });
    return;
  }

  const forwarded = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim();
  if (rateLimited(forwarded || 'unknown')) {
    json(res, 429, { ok: false, error: 'rate_limited' });
    return;
  }

  const mail = buildMessage(lead);
  try {
    await sendSmtp(smtp, lead, mail);
  } catch (err) {
    // Log the SMTP code only - never credentials or the full lead.
    console.error('contact: SMTP send failed', (err && (err.code || err.command)) || 'unknown');
    json(res, 502, { ok: false, error: 'send_failed' });
    return;
  }

  json(res, 200, { ok: true });
}

module.exports = handler;
module.exports.__test = { validate, buildMessage, resetRateLimit: () => hits.clear() };
