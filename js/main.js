// Shared helpers used by every page.
// The backend (port 5000) serves both the site and /api. When the pages are opened some
// other way locally (VS Code Live Server, or straight from the file), call it directly.
const API = (() => {
  const local = location.protocol === 'file:' || ['localhost', '127.0.0.1'].includes(location.hostname);
  return local && location.port !== '5000' ? 'http://localhost:5000/api' : '/api';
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

/* ---------- Mobile nav ---------- */
function initNav() {
  initProgramsMenu();
  const toggle = document.querySelector('.nav-toggle');
  const links = document.querySelector('.nav-links');
  if (!toggle || !links) return;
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
  return `<a class="ws-card ${esc(w.accent)}" href="${href}" data-category="${esc(w.category || "")}">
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

document.addEventListener('DOMContentLoaded', () => {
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
