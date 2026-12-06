// Program detail page: course.html?slug=<course-slug>
// Layout (top to bottom): offer bar, centred hero over a looping background video, key facts
// row, "Mentors from" strip, program at a glance (auto-advancing tabs), curriculum (phase list
// + module grid), mentors carousel, tools (icons fly in while you scroll), projects, career
// support (auto-advancing list), FAQs, fees, then the apply form in course.html and other programs.
// js/detail.js adds the progress line, the sticky section links and the bottom bar.

const pad2 = (n) => String(n).padStart(2, '0');
// Background video for every program hero. A program can set its own with "heroVideo".
const HERO_VIDEO = 'assets/videos/program-hero.mp4';
const reduceMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

// "11 Dec" style date, or a placeholder
const shortDate = (iso, placeholder = '[date]') => {
  const d = iso ? new Date(iso) : null;
  return d && !Number.isNaN(d.getTime()) ? d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }) : placeholder;
};

// Buttons: solid (with an arrow segment) and outlined
const solidBtn = (href, label, attrs = '') =>
  `<a class="pg-btn pg-btn-solid" href="${href}"${attrs}><span>${esc(label)}</span><i aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M9 5l7 7-7 7"/></svg></i></a>`;
const lineBtn = (href, label, attrs = '') => `<a class="pg-btn pg-btn-line" href="${href}"${attrs}>${esc(label)}</a>`;

function countdown(c, prefix) {
  return c.enrolmentEnds
    ? `<span data-countdown="${esc(c.enrolmentEnds)}" data-prefix="${esc(prefix)}">&nbsp;</span>`
    : `<span>${esc(prefix)}[00d : 00h : 00m : 00s]</span>`;
}

/* ---------- Key facts row ----------
   Default: weeks | experts | enrolment date | buttons, in one row.
   With "statsVideo" (set in courses.json): buttons above the facts on the left, the video on the right. */
function statsBlock(c, weeks, experts, brochureAttrs) {
  const facts = `
        <div class="pg-stat"><b>${esc(weeks)}</b><span>weeks</span></div>
        <div class="pg-stat"><b>${esc(experts)}</b><span>experts</span></div>
        <div class="pg-stat pg-stat-date"><b>${esc(shortDate(c.enrolmentEnds))}</b><span>${countdown(c, 'enrolment ends in ')}</span></div>`;
  const buttons = `<div class="pg-stat-cta">${solidBtn('#apply', 'Apply now')}${lineBtn(brochureAttrs.href, 'Get the full curriculum', brochureAttrs.extra)}</div>`;

  if (!c.statsVideo) {
    return `<section class="pg-stats"><div class="pg-in pg-stats-in">${facts}${buttons}</div></section>`;
  }
  return `
    <section class="pg-stats pg-stats-media">
      <div class="pg-in pg-stats-media-in">
        <div class="pg-stats-left">
          ${buttons}
          <div class="pg-stats-in">${facts}</div>
        </div>
        <div class="pg-stats-video">
          <video src="${esc(c.statsVideo)}" muted loop playsinline preload="metadata" aria-hidden="true"${reduceMotion() ? '' : ' autoplay'}></video>
        </div>
      </div>
    </section>`;
}

