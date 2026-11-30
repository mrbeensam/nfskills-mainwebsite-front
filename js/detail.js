// Shared "chrome" for the program and workshop detail pages (course.html, workshop.html):
//  - a thin gold reading-progress line under the header
//  - a sticky row of section links that highlights the section you are reading
//    (built from every element with data-nav="Label" inside the page)
//  - an action bar that slides up once the hero has scrolled away and hides again
//    when the sign-up form itself is on screen
// The page script calls initDetailChrome({...}) after it has rendered the content.

// `barInner` (optional) replaces the action bar's default title + button with custom HTML.
function initDetailChrome({ root, title, meta = '', ctaHref, ctaLabel, formSelector, barInner = '' }) {
  document.querySelectorAll('.dt-progress, .dt-subnav, .dt-bar').forEach((el) => el.remove());

  /* Reading progress */
  const progress = document.createElement('div');
  progress.className = 'dt-progress';
  progress.setAttribute('aria-hidden', 'true');
  document.body.appendChild(progress);

  /* Section links */
  const sections = [...root.querySelectorAll('[data-nav]')];
  const form = formSelector && document.querySelector(formSelector);
  if (form && !form.hidden && form.dataset.nav) sections.push(form);
  let subnav = null;
  if (sections.length > 2) {
    subnav = document.createElement('nav');
    subnav.className = 'dt-subnav';
    subnav.setAttribute('aria-label', 'On this page');
    subnav.innerHTML = `<div class="wrap"><ul>${sections.map((s) =>
      `<li><a href="#${s.id}" data-for="${s.id}">${esc(s.dataset.nav)}</a></li>`).join('')}</ul></div>`;
    const hero = root.querySelector('[data-hero]');
    (hero || root.firstElementChild).insertAdjacentElement('afterend', subnav);
  }

  /* Action bar */
  const bar = document.createElement('div');
  bar.className = 'dt-bar';
  if (barInner) bar.classList.add('dt-bar-custom');
  bar.innerHTML = barInner
    ? `<div class="wrap dt-bar-inner">${barInner}</div>`
    : `<div class="wrap dt-bar-inner">
      <div class="dt-bar-text"><b>${esc(title)}</b>${meta ? `<span>${meta}</span>` : ''}</div>
      <a class="btn btn-primary btn-sm" href="${esc(ctaHref)}">${esc(ctaLabel)}</a>
    </div>`;
  if (ctaHref) document.body.appendChild(bar);

  const hero = root.querySelector('[data-hero]');
  const links = subnav ? [...subnav.querySelectorAll('a')] : [];
  let ticking = false;

  function update() {
    ticking = false;
    const doc = document.documentElement;
    const max = doc.scrollHeight - innerHeight;
    progress.style.transform = `scaleX(${max > 0 ? Math.min(1, scrollY / max) : 0})`;

    // Current section: the last one whose top has passed the middle-ish of the screen
    const line = innerHeight * 0.35;
    let current = null;
    sections.forEach((s) => { if (!s.hidden && s.getBoundingClientRect().top < line) current = s; });
    links.forEach((a) => {
      const on = current && a.dataset.for === current.id;
      if (on && !a.classList.contains('is-active')) {
        // keep the active link visible inside the (scrollable on phones) row
        const list = a.closest('ul');
        const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
        list.scrollTo({ left: a.offsetLeft - list.clientWidth / 2 + a.clientWidth / 2, behavior: calm ? 'auto' : 'smooth' });
      }
      a.classList.toggle('is-active', !!on);
      if (on) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
    });
    if (subnav) subnav.classList.toggle('is-stuck', subnav.getBoundingClientRect().top <= 69);

    const pastHero = hero ? hero.getBoundingClientRect().bottom < 0 : scrollY > 500;
    const formRect = form && !form.hidden ? form.getBoundingClientRect() : null;
    const formOnScreen = formRect && formRect.top < innerHeight && formRect.bottom > 0;
    bar.classList.toggle('is-on', pastHero && !formOnScreen);
  }
  const onScroll = () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } };
  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('resize', onScroll);
  update();
}

/* "Add to calendar" for a workshop: Google Calendar link + downloadable .ics file.
   Times come from the ISO `date` and, when it can be read, the "6:00 PM - 8:00 PM" style
   `time` text. Returns null when the workshop has no real date yet. */
function workshopTimes(w) {
  const day = w.date ? new Date(w.date) : null;
  if (!day || Number.isNaN(day.getTime())) return null;
  const parse = (txt) => {
    const m = /(\d{1,2})(?::(\d{2}))?\s*([ap])\.?m/i.exec(txt || '');
    if (!m) return null;
    let h = Number(m[1]) % 12;
    if (m[3].toLowerCase() === 'p') h += 12;
    return [h, Number(m[2] || 0)];
  };
  const [from, to] = String(w.time || '').split(/\s*(?:-|–|—|\bto\b)\s*/i);
  const start = new Date(day);
  const hasTime = /T\d{2}:\d{2}/.test(w.date);
  const s = parse(from);
  if (s) start.setHours(s[0], s[1], 0, 0);
  else if (!hasTime) start.setHours(18, 0, 0, 0);
  const e = parse(to);
  const end = new Date(start);
  if (e) end.setHours(e[0], e[1], 0, 0);
  if (end <= start) end.setTime(start.getTime() + 2 * 3600 * 1000);
  return { start, end };
}

function calendarLinks(w) {
  const t = workshopTimes(w);
  if (!t) return '';
  const stamp = (d) => d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
  const details = `${w.summary || ''}\n\n${location.href}`;
  const google = `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(w.title)}`
    + `&dates=${stamp(t.start)}/${stamp(t.end)}&details=${encodeURIComponent(details)}&location=${encodeURIComponent(w.location || '')}`;
  const icsText = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Nfskills//Workshops//EN', 'BEGIN:VEVENT',
    `UID:${w.slug}@nfskills`, `DTSTAMP:${stamp(new Date())}`, `DTSTART:${stamp(t.start)}`, `DTEND:${stamp(t.end)}`,
    `SUMMARY:${w.title}`, `DESCRIPTION:${details.replace(/\n/g, '\\n')}`, `LOCATION:${w.location || ''}`,
    'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
  const ics = `data:text/calendar;charset=utf-8,${encodeURIComponent(icsText)}`;
  return `<div class="wd-cal">
    <span>Add to calendar</span>
    <a href="${esc(google)}" target="_blank" rel="noopener">Google</a>
    <a href="${ics}" download="${esc(w.slug)}.ics">Apple / Outlook</a>
  </div>`;
}

/* Live "Starts in 2d 04h 10m" for elements with data-starts="ISO date" */
function tickStarts() {
  if (document.hidden) return; // nothing to see; catches up on the next visible tick
  document.querySelectorAll('[data-starts]').forEach((el) => {
    const diff = new Date(el.dataset.starts) - Date.now();
    if (Number.isNaN(diff)) return;
    if (diff <= 0) { el.innerHTML = '<b>Happening now</b>'; return; }
    const s = Math.floor(diff / 1000);
    const parts = [[Math.floor(s / 86400), 'd'], [Math.floor(s / 3600) % 24, 'h'], [Math.floor(s / 60) % 60, 'm'], [s % 60, 's']];
    el.innerHTML = `<span>Starts in</span><span class="wd-units">${parts.map(([n, u]) =>
      `<span><b>${String(n).padStart(2, '0')}</b><small>${u}</small></span>`).join('')}</span>`;
  });
}
setInterval(tickStarts, 1000);
document.addEventListener('visibilitychange', tickStarts);
