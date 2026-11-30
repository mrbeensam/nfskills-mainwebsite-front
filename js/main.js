// Shared helpers used by every page.
// The backend (port 5000) serves both the site and /api. When the pages are opened some
// other way locally (VS Code Live Server, or straight from the file), call it directly.
const API = (() => {
  const local = location.protocol === 'file:' || ['localhost', '127.0.0.1'].includes(location.hostname);
  return local && location.port !== '5000' ? 'http://localhost:5000/api' : '/api';
})();

// Each program page and workshop page has its own accent colour (defined at the end of styles.css).
// Set before the page paints, from the ?slug= in the address.
(() => {
  const page = location.pathname.split('/').pop().replace(/\.html$/, '');
  const slug = new URLSearchParams(location.search).get('slug');
  if ((page === 'course' || page === 'workshop') && slug) document.documentElement.dataset.accent = slug;
})();

const esc = (value) =>
  String(value ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// GET requests are cached per page, so the header menu, footer and page
// content can all ask for /courses without fetching it more than once.
const jsonCache = new Map();
function getJson(path) {
  if (!jsonCache.has(path)) {
    const request = fetch(API + path).then((res) => {
      if (!res.ok) throw new Error(`Request failed (${res.status})`);
      return res.json();
    });
    request.catch(() => jsonCache.delete(path)); // allow a retry after a failure
    jsonCache.set(path, request);
  }
  return jsonCache.get(path);
}

// Program details that are not confirmed yet are null in courses.json; show a placeholder.
const orPlaceholder = (value, placeholder) => (value === null || value === undefined || value === '' ? placeholder : value);

const formatDate = (iso, placeholder = '[start date]') => {
  const d = iso ? new Date(iso) : null;
  return d && !Number.isNaN(d.getTime())
    ? d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
    : placeholder;
};

/* ---------- Programs dropdown in the header ---------- */
function initProgramsMenu() {
  const dropdowns = document.querySelectorAll('.nav-dropdown');
  const closeAll = () => {
    dropdowns.forEach((dd) => {
      dd.classList.remove('open');
      dd.querySelector('.nav-dd-toggle')?.setAttribute('aria-expanded', 'false');
    });
  };
  dropdowns.forEach((dd) => {
    const btn = dd.querySelector('.nav-dd-toggle');
    if (!btn) return;
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const open = !dd.classList.contains('open');
      closeAll();
      dd.classList.toggle('open', open);
      btn.setAttribute('aria-expanded', String(open));
    });
  });
  document.addEventListener('click', (e) => {
    if (!e.target.closest('.nav-dropdown')) closeAll();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeAll();
  });
}

/* ---------- Menu panel: slides in from the right (menu button on desktop, ☰ on phones) ---------- */
const MENU_PROGRAMS = [
  ['AI-First Full Stack Developer', 'course.html?slug=ai-full-stack-developer'],
  ['AI-First Cloud Engineer', 'course.html?slug=ai-cloud-engineer'],
  ['AI-First Cyber Security Expert', 'course.html?slug=ai-cyber-security-expert'],
  ['AI-First Data Analyst', 'course.html?slug=ai-data-analyst'],
];
const MENU_WORKSHOPS = [1, 2, 3, 4].map((n) => [`[Workshop ${n} title]`, `workshop.html?slug=workshop-${n}`]);
const MENU_EXPLORE = [
  ['All programs', 'programs.html'], ['All workshops', 'workshops.html'], ['How it works', 'index.html#way'],
  ['Mentors', 'index.html#mentors'], ['Reviews', 'index.html#stories'], ['Network', 'index.html#network'],
];
const MENU_COMPANY = [
  ["Founders' note", 'index.html#founders'], ['Contact us', 'index.html#contact'],
  ['Terms & conditions', 'terms.html'], ['Privacy policy', 'privacy.html'], ['Refund policy', 'refund.html'],
];

