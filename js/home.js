// Home page: placeholder content + program cards loaded from the API.
// All mentor, story and area text below is a PLACEHOLDER. Replace it with real content later.

const MENTOR_AREAS = [
  '[Area 1]', '[Area 2]', '[Area 3]', '[Area 4]', '[Area 5]', '[Area 6]',
  '[Area 7]', '[Area 8]', '[Area 9]', '[Area 10]', '[Area 11]', '[Area 12]',
];

const MENTORS = [
  { name: '[Mentor name]', role: '[Role, company]' },
  { name: '[Mentor name]', role: '[Role, company]' },
  { name: '[Mentor name]', role: '[Role, company]' },
  { name: '[Mentor name]', role: '[Role, company]' },
  { name: '[Mentor name]', role: '[Role, company]' },
  { name: '[Mentor name]', role: '[Role, company]' },
];

const STORIES = [
  { quote: '[Learner quote 1]', name: '[Learner name]', role: '[Role]' },
  { switch: ['[From role]', '[To role]'], quote: '[Career-switch quote]', name: '[Learner name]', role: '[Role]' },
  { highlight: true, big: '[00%]', text: '[Outcome text]' },
  { quote: '[Learner quote 2]', name: '[Learner name]', role: '[Role]' },
  { quote: '[Learner quote 3]', name: '[Learner name]', role: '[Role]' },
  { switch: ['[From role]', '[To role]'], quote: '[Career-switch quote]', name: '[Learner name]', role: '[Role]' },
];

// Company network: where learners work. PLACEHOLDER names. To show a logo, add
// `logo: 'assets/images/companies/name.svg'` (only logos you have permission to use).
const COMPANIES = [
  [
    { name: '[Company 1]' }, { name: '[Company 2]' }, { name: '[Company 3]' }, { name: '[Company 4]' },
    { name: '[Company 5]' }, { name: '[Company 6]' }, { name: '[Company 7]' }, { name: '[Company 8]' },
  ],
  [
    { name: '[Company 9]' }, { name: '[Company 10]' }, { name: '[Company 11]' }, { name: '[Company 12]' },
    { name: '[Company 13]' }, { name: '[Company 14]' }, { name: '[Company 15]' }, { name: '[Company 16]' },
  ],
];

function renderCompanies() {
  document.querySelectorAll('[data-company-row]').forEach((track) => {
    const row = COMPANIES[Number(track.dataset.companyRow)] || [];
    const tile = (c, hidden) => `<li class="company"${hidden ? ' aria-hidden="true"' : ''}>${
      c.logo ? `<img src="${esc(c.logo)}" alt="${hidden ? '' : esc(c.name)}" loading="lazy">` : `<span>${esc(c.name)}</span>`
    }</li>`;
    // Second copy makes the loop seamless; screen readers hear the list once.
    track.innerHTML = row.map((c) => tile(c, false)).join('') + row.map((c) => tile(c, true)).join('');
  });
}

// Backers: investors and advisors. PLACEHOLDER data. Add `photo: 'assets/images/backers/name.jpg'`
// to show a picture instead of the initials circle.
const BACKERS = [
  { name: '[Backer name]', role: '[Role]', org: '[Company / fund]' },
  { name: '[Backer name]', role: '[Role]', org: '[Company / fund]' },
  { name: '[Backer name]', role: '[Role]', org: '[Company / fund]' },
  { name: '[Backer name]', role: '[Role]', org: '[Company / fund]' },
  { name: '[Backer name]', role: '[Role]', org: '[Company / fund]' },
  { name: '[Backer name]', role: '[Role]', org: '[Company / fund]' },
  { name: '[Backer name]', role: '[Role]', org: '[Company / fund]' },
  { name: '[Backer name]', role: '[Role]', org: '[Company / fund]' },
];

function renderBackers() {
  const list = document.querySelector('[data-backers]');
  if (!list) return;
  list.innerHTML = BACKERS.map((b) => {
    const pic = b.photo
      ? `<img class="backer-photo" src="${esc(b.photo)}" alt="" loading="lazy">`
      : `<div class="avatar" aria-hidden="true">${esc(initials(b.name))}</div>`;
    return `<li class="backer">${pic}<h3>${esc(b.name)}</h3><p>${esc(b.role)}</p><span class="backer-org">${esc(b.org)}</span></li>`;
  }).join('');
}

