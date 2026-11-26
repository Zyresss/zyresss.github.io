(() => {
  'use strict';

  const settings = window.portfolio || {};
  const nameElements = document.querySelectorAll('[data-name]');
  const fallbackName = nameElements[0]?.textContent.trim() || 'Angar Yacine';
  const name = String(settings.name || fallbackName).trim() || fallbackName;
  const configuredEmail = String(settings.email || '').trim();
  const email = /^[\w.!#$%&'*+/=?^`{|}~-]+@[\w-]+(?:\.[\w-]+)+$/.test(configuredEmail) ? configuredEmail : '';
  const emailLink = email ? `mailto:${encodeURIComponent(email).replace('%40', '@')}` : '';

  document.title = document.title.replace(fallbackName, () => name);
  nameElements.forEach((element) => { element.textContent = name; });
  document.querySelectorAll('[data-year]').forEach((element) => { element.textContent = new Date().getFullYear(); });

  const watermark = document.querySelector('.footer-watermark');
  if (watermark) {
    const fitWatermark = () => {
      const context = document.createElement('canvas').getContext('2d');
      if (!context) return;
      context.font = '800 100px Archivo, Arial, sans-serif';
      const text = name.toUpperCase();
      const width = context.measureText(text).width - 6.5 * text.length;
      watermark.style.setProperty('--watermark-scale', Math.min(.335, 99 / Math.max(1, width)));
    };
    (document.fonts?.ready || Promise.resolve()).then(fitWatermark);
  }

  const contacts = document.querySelectorAll('[data-contact]');
  if (emailLink) {
    contacts.forEach((element) => {
      element.href = emailLink;
      element.textContent = email;
    });
  }

  function validProfile(value) {
    try {
      const url = new URL(value);
      return url.protocol === 'https:' && !url.username && !url.password ? url.href : '';
    } catch {
      return '';
    }
  }

  const socials = document.querySelector('[data-socials]');
  if (socials) {
    const links = { github: validProfile(settings.github), linkedin: validProfile(settings.linkedin), email: emailLink };
    Object.entries(links).forEach(([key, url]) => {
      if (!url) return;
      const link = socials.querySelector(`[data-${key}]`);
      if (!link) return;
      link.href = url;
      link.hidden = false;
      socials.hidden = false;
    });
  }

  const menu = document.querySelector('.menu');
  if (menu) {
    const trigger = menu.querySelector('summary');
    const header = menu.closest('.nav-shell');
    header.addEventListener('click', (event) => {
      if (!event.target.closest('a')) return;
      if (menu.contains(document.activeElement)) trigger.focus({ preventScroll: true });
      menu.open = false;
    });
    document.addEventListener('pointerdown', (event) => {
      if (!header.contains(event.target)) menu.open = false;
    });
    document.addEventListener('keydown', (event) => {
      if (!menu.open || event.key !== 'Escape') return;
      menu.open = false;
      trigger.focus();
    });
  }

  const form = document.querySelector('.contact-form');
  if (form) {
    const button = form.querySelector('button');
    const note = form.querySelector('.form-help');
    const status = form.querySelector('.form-status');
    const draft = document.createElement('div');
    draft.className = 'form-draft';
    draft.hidden = true;
    const draftLabel = document.createElement('label');
    draftLabel.htmlFor = 'message-draft';
    draftLabel.textContent = 'Copy this draft';
    const draftText = document.createElement('textarea');
    draftText.id = 'message-draft';
    draftText.readOnly = true;
    draft.append(draftLabel, draftText);
    form.append(draft);
    button.disabled = false;

    if (emailLink) {
      button.textContent = 'Open email app';
      note.textContent = 'This opens a draft in your email app. You send it from there.';
    }

    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      const values = new FormData(form);
      const message = `Name: ${values.get('name').trim()}\nEmail: ${values.get('email').trim()}\n\n${values.get('message').trim()}`;
      draft.hidden = true;

      if (emailLink) {
        status.textContent = 'If your email app doesn’t open, you can copy the draft below.';
        draftText.value = message;
        draft.hidden = false;
        window.location.href = `${emailLink}?subject=${encodeURIComponent('Portfolio inquiry')}&body=${encodeURIComponent(message.replace(/\r?\n/g, '\r\n'))}`;
        return;
      }

      try {
        await navigator.clipboard.writeText(message);
        status.textContent = 'Message copied. Nothing has been sent.';
      } catch {
        status.textContent = 'Clipboard unavailable. You can copy the draft below.';
        draftText.value = message;
        draft.hidden = false;
        draftText.focus();
        draftText.select();
      }
    });
  }

  const statement = document.querySelector('[data-scroll-words]');
  const portrait = document.querySelector('.portrait');
  if (!statement && !portrait) return;

  const opening = portrait?.closest('.opening');
  const hero = opening?.querySelector('.hero');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const desktop = matchMedia('(min-width: 1200px)');
  const clamp = (value) => Math.max(0, Math.min(1, value));
  const quoteSection = statement?.closest('.statement');
  const quotePin = statement?.closest('.statement-sticky');
  const words = [];

  if (statement) {
    const text = statement.textContent.trim();
    const accessible = document.createElement('span');
    accessible.className = 'sr-only';
    accessible.textContent = text;
    const visual = document.createElement('span');
    visual.setAttribute('aria-hidden', 'true');
    text.split(/\s+/).forEach((word, index) => {
      if (index) visual.append(' ');
      const span = document.createElement('span');
      span.className = 'word';
      span.textContent = word;
      visual.append(span);
      words.push(span);
    });
    statement.replaceChildren(accessible, visual);
  }

  let frame = 0;
  let lastCount = -1;
  let lastProgress = -1;
  function paint() {
    frame = 0;
    const grow = portrait && desktop.matches && !reducedMotion.matches;
    const progress = grow ? clamp((-opening.getBoundingClientRect().top / hero.offsetHeight - .2) / .8) : 0;
    let count = words.length;
    if (quoteSection && !reducedMotion.matches) {
      const travel = Math.max(1, quoteSection.offsetHeight - quotePin.offsetHeight);
      count = Math.ceil(clamp(-quoteSection.getBoundingClientRect().top / travel) * words.length);
    }

    if (portrait && progress !== lastProgress) {
      lastProgress = progress;
      const eased = progress * progress * (3 - 2 * progress);
      portrait.style.transform = eased ? `scale(${1 + eased})` : '';
      portrait.style.setProperty('--desaturate', String(.55 * (1 - eased)));
      portrait.style.setProperty('--portrait-light', String(.88 + .12 * eased));
    }
    if (count !== lastCount) {
      lastCount = count;
      words.forEach((word, index) => word.classList.toggle('is-read', index < count));
    }
  }

  function queuePaint() {
    if (!frame) frame = requestAnimationFrame(paint);
  }

  window.addEventListener('scroll', queuePaint, { passive: true });
  window.addEventListener('resize', queuePaint, { passive: true });
  reducedMotion.addEventListener('change', queuePaint);
  paint();
})();