function initMenuDrawer() {
  const menuBtn = document.querySelector('.nav-dd-premium');
  const phoneBtn = document.querySelector('.nav-toggle');
  if (!menuBtn && !phoneBtn) return;
  // The menu button used to open a small dropdown; it now opens the panel instead.
  if (menuBtn) {
    const wrap = menuBtn.closest('.nav-dropdown');
    wrap?.querySelector('.dd-menu')?.remove();
    wrap?.classList.replace('nav-dropdown', 'nav-menu-btn');
    menuBtn.setAttribute('aria-label', 'Open menu');
    menuBtn.setAttribute('aria-controls', 'site-menu');
  }
  // Use the header's own lists when the page has them, so the panel always matches the header.
  const fromHeader = (id, fallback) => {
    const found = [...document.querySelectorAll(`#${id} a:not(.dd-all)`)].map((a) => [a.textContent.trim(), a.getAttribute('href')]);
    return found.length ? found : fallback;
  };
  const list = (items, cls) => `<ul class="${cls}">${items.map(([t, h], i) => `<li style="--i:${i}"><a href="${esc(h)}">${esc(t)}${cls === 'mdr-big' ? '<i aria-hidden="true">↗</i>' : ''}</a></li>`).join('')}</ul>`;
  const drawer = document.createElement('div');
  drawer.className = 'mdr';
  drawer.id = 'site-menu';
  drawer.innerHTML = `
    <div class="mdr-backdrop"></div>
    <aside class="mdr-panel" role="dialog" aria-modal="true" aria-label="Menu">
      <div class="mdr-head">
        <span class="mdr-title">Menu</span>
        <a class="mdr-signup" href="index.html#contact"><span>Sign up</span><i aria-hidden="true">›</i></a>
        <button class="mdr-close" type="button" aria-label="Close menu"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19"/></svg></button>
      </div>
      <div class="mdr-body">
        <section><span class="mdr-label">Programs</span>${list(fromHeader('programs-menu', MENU_PROGRAMS), 'mdr-big')}</section>
        <section><span class="mdr-label">Workshops</span>${list(fromHeader('workshops-menu', MENU_WORKSHOPS), 'mdr-mid')}</section>
        <div class="mdr-cols">
          <section><span class="mdr-label">Explore</span>${list(MENU_EXPLORE, 'mdr-small')}</section>
          <section><span class="mdr-label">Company</span>${list(MENU_COMPANY, 'mdr-small')}</section>
        </div>
      </div>
    </aside>`;
  document.body.appendChild(drawer);

  let opener = null;
  const setOpen = (open) => {
    drawer.classList.toggle('is-open', open);
    document.documentElement.classList.toggle('mdr-lock', open);
    [menuBtn, phoneBtn].forEach((b) => b?.setAttribute('aria-expanded', String(open)));
    if (open) {
      opener = document.activeElement;
      setTimeout(() => drawer.querySelector('.mdr-close').focus({ preventScroll: true }), 60);
    } else if (opener && drawer.contains(document.activeElement)) {
      opener.focus({ preventScroll: true });
    }
  };
  [menuBtn, phoneBtn].forEach((b) => b?.addEventListener('click', (e) => {
    e.stopPropagation();
    setOpen(!drawer.classList.contains('is-open'));
  }));
  drawer.querySelector('.mdr-close').addEventListener('click', () => setOpen(false));
  drawer.querySelector('.mdr-backdrop').addEventListener('click', () => setOpen(false));
  drawer.addEventListener('click', (e) => { if (e.target.closest('a')) setOpen(false); });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && drawer.classList.contains('is-open')) setOpen(false);
  });
}

/* ---------- Mobile nav ---------- */
function initNav() {
  initMenuDrawer();
  initProgramsMenu();
  const toggle = document.querySelector('.nav-toggle');
  const links = document.querySelector('.nav-links');
  if (!toggle || !links) return;
  if (document.getElementById('site-menu')) return; // ☰ opens the menu panel instead
  toggle.addEventListener('click', () => {
    const open = links.classList.toggle('open');
    toggle.setAttribute('aria-expanded', String(open));
  });
  links.addEventListener('click', (e) => {
    if (e.target.closest('a')) {
      links.classList.remove('open');
      toggle.setAttribute('aria-expanded', 'false');
    }
  });
}