/* ---------- Hero, key facts, "Mentors from" ---------- */
function heroBlock(c, weeks, experts, brochureAttrs) {
  const offer = isFilled(c.offer)
    ? `<div class="pg-offer" data-offer><p>${esc(c.offer)} <a href="#apply">Apply now <span aria-hidden="true">→</span></a></p>
        <button type="button" data-offer-close aria-label="Hide this message">&times;</button></div>`
    : '';
  const video = c.heroVideo || HERO_VIDEO;
  return `
  <div class="pg-top" data-hero>
    <div class="pg-in">${offer}</div>
    <section class="pg-hero">
      <div class="pg-in pg-hero-in">
        <video class="pg-hero-video" src="${esc(video)}" muted loop playsinline preload="metadata" aria-hidden="true"${reduceMotion() ? '' : ' autoplay'}></video>
        <div class="pg-hero-text">
          <p class="pg-chips"><span>${esc(weeks)} Weeks</span><i aria-hidden="true"></i><span>Enrolment ends ${esc(formatDate(c.enrolmentEnds, '[date]'))}</span></p>
          <h1>${esc(c.title)}</h1>
          <p class="pg-lead">${esc(c.summary)}</p>
          <div class="pg-cta">${lineBtn(brochureAttrs.href, 'Download brochure', brochureAttrs.extra)}${solidBtn('#apply', 'Apply now')}</div>
          ${c.video ? `<button class="pg-watch" type="button" data-video="${esc(c.video)}" data-video-title="${esc(c.title)} intro video">
            <span aria-hidden="true">▶</span> Watch the intro video</button>` : ''}
        </div>
      </div>
    </section>
    ${statsBlock(c, weeks, experts, brochureAttrs)}
    <section class="pg-from">
      <div class="pg-in pg-from-in">
        <div class="pg-from-label">
          <p>Mentors from</p>
          <span class="pg-avatars" aria-hidden="true">${(c.mentors || []).slice(0, 4).map((m) => m.photo
            ? `<img src="${esc(m.photo)}" alt="">` : `<span>${esc(initialsOf(m.name))}</span>`).join('')}</span>
        </div>
        <div class="cp-logos-marquee">
          <ul class="cp-logos">${[false, true].map((copy) => Array.from({ length: 8 }, (_, i) =>
            `<li${copy ? ' aria-hidden="true"' : ''}>[Company ${i + 1}]</li>`).join('')).join('')}</ul>
        </div>
      </div>
    </section>
  </div>`;
}

const isFilled = (s) => typeof s === 'string' && s.trim() !== '' && !/^\[.*\]$/.test(s.trim());

/* ---------- Program at a glance ---------- */
function glanceArt(c, i, g) {
  const tools = c.tools || [];
  const pick = Array.from({ length: Math.min(6, tools.length) }, (_, k) => tools[(i * 3 + k) % tools.length]);
  const spots = [[14, 26], [28, 14], [46, 11], [64, 15], [80, 24], [90, 38]]; // all clear of the terminal card
  return `<div class="pg-art" data-glance aria-hidden="true">
    <div class="pg-art-card">
      <span class="pg-handle" style="left:6%;top:9%"></span><span class="pg-handle" style="right:6%;top:9%"></span>
      <span class="pg-handle" style="left:6%;bottom:9%"></span><span class="pg-handle" style="right:6%;bottom:9%"></span>
      ${pick.map((t, k) => `<span class="pg-chiptile glance-float" style="left:${spots[k][0]}%;top:${spots[k][1]}%;--float-delay:${k * -450}ms">${esc(initialsOf(t))}</span>`).join('')}
      <div class="pg-term pg-term-back"><i></i><i></i><i></i></div>
      <div class="pg-term"><span class="pg-dots"><i></i><i></i><i></i></span>
        <code>&gt; ${esc((g.points && g.points[0]) || g.label)}</code>
        <code class="pg-term-2">${esc(g.label)} …<span class="pg-caret glance-blink"></span></code>
      </div>
    </div>
  </div>`;
}

function glanceSection(c) {
  const glance = c.glance || [];
  if (!glance.length) return '';
  return `
  <section class="pg-sec pg-glance" id="glance" data-nav="Overview">
    <div class="pg-in">
      <h2 class="pg-h2">Program at a glance</h2>
      <div data-cycle>
        <div class="pg-tabs" role="tablist" aria-label="Program at a glance">
          ${glance.map((g, i) => `<button class="pg-tab${i === 0 ? ' is-active' : ''}" type="button" role="tab" id="gl-tab-${i}"
            aria-selected="${i === 0}" aria-controls="gl-panel-${i}" data-cycle-tab="${i}">${esc(g.label || g.title)}<span class="pg-bar"></span></button>`).join('')}
        </div>
        ${glance.map((g, i) => `
        <div class="pg-glance-panel" role="tabpanel" id="gl-panel-${i}" aria-labelledby="gl-tab-${i}" data-cycle-panel="${i}"${i === 0 ? '' : ' hidden'}>
          <div class="pg-glance-text">
            <p class="pg-kicker">${pad2(i + 1)} ${esc(g.label || '')}</p>
            <h3>${esc(g.title)}</h3>
            <p>${esc(g.text)}</p>
            ${g.points?.length ? `<ul class="pg-pills">${g.points.map((p) => `<li>${esc(p)}</li>`).join('')}</ul>` : ''}
          </div>
          ${glanceArt(c, i, g)}
        </div>`).join('')}
      </div>
    </div>
  </section>`;
}

