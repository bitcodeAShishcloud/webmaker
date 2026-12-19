// Webmaker Digital Solutions - site interactions (no dependencies)

(function () {
  'use strict';

  // ---------------------------------------------------------------
  // LAUNCH CONFIG - fill these in at launch (see README "Launch checklist")
  // ---------------------------------------------------------------
  var CONFIG = {
    contactEmail: 'sales@webmaker.bond',
    // WhatsApp number in international format, digits only, e.g. '919876543210'.
    // Leave empty to hide the WhatsApp button.
    whatsappNumber: '918303511792',
    // Lead form backend, in priority order:
    // 1. Web3Forms - used automatically when the HTML form action points to
    //    https://api.web3forms.com/submit and contains a hidden access_key input.
    // 2. formEndpoint - the SMTP-backed function in api/contact.js,
    //    or any JSON POST endpoint (Formspree, Resend, your own API).
    // 3. EmailJS - used when neither Web3Forms nor formEndpoint is active and all three keys below are set.
    // 4. None - the form opens a prefilled email draft instead.
    formEndpoint: '/api/contact',
    // EmailJS (https://www.emailjs.com) - no SDK needed, see README for setup.
    // Template variables sent: from_name, from_email, website, interest, message, consent,
    // plus phone, company, budget, ad_spend, whatsapp when the visitor fills them.
    emailjsServiceId: '', // Email Services > Service ID
    emailjsTemplateId: '', // Email Templates > Template ID
    emailjsPublicKey: '', // Account > General > Public Key
    // GA4 measurement ID, e.g. 'G-XXXXXXXXXX'. Analytics loads only after cookie consent.
    ga4Id: ''
  };

  // ---------------------------------------------------------------
  // Analytics events - silently dropped until GA4 is loaded (consent).
  // ---------------------------------------------------------------
  function track(eventName, params) {
    if (typeof window.gtag !== 'function') return;
    window.gtag('event', eventName, params || {});
  }

  // Mobile nav toggle
  var toggle = document.getElementById('nav-toggle');
  var nav = document.getElementById('primary-nav');
  if (toggle && nav) {
    toggle.addEventListener('click', function () {
      var open = nav.classList.toggle('open');
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
    nav.addEventListener('click', function (e) {
      if (e.target.closest('a')) {
        nav.classList.remove('open');
        toggle.setAttribute('aria-expanded', 'false');
      }
    });
  }

  // WhatsApp button (only with a configured number)
  var waBtn = document.getElementById('whatsapp-btn');
  if (waBtn && CONFIG.whatsappNumber) {
    waBtn.href = 'https://wa.me/' + CONFIG.whatsappNumber + '?text=' +
      encodeURIComponent('Hi Webmaker, I would like to talk about my website.');
    waBtn.hidden = false;
  }

  // Outbound intent events: WhatsApp and audit CTA clicks on any page.
  document.addEventListener('click', function (e) {
    var link = e.target && e.target.closest ? e.target.closest('a') : null;
    if (!link) return;
    var href = link.getAttribute('href') || '';
    if (href.indexOf('wa.me') > -1) {
      track('whatsapp_click', { link_url: href, page_path: window.location.pathname });
    } else if (/(^|\/)audit\.html(?:$|[?#])/.test(href)) {
      track('audit_cta', {
        link_url: href,
        link_text: (link.textContent || '').trim().slice(0, 80),
        page_path: window.location.pathname
      });
    }
  });

  // ---------------------------------------------------------------
  // Contact form: field-level validation, keeps input on error.
  // ---------------------------------------------------------------
  var form = document.getElementById('contact-form');
  var note = document.getElementById('form-note');
  var submit = document.getElementById('form-submit');

  function fieldError(field, message) {
    var input = form.elements[field];
    var box = document.getElementById(field + '-error');
    if (input) input.setAttribute('aria-invalid', message ? 'true' : 'false');
    if (box) box.textContent = message || '';
  }

  // Pages use different form shapes; read fields defensively.
  function fieldValue(name) {
    var el = form.elements[name];
    return el && typeof el.value === 'string' ? el.value.trim() : '';
  }

  function fieldChecked(name) {
    var el = form.elements[name];
    return !el || !!el.checked;
  }

  function interestValue() {
    var el = form.elements.interest;
    return el ? el.value : 'General';
  }

  function isHttpUrl(value) {
    try {
      var u = new URL(value);
      return (u.protocol === 'http:' || u.protocol === 'https:') && u.hostname.indexOf('.') > -1;
    } catch (err) {
      return false;
    }
  }

  function validate() {
    var firstBad = null;
    var name = fieldValue('name');
    var email = fieldValue('email');
    var website = fieldValue('website');
    var message = fieldValue('message');
    var consent = fieldChecked('consent');

    fieldError('name', name ? '' : 'Please enter your name.');
    if (!name) firstBad = firstBad || form.elements.name;

    var emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email);
    fieldError('email', !email ? 'Please enter your email.' : (emailOk ? '' : 'That email address looks incomplete.'));
    if (!emailOk) firstBad = firstBad || form.elements.email;

    var websiteRequired = !!(form.elements.website && form.elements.website.required);
    var websiteError = '';
    if (website && !isHttpUrl(website)) websiteError = 'Use a full URL, for example https://yourstore.com.';
    else if (!website && websiteRequired) websiteError = 'Please enter your store URL.';
    fieldError('website', websiteError);
    if (websiteError) firstBad = firstBad || form.elements.website;

    fieldError('message', message.length > 1200 ? 'Please keep the message under 1200 characters.' : '');
    if (message.length > 1200) firstBad = firstBad || form.elements.message;

    fieldError('consent', consent ? '' : 'Please accept the Privacy Policy so we can reply.');
    if (!consent) firstBad = firstBad || form.elements.consent;

    if (firstBad) firstBad.focus();
    return !firstBad;
  }

  function mailtoDraft() {
    var subject = 'Website enquiry: ' + interestValue();
    var lines = [
      'Name: ' + fieldValue('name'),
      'Email: ' + fieldValue('email'),
      'Website: ' + (fieldValue('website') || '-'),
      'Interested in: ' + interestValue()
    ];
    // Optional fields are included only when the visitor filled them.
    [
      ['Phone', 'phone'],
      ['Company', 'company'],
      ['Budget', 'budget'],
      ['Monthly ad spend', 'ad_spend'],
      ['WhatsApp', 'whatsapp']
    ].forEach(function (pair) {
      var value = fieldValue(pair[1]);
      if (value) lines.push(pair[0] + ': ' + value);
    });
    lines.push('', fieldValue('message'));
    var body = lines.join('\n');
    return 'mailto:' + CONFIG.contactEmail +
      '?subject=' + encodeURIComponent(subject) +
      '&body=' + encodeURIComponent(body);
  }

  function showFallback(headline) {
    note.textContent = headline + ' ';
    var a = document.createElement('a');
    a.href = mailtoDraft();
    a.textContent = 'Open it as an email instead';
    note.appendChild(a);
    if (CONFIG.whatsappNumber) {
      var wa = document.createElement('a');
      wa.href = 'https://wa.me/' + CONFIG.whatsappNumber;
      wa.target = '_blank';
      wa.rel = 'noopener';
      wa.textContent = ' or send it on WhatsApp';
      note.appendChild(wa);
    }
    note.appendChild(document.createTextNode(' (or write to ' + CONFIG.contactEmail + ').'));
  }

  function web3formsConfig() {
    if (!form) return null;
    var action = (form.getAttribute('action') || '').trim();
    if (!/^https:\/\/api\.web3forms\.com\/submit(?:$|\?)/i.test(action)) return null;
    var keyInput = form.elements.access_key;
    var accessKey = keyInput && typeof keyInput.value === 'string' ? keyInput.value.trim() : '';
    if (!accessKey) return null;
    var subjectInput = form.elements.subject;
    var fromNameInput = form.elements.from_name;
    return {
      endpoint: action,
      accessKey: accessKey,
      subject: subjectInput && typeof subjectInput.value === 'string' ? subjectInput.value.trim() : '',
      fromName: fromNameInput && typeof fromNameInput.value === 'string' ? fromNameInput.value.trim() : 'Webmaker Digital Solutions'
    };
  }

  function emailjsReady() {
    return !!(CONFIG.emailjsServiceId && CONFIG.emailjsTemplateId && CONFIG.emailjsPublicKey);
  }

  function checkResponse(res) {
    if (!res.ok) throw new Error('HTTP ' + res.status);
    return res;
  }

  function sendWeb3Forms(cfg, payload) {
    var formData = new FormData();
    formData.append('access_key', cfg.accessKey);
    formData.append('subject', (cfg.subject || 'New website enquiry') + ': ' + payload.interest);
    formData.append('from_name', cfg.fromName);
    formData.append('replyto', payload.email);
    formData.append('name', payload.name);
    formData.append('email', payload.email);
    if (payload.website) formData.append('website', payload.website);
    if (payload.interest) formData.append('interest', payload.interest);
    if (payload.message) formData.append('message', payload.message);
    formData.append('consent', payload.consent ? 'yes' : 'no');
    ['phone', 'company', 'budget', 'ad_spend', 'whatsapp'].forEach(function (f) {
      if (payload[f]) formData.append(f, payload[f]);
    });
    return fetch(cfg.endpoint, {
      method: 'POST',
      headers: { 'Accept': 'application/json' },
      body: formData
    }).then(checkResponse).then(function (res) {
      return res.json().then(function (data) {
        if (!data || data.success !== true) {
          throw new Error((data && data.message) || 'Web3Forms submission failed');
        }
        return data;
      });
    });
  }

  function sendEndpoint(payload) {
    return fetch(CONFIG.formEndpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
      body: JSON.stringify(payload)
    }).then(checkResponse);
  }

  function sendEmailjs(payload) {
    // EmailJS REST API - no SDK needed. Template variables are documented in the README.
    var templateParams = {
      from_name: payload.name,
      from_email: payload.email,
      website: payload.website || '-',
      interest: payload.interest,
      message: payload.message,
      consent: payload.consent ? 'yes' : 'no'
    };
    ['phone', 'company', 'budget', 'ad_spend', 'whatsapp'].forEach(function (f) {
      if (payload[f]) templateParams[f] = payload[f];
    });
    return fetch('https://api.emailjs.com/api/v1.0/email/send', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        service_id: CONFIG.emailjsServiceId,
        template_id: CONFIG.emailjsTemplateId,
        user_id: CONFIG.emailjsPublicKey,
        template_params: templateParams
      })
    }).then(checkResponse);
  }

  if (form && note) {
    form.noValidate = true;

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      note.textContent = '';

      // Honeypot: bots fill the hidden field or tick botcheck.
      if (form.elements.company_url && form.elements.company_url.value) return;
      if (form.elements.botcheck && form.elements.botcheck.checked) return;

      if (!validate()) {
        note.textContent = 'Please check the highlighted fields.';
        return;
      }

      var w3f = web3formsConfig();
      var backend = w3f ? 'web3forms' : (CONFIG.formEndpoint ? 'endpoint' : (emailjsReady() ? 'emailjs' : ''));
      if (!backend) {
        showFallback('Your request is ready, but the form backend is not connected yet.');
        return;
      }

      var payload = {
        name: fieldValue('name'),
        email: fieldValue('email'),
        website: fieldValue('website'),
        interest: interestValue(),
        message: fieldValue('message'),
        consent: fieldChecked('consent')
      };
      // Keep every optional field the forms collect (contact, audit).
      ['phone', 'company', 'budget', 'ad_spend', 'whatsapp'].forEach(function (f) {
        var value = fieldValue(f);
        if (value) payload[f] = value;
      });

      if (submit) submit.disabled = true;
      note.textContent = 'Sending...';

      var request = backend === 'web3forms'
        ? sendWeb3Forms(w3f, payload)
        : (backend === 'endpoint' ? sendEndpoint(payload) : sendEmailjs(payload));
      request.then(function () {
        note.textContent = 'Thanks, ' + payload.name + '! Your request is in - we reply within one business day.';
        track('form_submit', {
          form_id: form.id || 'contact-form',
          form_name: document.title,
          send_method: backend,
          interest: payload.interest
        });
        form.reset();
        ['name', 'email', 'website', 'message', 'consent'].forEach(function (f) { fieldError(f, ''); });
      }).catch(function () {
        showFallback('We could not send the form just now.');
      }).then(function () {
        if (submit) submit.disabled = false;
      });
    });

    // Clear a field error as soon as the visitor edits that field.
    ['name', 'email', 'website', 'message', 'consent'].forEach(function (f) {
      var el = form.elements[f];
      if (el) {
        el.addEventListener('input', function () { fieldError(f, ''); });
        el.addEventListener('change', function () { fieldError(f, ''); });
      }
    });
  }

  // ---------------------------------------------------------------
  // Cookie consent + consent-gated analytics
  // ---------------------------------------------------------------
  var CONSENT_KEY = 'wm-consent-v1';

  function readConsent() {
    try { return window.localStorage.getItem(CONSENT_KEY); } catch (err) { return null; }
  }

  function saveConsent(value) {
    try { window.localStorage.setItem(CONSENT_KEY, value); } catch (err) { /* storage blocked */ }
  }

  function loadAnalytics() {
    if (!CONFIG.ga4Id || document.getElementById('ga4-script')) return;
    var s = document.createElement('script');
    s.id = 'ga4-script';
    s.async = true;
    s.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(CONFIG.ga4Id);
    document.head.appendChild(s);
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    window.gtag('js', new Date());
    window.gtag('config', CONFIG.ga4Id, {
      anonymize_ip: true,
      // Append ?ga_debug=1 to a page URL to send events to GA4 DebugView.
      debug_mode: /[?&]ga_debug=1(?:&|$)/.test(window.location.search)
    });
  }

  var banner = document.getElementById('consent-banner');
  var consent = readConsent();
  if (banner && !consent) {
    banner.hidden = false;
    // Keep the floating WhatsApp pill from overlapping the consent banner on narrow screens.
    document.body.classList.add('consent-open');
    document.getElementById('consent-accept').addEventListener('click', function () {
      saveConsent('analytics');
      banner.hidden = true;
      document.body.classList.remove('consent-open');
      loadAnalytics();
    });
    document.getElementById('consent-decline').addEventListener('click', function () {
      saveConsent('essential');
      banner.hidden = true;
      document.body.classList.remove('consent-open');
    });
  } else if (consent === 'analytics') {
    loadAnalytics();
  }

  // Footer year
  var year = document.getElementById('year');
  if (year) year.textContent = new Date().getFullYear();
})();