/* ---------- Countdowns: <span data-countdown="ISO date"> ---------- */
function tickCountdowns() {
  if (document.hidden) return; // hidden tab: skip the DOM work; refreshed on visibilitychange
  document.querySelectorAll('[data-countdown]').forEach((el) => {
    const diff = new Date(el.dataset.countdown) - Date.now();
    if (Number.isNaN(diff)) return;
    if (diff <= 0) {
      el.textContent = 'Enrolment closed';
      return;
    }
    const s = Math.floor(diff / 1000);
    const pad = (n) => String(n).padStart(2, '0');
    const prefix = el.dataset.prefix ?? 'Closes in ';
    const time = `${Math.floor(s / 86400)}d : ${pad(Math.floor(s / 3600) % 24)}h : ${pad(Math.floor(s / 60) % 60)}m : ${pad(s % 60)}s`;
    if (el.hasAttribute('data-rich')) {
      // Label muted, time bold: <span>Enrolment closes in</span> <b>6d : 07h …</b>
      if (!el.querySelector('b')) el.innerHTML = '<span></span><b></b>';
      el.querySelector('span').textContent = prefix;
      el.querySelector('b').textContent = time;
    } else {
      el.textContent = prefix + time;
    }
  });
}

/* ---------- Lead forms: <form data-lead-form> ---------- */
function initLeadForms() {
  document.querySelectorAll('form[data-lead-form]').forEach((form) => {
    const status = form.querySelector('.form-status');
    const button = form.querySelector('button[type="submit"]');

    const clearErrors = () => {
      form.querySelectorAll('.field').forEach((f) => {
        f.classList.remove('invalid');
        const err = f.querySelector('.err');
        if (err) err.textContent = '';
      });
    };

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      clearErrors();
      status.textContent = '';
      status.className = 'form-status';

      const payload = Object.fromEntries(new FormData(form).entries());
      const label = button.textContent;
      button.disabled = true;
      button.textContent = 'Sending…';

      try {
        const res = await fetch(`${API}/leads`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
        const data = await res.json().catch(() => ({}));

        if (res.ok) {
          form.reset();
          status.textContent = form.dataset.success || 'Thanks! We will be in touch shortly.';
          status.classList.add('ok');
        } else {
          Object.entries(data.errors || {}).forEach(([name, msg]) => {
            const field = form.querySelector(`[name="${name}"]`)?.closest('.field');
            if (!field) return;
            field.classList.add('invalid');
            const err = field.querySelector('.err');
            if (err) err.textContent = msg;
          });
          status.textContent = data.error || 'Something went wrong. Please try again.';
          status.classList.add('fail');
        }
      } catch {
        status.textContent = 'Could not reach the server. Is the backend running?';
        status.classList.add('fail');
      } finally {
        button.disabled = false;
        button.textContent = label;
      }
    });
  });
}

/* ---------- Fill <select data-course-select> with programs ---------- */
function fillCourseSelects(courses, selected) {
  document.querySelectorAll('select[data-course-select]').forEach((select) => {
    select.innerHTML =
      '<option value="">Select a program</option>' +
      courses.map((c) => `<option value="${esc(c.slug)}"${c.slug === selected ? ' selected' : ''}>${esc(c.title)}</option>`).join('');
  });
}

/* ---------- Footer program links + year ---------- */
function fillFooter(courses) {
  const list = document.querySelector('[data-footer-programs]');
  // Only replace the built-in links when the API actually returned programs.
  if (list && courses.length) {
    list.innerHTML = courses.map((c) => `<li><a href="course.html?slug=${encodeURIComponent(c.slug)}">${esc(c.title)}</a></li>`).join('');
  }
  const year = document.querySelector('[data-year]');
  if (year) year.textContent = new Date().getFullYear();
}

/* ---------- Header "Programs" menu: real programs from the API ---------- */
async function fillNavPrograms() {
  const menu = document.querySelector('#programs-menu');
  if (!menu) return;
  try {
    const courses = await getJson('/courses');
    if (!courses.length) return;
    const all = menu.querySelector('.dd-all');
    menu.querySelectorAll('a:not(.dd-all)').forEach((a) => a.remove());
    menu.insertAdjacentHTML('afterbegin', courses.map(
      (c) => `<a href="course.html?slug=${encodeURIComponent(c.slug)}">${esc(c.title)}</a>`
    ).join(''));
    if (all) {
      all.href = 'programs.html';
      if (all.textContent.trim().startsWith('[')) all.textContent = 'View all programs';
    }
  } catch {
    // Backend unreachable: the placeholder items still link to the programs section.
  }
}