/* ---------- Curriculum ---------- */
function curriculumSection(c, brochureAttrs) {
  const moduleCount = c.phases.reduce((n, p) => n + p.modules.length, 0);
  let number = 0;
  return `
  <section class="pg-sec pg-light pg-curr" id="curriculum" data-nav="Curriculum">
    <div class="pg-in">
      <div class="pg-head">
        <h2 class="pg-h2">Program curriculum</h2>
        <p>${moduleCount} modules · ${c.phases.length} phases · ${c.projects?.length || 0} portfolio projects</p>
      </div>
      <div class="pg-curr-grid" data-cycle>
        <div class="pg-phases" role="tablist" aria-label="Curriculum phases">
          ${c.phases.map((p, i) => `<button class="pg-phase${i === 0 ? ' is-active' : ''}" type="button" role="tab" id="ph-tab-${i}"
            aria-selected="${i === 0}" aria-controls="ph-panel-${i}" data-cycle-tab="${i}">
            <span class="pg-bar"></span>
            <span class="pg-phase-short">Phase ${i + 1}</span>
            <span class="pg-phase-full"><strong>${esc(p.name)}</strong><span>${esc(p.summary || '')}</span><em>[ ${p.modules.length} MODULES ]</em></span>
          </button>`).join('')}
        </div>
        <div class="pg-phase-panels">
          ${c.phases.map((p, i) => `<div class="pg-modules" role="tabpanel" id="ph-panel-${i}" aria-labelledby="ph-tab-${i}" data-cycle-panel="${i}"${i === 0 ? '' : ' hidden'}>
            ${p.modules.map((m) => {
              number += 1;
              return `<article class="pg-module"><p class="pg-module-no">Module ${pad2(number)}</p><h3>${esc(m.title)}</h3><p>${esc(m.text)}</p></article>`;
            }).join('')}
          </div>`).join('')}
        </div>
      </div>
      <div class="pg-deeper">
        <h3>Want to dive deeper into the details?</h3>
        ${solidBtn(brochureAttrs.href, 'Get the full curriculum', brochureAttrs.extra)}
      </div>
    </div>
  </section>`;
}

/* ---------- Mentors carousel ---------- */
function mentorSlide(m, clone) {
  return `<article class="pg-mentor"${clone ? ' aria-hidden="true"' : ''}>
    <div class="pg-mentor-photo">
      ${m.photo ? `<img src="${esc(m.photo)}" alt="" loading="lazy">`
        : `<span class="pg-monogram mentor-orbit"><span class="mentor-photo">${esc(initialsOf(m.name))}</span><span class="orbit-dot"></span></span>`}
    </div>
    <div class="pg-mentor-body">
      <h3>${esc(m.name)}</h3>
      <p class="pg-mentor-role">${esc(m.role)} @ <b>${esc(m.company)}</b></p>
      <p>${esc(m.bio)}</p>
      <p class="pg-mentor-years">${esc(m.years)} years of experience</p>
    </div>
  </article>`;
}

function mentorsSection(c) {
  if (!c.mentors?.length) return '';
  const set = (clone) => c.mentors.map((m) => mentorSlide(m, clone)).join('');
  return `
  <section class="pg-sec pg-mentors" id="mentors" data-nav="Mentors">
    <div class="pg-in">
      <h2 class="pg-h2">Learn from experts who<br>build with AI</h2>
      <div class="pg-carousel" data-carousel data-count="${c.mentors.length}" aria-roledescription="carousel" aria-label="Mentors">
        <div class="pg-car-track">${set(true)}${set(false)}${set(true)}</div>
        <button class="pg-car-btn prev" type="button" data-car="-1" aria-label="Previous mentor"><svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg></button>
        <button class="pg-car-btn next" type="button" data-car="1" aria-label="Next mentor"><svg viewBox="0 0 24 24"><path d="M9 5l7 7-7 7"/></svg></button>
      </div>
    </div>
  </section>`;
}

