// Local test harness for api/contact.js: a real SMTP conversation against an
// in-process smtp-server, no network and no real mailbox.
//
//   npm install
//   npm run test:contact

import test from 'node:test';
import assert from 'node:assert/strict';
import { Readable } from 'node:stream';
import smtpServerPkg from 'smtp-server';
import contactHandler from '../api/contact.js';

const { SMTPServer } = smtpServerPkg;
const { resetRateLimit } = contactHandler.__test;

const messages = [];
let server;

function startServer() {
  return new Promise((resolve, reject) => {
    server = new SMTPServer({
      authOptional: true,
      disabledCommands: ['STARTTLS'],
      onAuth(auth, session, callback) {
        callback(null, { user: auth.username || 'test' });
      },
      onData(stream, session, callback) {
        let raw = '';
        stream.on('data', (chunk) => { raw += chunk.toString('utf8'); });
        stream.on('end', () => {
          messages.push({ raw, envelope: session.envelope });
          callback();
        });
      }
    });
    server.on('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const port = server.server.address().port;
      process.env.SMTP_HOST = '127.0.0.1';
      process.env.SMTP_PORT = String(port);
      process.env.SMTP_USER = 'sales@webmaker.bond';
      process.env.SMTP_PASS = 'test-only';
      process.env.CONTACT_TO = 'sales@webmaker.bond';
      process.env.CONTACT_FROM = 'sales@webmaker.bond';
      process.env.VERCEL_ENV = 'test';
      resolve();
    });
  });
}

function invoke({ method = 'POST', body = {}, headers = {}, rawBody } = {}) {
  return new Promise((resolve, reject) => {
    const payload = rawBody !== undefined ? rawBody : JSON.stringify(body);
    const req = Readable.from([Buffer.from(payload)]);
    req.method = method;
    req.headers = { 'content-type': 'application/json', 'x-forwarded-for': '203.0.113.7', ...headers };
    const res = {
      statusCode: 200,
      headers: {},
      setHeader(key, value) { this.headers[key.toLowerCase()] = value; },
      end(chunk) {
        let parsed = null;
        if (chunk) {
          try { parsed = JSON.parse(chunk.toString()); } catch { parsed = chunk.toString(); }
        }
        resolve({ status: this.statusCode, headers: this.headers, body: parsed });
      }
    };
    Promise.resolve(contactHandler(req, res)).catch(reject);
  });
}

const validLead = {
  name: 'Asha Rao',
  email: 'asha@example.com',
  phone: '+91 98765 43210',
  company: 'Asha Foods',
  interest: 'Online store',
  budget: 'INR 60,000 - 1,00,000',
  message: 'We sell snacks and want a store.\nPlease advise.',
  consent: true
};

test.before(async () => {
  await startServer();
});

test.after(() => new Promise((resolve) => server.close(resolve)));

test.beforeEach(() => {
  messages.length = 0;
  resetRateLimit();
});

test('delivers a valid lead over SMTP', async () => {
  const res = await invoke({ body: validLead });
  assert.equal(res.status, 200);
  assert.deepEqual(res.body, { ok: true });
  assert.equal(messages.length, 1);
  const mail = messages[0];
  assert.equal(mail.envelope.mailFrom.address, 'sales@webmaker.bond');
  assert.deepEqual(mail.envelope.rcptTo.map((r) => r.address), ['sales@webmaker.bond']);
  assert.match(mail.raw, /^To: sales@webmaker\.bond$/m);
  assert.match(mail.raw, /^Reply-To: asha@example\.com$/m);
  assert.match(mail.raw, /^Subject: Website enquiry: Online store - Asha Rao$/m);
  assert.match(mail.raw, /We sell snacks and want a store\./);
  assert.match(mail.raw, /Consent: yes/);
});

test('rejects a lead without consent and sends nothing', async () => {
  const res = await invoke({ body: { ...validLead, consent: false } });
  assert.equal(res.status, 400);
  assert.deepEqual(res.body.fields, ['consent']);
  assert.equal(messages.length, 0);
});

test('rejects an invalid email and sends nothing', async () => {
  const res = await invoke({ body: { ...validLead, email: 'asha@' } });
  assert.equal(res.status, 400);
  assert.deepEqual(res.body.fields, ['email']);
  assert.equal(messages.length, 0);
});

test('honeypot submissions get 200 but are not sent', async () => {
  const res = await invoke({ body: { ...validLead, company_url: 'https://spam.example' } });
  assert.equal(res.status, 200);
  assert.deepEqual(res.body, { ok: true });
  assert.equal(messages.length, 0);
});

test('rejects non-POST methods', async () => {
  const res = await invoke({ method: 'GET' });
  assert.equal(res.status, 405);
  assert.equal(res.headers.allow, 'POST, OPTIONS');
});

test('rejects a foreign origin', async () => {
  const res = await invoke({ headers: { origin: 'https://evil.example' }, body: validLead });
  assert.equal(res.status, 403);
  assert.equal(messages.length, 0);
});

test('accepts the production origin', async () => {
  const res = await invoke({ headers: { origin: 'https://webmaker.bond' }, body: validLead });
  assert.equal(res.status, 200);
  assert.equal(messages.length, 1);
});

test('rejects an oversized body', async () => {
  const res = await invoke({ rawBody: JSON.stringify({ message: 'x'.repeat(17 * 1024) }) });
  assert.equal(res.status, 413);
});

test('returns 503 when SMTP is not configured', async () => {
  const saved = process.env.SMTP_HOST;
  delete process.env.SMTP_HOST;
  const res = await invoke({ body: validLead });
  process.env.SMTP_HOST = saved;
  assert.equal(res.status, 503);
  assert.equal(res.body.error, 'not_configured');
});

test('returns 502 when the SMTP server rejects the message', async () => {
  process.env.SMTP_PORT = '1'; // nothing listens here
  const res = await invoke({ body: validLead });
  process.env.SMTP_PORT = String(server.server.address().port);
  assert.equal(res.status, 502);
  assert.equal(res.body.error, 'send_failed');
});

test('rate limits after five accepted submissions per IP', async () => {
  for (let i = 0; i < 5; i += 1) {
    const res = await invoke({ body: validLead });
    assert.equal(res.status, 200);
  }
  const blocked = await invoke({ body: validLead });
  assert.equal(blocked.status, 429);
  assert.equal(messages.length, 5);
});