const initials = (name) => (name.startsWith('[') ? '[ ]' : name.split(' ').map((w) => w[0]).join('').slice(0, 2).toUpperCase());

function renderMarquees() {
  const chips = MENTOR_AREAS.map((a) => `<span class="chip">${esc(a)}</span>`).join('');
  document.querySelector('#area-track').innerHTML = chips + chips;

  const cards = MENTORS.map(
    (m) => `<article class="mentor"><div class="avatar" aria-hidden="true">${esc(initials(m.name))}</div><h3>${esc(m.name)}</h3><p>${esc(m.role)}</p></article>`
  ).join('');
  document.querySelector('#mentor-track').innerHTML = cards + cards;
}

// One story card (used by the vertical columns below).
function storyCard(s) {
  if (s.highlight) {
    return `<article class="story highlight"><div class="big">${esc(s.big)}</div><p>${esc(s.text)}</p></article>`;
  }
  const sw = s.switch ? `<div class="switch"><span>${esc(s.switch[0])}</span>→<span>${esc(s.switch[1])}</span></div>` : '';
  return `<article class="story">${sw}<blockquote>${esc(s.quote)}</blockquote>
    <div class="story-person"><div class="avatar" aria-hidden="true">${esc(initials(s.name))}</div>
    <div><b>${esc(s.name)}</b><span>${esc(s.role)}</span></div></div></article>`;
}

// Three columns that scroll up / down / up. Each column has two tracks
// with the same cards, so the loop is seamless.
function storyColumns() {
  const cols = [0, 1, 2].map((c) => {
    const items = STORIES.filter((_, i) => i % 3 === c).map(storyCard).join('');
    const dir = c === 1 ? 'down' : 'up';
    return `<div class="stories-col" data-dir="${dir}">
      <div class="stories-track a">${items}</div>
      <div class="stories-track b" aria-hidden="true">${items}</div>
    </div>`;
  });
  return `<div class="stories-cols">${cols.join('')}</div>`;
}

function renderStories() {
  const box = document.querySelector('#stories-list');
  if (!box) return;
  const skeleton = `<div class="stories-skeleton" aria-hidden="true">
    <div class="skel-card"></div><div class="skel-card"></div><div class="skel-card"></div>
  </div>`;
  box.innerHTML = skeleton;
  const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  setTimeout(() => { box.innerHTML = storyColumns(); }, reduce ? 0 : 1400);
}

// programCard() lives in main.js (shared with programs.html).

async function loadPrograms() {
  const grid = document.querySelector('#program-grid');
  try {
    const courses = await getJson('/courses');
    if (courses.length) {
      // Live programs replace the placeholder cards.
      grid.innerHTML = courses.map(programCard).join('');
      tickCountdowns();
    }
    fillCourseSelects(courses);
    fillFooter(courses);
  } catch {
    // Keep the placeholder cards visible if the backend is unreachable.
    fillFooter([]);
  }
}

// Community showcase video: plays only while visible, with a mute/unmute toggle.
function initHeroVideo() {
  const box = document.querySelector('[data-hero-video]');
  if (!box) return;
  const video = box.querySelector('video');
  const btn = box.querySelector('.hero-video-sound');

  btn.addEventListener('click', () => {
    video.muted = !video.muted;
    if (!video.muted) video.play().catch(() => {});
    btn.setAttribute('aria-pressed', String(!video.muted));
    btn.setAttribute('aria-label', video.muted ? 'Unmute video' : 'Mute video');
  });

  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([e]) => {
      if (e.isIntersecting) video.play().catch(() => {});
      else video.pause();
    }, { threshold: 0.15 }).observe(box);
  }
}

document.addEventListener('DOMContentLoaded', () => {
  initHeroVideo();
  renderMarquees();
  renderCompanies();
  renderBackers();
  renderStories();
  loadPrograms();
});