/* ---------- Tools ---------- */
// Official logos in assets/images/tools/, keyed by the tool name used in courses.json.
// A tool covering two products ("HTML & CSS") lists one [name, file] per card.
// A tool that is not listed here shows its initials instead.
const TOOL_LOGOS = {
  'HTML & CSS': [['HTML', 'html5.svg'], ['CSS', 'css3.svg']], 'Git & GitHub': [['Git', 'git.svg'], ['GitHub', 'github.svg']],
  'JavaScript': 'javascript.svg', 'React': 'react.svg', 'Node.js': 'nodejs.svg', 'Express': 'express.svg', 'MongoDB': 'mongodb.svg',
  'PostgreSQL': 'postgresql.svg', 'GitHub Copilot': 'githubcopilot.svg', 'Cursor': 'cursor.svg', 'OpenAI API': 'openai.svg',
  'Vercel': 'vercel.svg', 'Linux': 'linux.svg', 'Bash': 'bash.svg', 'AWS': 'aws.svg', 'Docker': 'docker.svg',
  'Kubernetes': 'kubernetes.svg', 'Terraform': 'terraform.svg', 'GitHub Actions': 'githubactions.svg', 'Prometheus': 'prometheus.svg',
  'Grafana': 'grafana.svg', 'Python': 'python.svg', 'ChatGPT': 'chatgpt.svg', 'Kali Linux': 'kalilinux.svg', 'Wireshark': 'wireshark.svg',
  'Nmap': 'nmap.png', 'Burp Suite': 'burpsuite.svg', 'Metasploit': 'metasploit.svg', 'Splunk': 'splunk.svg', 'Wazuh': 'wazuh.svg',
  'MITRE ATT&CK': 'mitre.svg', 'OWASP ZAP': 'owaspzap.svg', 'Excel': 'excel.svg', 'Google Sheets': 'googlesheets.svg', 'SQL': 'sql.svg',
  'MySQL': 'mysql.svg', 'pandas': 'pandas.svg', 'Jupyter': 'jupyter.svg', 'Power BI': 'powerbi.svg', 'Tableau': 'tableau.png',
  'Microsoft Copilot': 'microsoftcopilot.svg',
};
// Logos that are wide wordmarks get a wider card so they stay readable
const WIDE_LOGOS = new Set(['openai.svg', 'tableau.png', 'splunk.svg', 'wazuh.svg', 'mitre.svg']);
// One card per product: [{ name, file }]
const toolCards = (tools) => tools.flatMap((t) => {
  const logo = TOOL_LOGOS[t];
  if (Array.isArray(logo)) return logo.map(([name, file]) => ({ name, file }));
  return [{ name: t, file: logo || '' }];
});

// Where the cards settle, as [x%, y%, size] inside the tools box. They form a top band,
// two side columns and a bottom band; the heading's area (x 26–74%, y 30–70%) stays empty.
// Listed in fill order, so programs with fewer tools still look evenly spread.
const TOOL_SPOTS = [
  [8, 12, 'l'], [34, 8, 'l'], [62, 10, 'l'], [90, 12, 'l'],
  [15, 52, 'l'], [86, 50, 'l'],
  [24, 90, 'l'], [56, 92, 'l'], [79, 86, 'm'],
  [48, 22, 'm'], [6, 86, 'm'],
  [22, 28, 's'], [76, 28, 's'], [94, 80, 's'], [40, 84, 's'], [76, 6, 's'],
];

function toolsSection(c) {
  const cards = toolCards(c.tools || []);
  return `
  <section class="pg-tools" id="toolkit" data-nav="Tools" data-tools>
    <div class="pg-in pg-tools-stage">
      <div class="pg-tools-map" aria-hidden="true"></div>
      <ul class="pg-tools-field" aria-label="Tools">
        ${cards.map((t, i) => {
          const [x, y, size] = TOOL_SPOTS[i % TOOL_SPOTS.length];
          const mark = t.file ? `<img src="assets/images/tools/${t.file}" alt="" loading="lazy">` : esc(initialsOf(t.name));
          return `<li class="pg-tool is-${size}${WIDE_LOGOS.has(t.file) ? ' is-wide' : ''}" style="left:${x}%;top:${y}%" data-dx="${x < 50 ? -1 : 1}" data-dy="${y < 50 ? -1 : 1}" title="${esc(t.name)}">
            <b class="pg-tool-mark" aria-hidden="true">${mark}</b><span class="pg-tool-name">${esc(t.name)}</span></li>`;
        }).join('')}
      </ul>
      <div class="pg-tools-center"><h2 class="pg-h2">Tools you will build with</h2></div>
    </div>
  </section>`;
}