/* ---------- Program card (home page grid + programs page) ---------- */
// Program card. Optional course fields: `thumbnail` (image URL) and `video`
// (MP4 / YouTube embed / Vimeo embed URL) for the intro video in the media area.
function programCard(c) {
  const href = `course.html?slug=${encodeURIComponent(c.slug)}`;
  const open = c.enrolmentEnds && new Date(c.enrolmentEnds) > Date.now();
  const thumb = c.thumbnail
    ? `<img src="${esc(c.thumbnail)}" alt="" loading="lazy">`
    : `<span class="program-thumb"><span class="weeks">${esc(orPlaceholder(c.weeks, '[00]'))} <small>weeks</small></span></span>`;
  const status = open
    ? `<p class="program-status" data-countdown="${esc(c.enrolmentEnds)}" data-rich data-prefix="Enrolment closes in ">&nbsp;</p>`
    : '<p class="program-status">Enrolment opening soon</p>';
  return `<article class="program ${esc(c.accent)}">
    <button class="program-media" type="button" data-video="${esc(c.video || '')}" data-video-title="${esc(c.title)} intro video" aria-label="Play the ${esc(c.title)} intro video">
      ${thumb}
      <span class="play" aria-hidden="true"><span class="play-fill"></span><svg viewBox="0 0 24 24"><path d="M8 5.5v13l11-6.5z"/></svg></span>
    </button>
    ${status}
    <div class="program-body">
      <h3>${esc(c.title)}</h3>
      <p>${esc(c.summary)}</p>
      <div class="program-meta"><span>Starts ${esc(formatDate(c.startDate))}</span></div>
      <a class="btn-sweep" href="${href}"><span class="sweep-label">Learn more</span><span class="sweep-arrow" aria-hidden="true">→</span></a>
    </div>
  </article>`;
}

/* ---------- Header "Workshops" menu: real workshops from the API ---------- */
async function fillNavWorkshops() {
  const menu = document.querySelector('#workshops-menu');
  if (!menu) return;
  try {
    const workshops = await getJson('/workshops');
    if (!workshops.length) return;
    menu.querySelectorAll('a:not(.dd-all)').forEach((a) => a.remove());
    menu.insertAdjacentHTML('afterbegin', workshops.map(
      (w) => `<a href="workshop.html?slug=${encodeURIComponent(w.slug)}">${esc(w.title)}</a>`
    ).join(''));
  } catch {
    // Backend unreachable: the built-in links in the HTML stay.
  }
}

/* ---------- Workshops: shared bits for the list and detail pages ---------- */
const initialsOf = (name) =>
  String(name || '?').replace(/[[\]]/g, '').split(/\s+/).map((p) => p[0] || '').join('').slice(0, 2).toUpperCase();

// "Nov 28, Saturday" style date, or a placeholder while the date is not set
function workshopDate(iso) {
  const d = iso ? new Date(iso) : null;
  return d && !Number.isNaN(d.getTime())
    ? d.toLocaleDateString('en-IN', { month: 'long', day: 'numeric', weekday: 'long' })
    : '[Date, Day]';
}

function speakerAvatar(s, cls = 'ws-avatar') {
  return s?.photo
    ? `<img class="${cls}" src="${esc(s.photo)}" alt="">`
    : `<span class="${cls}" aria-hidden="true">${esc(initialsOf(s?.name))}</span>`;
}

// Upcoming workshop card: the whole card opens the workshop page.
// Optional field `thumbnail` (image URL) replaces the coloured poster; without one the
// poster shows the date and format so the title is not repeated.
function workshopWhenChip(iso) {
  const d = iso ? new Date(iso) : null;
  if (!d || Number.isNaN(d.getTime())) return "";
  const days = Math.round((new Date(d).setHours(0, 0, 0, 0) - new Date().setHours(0, 0, 0, 0)) / 86400000);
  if (days < 0) return "";
  const label = days === 0 ? "Today" : days === 1 ? "Tomorrow" : days <= 14 ? `In ${days} days` : "";
  return label ? `<span class="ws-soon">${label}</span>` : "";
}

