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
    // Form backend (e.g. Formspree / Resend / your own endpoint). Must accept JSON POST.
    // Leave empty to fall back to a prefilled email draft.
    formEndpoint: '',
    // EmailJS (https://www.emailjs.com) - used when formEndpoint is empty.
    // Dashboard se Service ID, Template ID aur Public Key copy karke yahan daalein.
    // Template me variables: from_name, from_email, website, interest, message, consent
    emailjsServiceId: '',
    emailjsTemplateId: '',
    emailjsPublicKey: '',
    // GA4 measurement ID, e.g. 'G-XXXXXXXXXX'. Loads only after cookie consent.
    ga4Id: ''
  };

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
    note.appendChild(document.createTextNode(' (or write to ' + CONFIG.contactEmail + ').'));
  }

  if (form && note) {
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      note.textContent = '';

      // Honeypot: bots fill the hidden field.
      if (form.elements.company_url && form.elements.company_url.value) return;

      if (!validate()) {
        note.textContent = 'Please check the highlighted fields.';
        return;
      }

      if (!CONFIG.formEndpoint) {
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

      submit.disabled = true;
      note.textContent = 'Sending...';

      fetch(CONFIG.formEndpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
        body: JSON.stringify(payload)
      }).then(function (res) {
        if (!res.ok) throw new Error('HTTP ' + res.status);
        note.textContent = 'Thanks, ' + payload.name + '! Your request is in - we reply within one business day.';
        form.reset();
        ['name', 'email', 'website', 'message', 'consent'].forEach(function (f) { fieldError(f, ''); });
      }).catch(function () {
        showFallback('We could not send the form just now.');
      }).then(function () {
        submit.disabled = false;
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
    window.gtag('config', CONFIG.ga4Id, { anonymize_ip: true });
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