/* ---------- Projects ---------- */
function projectsSection(c) {
  if (!c.projects?.length) return '';
  return `
  <section class="pg-sec pg-projects" id="projects" data-nav="Projects">
    <div class="pg-in">
      <h2 class="pg-h2 pg-h2-ruled">Real-world projects you will ship</h2>
      <div class="pg-proj-grid">
        ${c.projects.map((p, i) => `<article class="pg-proj">
          <div class="pg-proj-art ${esc(c.accent)}" style="--k:${i}" aria-hidden="true"><span>${esc(p.company)}</span></div>
          <h3>${esc(p.title)}</h3>
          <p>${esc(p.text)}</p>
          ${p.brief ? lineBtn(esc(p.brief), 'Download sample brief', ' download') : lineBtn('#apply', 'Download sample brief')}
        </article>`).join('')}
      </div>
    </div>
  </section>`;
}

/* ---------- Career support ---------- */
function careerSection(c) {
  if (!c.perks?.length) return '';
  return `
  <section class="pg-sec pg-light pg-career" id="careers" data-nav="Careers">
    <div class="pg-in">
      <h2 class="pg-h2 pg-h2-pad">Support that lasts beyond the program</h2>
      <div class="pg-career-grid" data-cycle>
        <div class="pg-career-list" role="tablist" aria-label="Career support">
          ${c.perks.map((p, i) => `<button class="pg-career-item${i === 0 ? ' is-active' : ''}" type="button" role="tab" id="cr-tab-${i}"
            aria-selected="${i === 0}" aria-controls="cr-panel-${i}" data-cycle-tab="${i}">
            <span class="pg-bar"></span>
            <span class="pg-career-no">${pad2(i + 1)}</span>
            <strong>${esc(p.title)}</strong>
            <span class="pg-career-text">${esc(p.text)}</span>
          </button>`).join('')}
          <div class="pg-career-fill" aria-hidden="true"></div>
        </div>
        <div class="pg-career-art">
          ${c.perks.map((p, i) => `<div class="pg-career-visual" role="tabpanel" id="cr-panel-${i}" aria-labelledby="cr-tab-${i}" data-cycle-panel="${i}"${i === 0 ? '' : ' hidden'}>
            <span class="pg-rings" aria-hidden="true"><i></i><i></i><i></i></span>
            <span class="pg-career-big" aria-hidden="true">${pad2(i + 1)}</span>
          </div>`).join('')}
        </div>
      </div>
    </div>
  </section>`;
}

/* ---------- FAQs ---------- */
function faqSection(c) {
  if (!c.faqs?.length) return '';
  return `
  <section class="pg-sec pg-faq" id="faqs" data-nav="FAQs">
    <div class="pg-in pg-faq-grid">
      <div class="pg-faq-side">
        <h2 class="pg-h2">Questions, answered</h2>
        <div class="pg-faq-box">
          <h3>Ready to start?</h3>
          <p>Apply in under a minute. An advisor will call you to walk through the program, fees and next steps.</p>
          ${lineBtn('#apply', 'Apply now')}
        </div>
      </div>
      <div class="pg-faq-list">
        ${c.faqs.map((f, i) => `<details class="pg-q"${i === 0 ? ' open' : ''}><summary>${esc(f.q)}<span class="pg-plus" aria-hidden="true"></span></summary><p>${esc(f.a)}</p></details>`).join('')}
      </div>
    </div>
  </section>`;
}

/* ---------- Fees ---------- */
function feesSection(c, brochureAttrs) {
  if (!c.pricing) return '';
  const arrow = '<svg class="pg-incl-arrow" viewBox="0 0 36 20" aria-hidden="true"><path d="M1 1h26l8 9-8 9H1l7-9z"/></svg>';
  return `
  <section class="pg-sec pg-fees" id="fees" data-nav="Fees">
    <div class="pg-in pg-fees-in">
      <div class="pg-price">
        <h2>${esc(c.title)}</h2>
        <p class="pg-price-was"><s>${esc(c.pricing.price)}</s></p>
        <p class="pg-price-now">${esc(c.pricing.offerPrice)}</p>
        <p class="pg-price-note">${esc(c.pricing.note)}</p>
        <p class="pg-price-emi">${esc(c.pricing.emi)}</p>
        <p class="pg-price-count">${countdown(c, 'Offer ends in ')}</p>
        <div class="pg-cta">${solidBtn('#apply', 'Apply now')}${lineBtn(brochureAttrs.href, 'Download brochure', brochureAttrs.extra)}</div>
      </div>
      <div class="pg-incl">
        <h3>What's included</h3>
        <ul>${(c.pricing.includes || []).map((x) => `<li>${arrow}<span>${esc(x)}</span></li>`).join('')}</ul>
      </div>
    </div>
  </section>`;
}