function workshopCard(w) {
  const href = `workshop.html?slug=${encodeURIComponent(w.slug)}`;
  const d = w.date ? new Date(w.date) : null;
  const ok = d && !Number.isNaN(d.getTime());
  return `<a class="ws-card ${esc(w.accent)}" href="${href}" data-accent="${esc(w.slug)}" data-category="${esc(w.category || "")}">
    <div class="ws-poster">
      ${w.thumbnail ? `<img src="${esc(w.thumbnail)}" alt="" loading="lazy">` : `
        <span class="ws-poster-date"><b>${ok ? d.getDate() : "[00]"}</b><span>${ok ? esc(d.toLocaleDateString("en-IN", { month: "short" })) : "[Mon]"}</span></span>
        <span class="ws-poster-meta">${esc(w.type)} · ${esc(w.mode)}</span>`}
      ${w.price ? `<span class="ws-badge">${esc(w.price)}</span>` : ""}
      ${workshopWhenChip(w.date)}
    </div>
    <div class="ws-card-body">
      <div class="ws-card-top"><span class="ws-tag">${esc(w.category || w.type)}</span><span class="ws-register">Register now <span aria-hidden="true">→</span></span></div>
      <h3>${esc(w.title)}</h3>
      <p class="ws-when">${esc(workshopDate(w.date))} · ${esc(w.time)}</p>
      ${w.summary ? `<p class="ws-summary">${esc(w.summary)}</p>` : ""}
      <div class="ws-speaker">${speakerAvatar(w.speaker)}<div><b>${esc(w.speaker?.name)}</b><span>${esc(w.speaker?.role)}</span></div></div>
    </div>
  </a>`;
}

// Past workshop row in the recordings library
function recordingRow(w) {
  const href = w.recording || `workshop.html?slug=${encodeURIComponent(w.slug)}`;
  return `<article class="ws-rec">
    ${speakerAvatar(w.speaker, 'ws-rec-photo')}
    <div class="ws-rec-body">
      <p class="ws-rec-who"><b>${esc(w.speaker?.name)}</b> · ${esc(w.speaker?.role)}</p>
      <span class="ws-tag">${esc(w.category)}</span>
      <h3>${esc(w.title)}</h3>
      <p>${esc(w.summary)}</p>
    </div>
    <a class="btn btn-ghost btn-sm" href="${esc(href)}"${w.recording ? ' target="_blank" rel="noopener"' : ''}>▶ Access recording</a>
  </article>`;
}

/* ---------- WhatsApp chat button (bottom-right corner of every page) ---------- */
// Put Nfskills' WhatsApp number here: country code + number, digits only (e.g. '919876543210').
// While it is empty the button opens WhatsApp with the message ready but no contact chosen.
const WHATSAPP_NUMBER = '';