function relatedPrograms(c, all) {
  const others = (all || []).filter((o) => o.slug !== c.slug);
  if (!others.length) return '';
  return `
    <section class="section cp-related" id="more-programs">
      <div class="wrap">
        <div class="section-head"><span class="eyebrow">Keep exploring</span><h2>Other programs</h2></div>
        <div class="grid-3 cp-related-grid">${others.map(programCard).join('')}</div>
      </div>
    </section>`;
}

function renderCourse(c, all) {
  document.title = `${c.title} | Nfskills`;
  const weeks = orPlaceholder(c.weeks, '[00]');
  const experts = orPlaceholder(c.experts, '[00]+');
  const brochureAttrs = c.brochure ? { href: esc(c.brochure), extra: ' download' } : { href: '#apply', extra: '' };

  document.querySelector('#course').innerHTML = `
    ${heroBlock(c, weeks, experts, brochureAttrs)}
    ${glanceSection(c)}
    ${curriculumSection(c, brochureAttrs)}
    ${mentorsSection(c)}
    ${toolsSection(c)}
    ${projectsSection(c)}
    ${careerSection(c)}
    ${faqSection(c)}
    ${feesSection(c, brochureAttrs)}`;
  document.querySelector('#apply').insertAdjacentHTML('afterend', relatedPrograms(c, all));

  document.querySelector('#apply-title').textContent = `Apply for ${c.title}`;
  document.querySelector('#apply').hidden = false;
  initDetailChrome({
    root: document.querySelector('#course'),
    title: c.title,
    barInner: `
      <div class="pg-bar-fact"><small>Enrolment ends on</small><b>${esc(formatDate(c.enrolmentEnds, '[date]'))}</b></div>
      <div class="pg-bar-fact"><small>Course starting on</small><b>${esc(formatDate(c.startDate))}</b></div>
      <div class="pg-bar-fact"><small>Duration</small><b>${esc(weeks)} weeks</b></div>
      <div class="pg-bar-cta">${solidBtn('#apply', 'Apply now')}</div>`,
    ctaHref: '#apply',
    formSelector: '#apply',
  });
  tickCountdowns();

  const root = document.querySelector('#course');
  root.querySelectorAll('[data-cycle]').forEach(initCycle);
  initCarousel(root.querySelector('[data-carousel]'));
  initTools(root.querySelector('[data-tools]'));
  root.querySelector('[data-offer-close]')?.addEventListener('click', (e) => e.target.closest('[data-offer]').remove());
}

/* ---------- Behaviour ---------- */

// Tabs that advance on their own: the active tab's progress bar fills, and when its
// animation ends the next tab opens. Pauses while hovered or off screen; a click restarts it.
function initCycle(box) {
  const tabs = [...box.querySelectorAll('[data-cycle-tab]')];
  const panels = [...box.querySelectorAll('[data-cycle-panel]')];
  if (!tabs.length) return;
  let current = 0;

  const show = (i, focus) => {
    current = (i + tabs.length) % tabs.length;
    tabs.forEach((t, k) => {
      const on = k === current;
      t.classList.toggle('is-active', on);
      t.setAttribute('aria-selected', String(on));
      t.tabIndex = on ? 0 : -1;
      // restart the bar animation
      const bar = t.querySelector('.pg-bar');
      if (bar) { bar.style.animation = 'none'; void bar.offsetWidth; bar.style.animation = ''; }
    });
    panels.forEach((p) => { p.hidden = p.dataset.cyclePanel !== String(current); });
    if (focus) tabs[current].focus();
  };
  tabs.forEach((t, k) => {
    t.addEventListener('click', () => show(k));
    t.querySelector('.pg-bar')?.addEventListener('animationend', () => { if (k === current) show(current + 1); });
    t.addEventListener('keydown', (e) => {
      const keys = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 };
      if (keys[e.key]) { e.preventDefault(); show(current + keys[e.key], true); }
    });
  });
  show(0);
  // only run while on screen
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => box.classList.toggle('is-running', entry.isIntersecting), { threshold: 0.25 }).observe(box);
  } else {
    box.classList.add('is-running');
  }
}

// Mentors carousel: one large card in the middle with its neighbours peeking in at the sides.
// The slides are rendered three times so it can loop endlessly in both directions.
function initCarousel(car) {
  if (!car) return;
  const track = car.querySelector('.pg-car-track');
  const slides = [...track.children];
  const n = Number(car.dataset.count);
  let index = n; // first slide of the middle set

  const place = (animate) => {
    track.classList.toggle('no-anim', !animate);
    const slide = slides[index];
    const offset = car.clientWidth / 2 - (slide.offsetLeft + slide.offsetWidth / 2);
    track.style.transform = `translateX(${offset}px)`;
    slides.forEach((s, k) => {
      const on = k === index;
      s.classList.toggle('is-current', on);
      s.inert = !on;
    });
  };
  const go = (step) => { index += step; place(true); };
  track.addEventListener('transitionend', (e) => {
    if (e.target !== track) return;
    if (index < n || index >= 2 * n) { index = n + ((index % n) + n) % n; place(false); }
  });
  car.querySelectorAll('[data-car]').forEach((b) => b.addEventListener('click', () => go(Number(b.dataset.car))));
  car.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft') go(-1);
    if (e.key === 'ArrowRight') go(1);
  });
  // swipe on touch screens
  let startX = null;
  car.addEventListener('pointerdown', (e) => { startX = e.clientX; });
  car.addEventListener('pointerup', (e) => {
    if (startX === null) return;
    const dx = e.clientX - startX;
    if (Math.abs(dx) > 50) go(dx < 0 ? 1 : -1);
    startX = null;
  });
  addEventListener('resize', () => place(false));
  place(false);
}

// Tools: the section is extra tall and its stage sticks to the screen; as you scroll
// through it the tool tiles fade and drift into place one after another.
function initTools(sec) {
  if (!sec) return;
  const tiles = [...sec.querySelectorAll('.pg-tool')];
  const wide = matchMedia('(min-width: 901px)');
  let ticking = false;

  const update = () => {
    ticking = false;
    if (!wide.matches || reduceMotion()) {
      tiles.forEach((t) => { t.style.opacity = ''; t.style.transform = ''; });
      return;
    }
    const r = sec.getBoundingClientRect();
    const travel = r.height - innerHeight;
    const lead = innerHeight * 0.25; // start just before the stage pins in place
    const progress = Math.min(1, Math.max(0, (lead - r.top) / (travel + lead)));
    tiles.forEach((t, i) => {
      const start = (i / tiles.length) * 0.55;
      const k = Math.min(1, Math.max(0, (progress - start) / 0.22));
      const ease = 1 - (1 - k) ** 3;
      const d = 56 * (1 - ease);
      t.style.opacity = String(ease);
      t.style.transform = `translate(-50%, -50%) translate(${t.dataset.dx * d}px, ${t.dataset.dy * d}px) scale(${0.72 + 0.28 * ease})`;
    });
  };
  const onScroll = () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } };
  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('resize', onScroll);
  update();
}

async function loadCourse() {
  const slug = new URLSearchParams(location.search).get('slug');
  const root = document.querySelector('#course');

  let courses = [];
  try {
    courses = await getJson('/courses');
    fillFooter(courses);
    fillCourseSelects(courses, slug);
  } catch {
    fillFooter([]);
  }

  try {
    if (!slug) throw new Error('missing slug');
    renderCourse(await getJson(`/courses/${encodeURIComponent(slug)}`), courses);
  } catch (err) {
    console.error(err);
    root.innerHTML = `<div class="center-page"><div><h1>Program not found</h1>
      <p>We could not find that program. It may have moved, or the backend is not running.</p>
      <a class="btn btn-primary" href="programs.html">See all programs</a></div></div>`;
  }
}

document.addEventListener('DOMContentLoaded', loadCourse);