function whatsappLink() {
  const onProgram = location.pathname.endsWith('course.html') && document.title.includes('|');
  const program = onProgram ? document.title.split('|')[0].trim() : '';
  const text = program
    ? `Hey! I have some questions about the ${program} program by Nfskills.`
    : 'Hey! I have some questions about the Nfskills programs.';
  return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(text)}`;
}

function initWhatsApp() {
  if (document.querySelector('.wa-widget')) return;
  // Only on the program and workshop pages (not the home page or the legal pages)
  const page = location.pathname.split('/').pop().replace(/\.html$/, ''); // works with or without .html in the address
  if (!['programs', 'course', 'workshops', 'workshop'].includes(page)) return;
  const wrap = document.createElement('div');
  wrap.className = 'wa-widget';
  wrap.innerHTML = `
    <div class="wa-card" id="wa-card" role="dialog" aria-label="Chat with us on WhatsApp">
      <button class="wa-close" type="button" aria-label="Close">&times;</button>
      <p class="wa-title">Hey there <span aria-hidden="true">👋</span></p>
      <p>Chat with us on WhatsApp if you have any queries about ${location.pathname.endsWith('course.html') ? 'the program' : 'our programs'}.</p>
      <a class="wa-start" href="#" target="_blank" rel="noopener" data-wa-link><span>Start chatting</span><i aria-hidden="true">›</i></a>
    </div>
    <button class="wa-float" type="button" aria-label="Chat with us on WhatsApp" aria-expanded="false" aria-controls="wa-card">
      <svg viewBox="0 0 32 32" aria-hidden="true"><path d="M16.04 3C8.86 3 3.04 8.8 3.04 15.96c0 2.29.6 4.52 1.74 6.49L3 29l6.73-1.76a13 13 0 0 0 6.3 1.6h.01c7.17 0 13-5.8 13-12.96C29.04 8.8 23.2 3 16.04 3Zm0 23.65h-.01a10.8 10.8 0 0 1-5.5-1.5l-.4-.23-4 1.04 1.07-3.88-.26-.4a10.7 10.7 0 0 1-1.65-5.72c0-5.95 4.85-10.79 10.81-10.79 5.96 0 10.8 4.84 10.8 10.8 0 5.94-4.85 10.68-10.86 10.68Zm5.93-8.03c-.33-.16-1.93-.95-2.23-1.06-.3-.11-.52-.16-.73.16-.22.33-.84 1.06-1.03 1.27-.19.22-.38.25-.7.08-.33-.16-1.38-.5-2.62-1.6-.97-.86-1.62-1.93-1.81-2.25-.19-.33-.02-.5.14-.66.15-.15.33-.38.49-.57.16-.19.22-.33.33-.54.11-.22.05-.41-.03-.57-.08-.16-.73-1.76-1-2.4-.27-.64-.54-.55-.73-.56h-.62c-.22 0-.57.08-.87.41-.3.33-1.14 1.11-1.14 2.7 0 1.6 1.17 3.14 1.33 3.36.16.22 2.3 3.5 5.56 4.9.78.34 1.39.54 1.86.69.78.25 1.49.21 2.05.13.63-.09 1.93-.79 2.2-1.55.27-.76.27-1.42.19-1.55-.08-.14-.3-.22-.62-.38Z"/></svg>
    </button>`;
  document.body.appendChild(wrap);

  // The link is built when used, so on program pages it names the program once it has loaded
  const refresh = () => wrap.querySelectorAll('[data-wa-link]').forEach((a) => { a.href = whatsappLink(); });
  ['pointerenter', 'focusin', 'pointerdown'].forEach((ev) => wrap.addEventListener(ev, refresh));
  refresh();

  // Clicking the green button opens (or closes) the card; "Start chatting" opens WhatsApp
  const float = wrap.querySelector('.wa-float');
  const setOpen = (open) => {
    wrap.classList.toggle('is-open', open);
    float.setAttribute('aria-expanded', String(open));
  };
  float.addEventListener('click', () => {
    const open = !wrap.classList.contains('is-open');
    setOpen(open);
    if (open) wrap.querySelector('.wa-start').focus({ preventScroll: true });
  });
  wrap.querySelector('.wa-close').addEventListener('click', () => { setOpen(false); float.focus(); });
  wrap.querySelector('.wa-start').addEventListener('click', () => setOpen(false));
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && wrap.classList.contains('is-open')) { setOpen(false); float.focus(); }
  });
  document.addEventListener('click', (e) => { if (!wrap.contains(e.target)) setOpen(false); });

  // Rise above the footer's last row (legal links, email, phone) so the button never covers it
  const footRow = document.querySelector('.footer-bottom');
  if (footRow) {
    let queued = false;
    const lift = () => {
      queued = false;
      const base = parseFloat(getComputedStyle(wrap).bottom) || 0;
      const overlap = innerHeight - footRow.getBoundingClientRect().top + 12 - base;
      wrap.style.translate = overlap > 0 ? `0 ${-Math.round(overlap)}px` : '';
    };
    const queue = () => { if (!queued) { queued = true; requestAnimationFrame(lift); } };
    addEventListener('scroll', queue, { passive: true });
    addEventListener('resize', queue);
    lift();
  }
}

document.addEventListener('DOMContentLoaded', () => {
  initWhatsApp();
  const year = document.querySelector('[data-year]');
  if (year) year.textContent = new Date().getFullYear();
  fillNavPrograms();
  fillNavWorkshops();
  initNav();
  initLeadForms();
  tickCountdowns();
  setInterval(tickCountdowns, 1000);
  document.addEventListener('visibilitychange', tickCountdowns);
});
