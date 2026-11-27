// Program detail page: course.html?slug=<course-slug>
// Section order: hero + enrolment card, mentors-from strip, program at a glance (tabs),
// curriculum (phase tabs + module cards), mentors, toolkit, projects, career support,
// fees, FAQs, then the apply form that lives in course.html.

const pad2 = (n) => String(n).padStart(2, '0');
const PREVIEW_MODULES = 3;

function countdownOrSoon(c, prefix) {
  return c.enrolmentEnds
    ? `<span data-countdown="${esc(c.enrolmentEnds)}" data-rich data-prefix="${esc(prefix)}">&nbsp;</span>`
    : `<span><span>${esc(prefix)}</span><b>[00d : 00h : 00m : 00s]</b></span>`;
}

function glanceTabs(glance) {
  return `
    <div class="cp-tabs" role="tablist" aria-label="Program at a glance">
      ${glance.map((g, i) => `<button class="cp-tab${i === 0 ? ' is-active' : ''}" type="button" role="tab" id="gl-tab-${i}"
        aria-selected="${i === 0}" aria-controls="gl-panel-${i}" data-tab-group="glance" data-tab="${i}">${esc(g.label || g.title)}</button>`).join('')}
    </div>
    ${glance.map((g, i) => `
      <div class="cp-panel glance-panel" role="tabpanel" id="gl-panel-${i}" aria-labelledby="gl-tab-${i}" data-panel-group="glance" data-panel="${i}"${i === 0 ? '' : ' hidden'}>
        <span class="cp-num">${pad2(i + 1)}</span>
        <div>
          <h3>${esc(g.title)}</h3>
          <p>${esc(g.text)}</p>
          ${g.points?.length ? `<ul class="cp-pills">${g.points.map((p) => `<li>${esc(p)}</li>`).join('')}</ul>` : ''}
        </div>
      </div>`).join('')}`;
}

function curriculum(c) {
  const moduleCount = c.phases.reduce((n, p) => n + p.modules.length, 0);
  let number = 0;
  return `
    <div class="section-head">
      <span class="eyebrow">Curriculum</span>
      <h2 data-fx="shine">Program curriculum</h2>
      <p class="cp-meta">${moduleCount} modules · ${c.phases.length} phases · ${c.projects?.length || 0} portfolio projects</p>
    </div>
    <div class="cp-tabs" role="tablist" aria-label="Curriculum phases">
      ${c.phases.map((p, i) => `<button class="cp-tab${i === 0 ? ' is-active' : ''}" type="button" role="tab" id="ph-tab-${i}"
        aria-selected="${i === 0}" aria-controls="ph-panel-${i}" data-tab-group="phase" data-tab="${i}">Phase ${i + 1}</button>`).join('')}
    </div>
    ${c.phases.map((p, i) => `
      <div class="cp-panel phase-panel" role="tabpanel" id="ph-panel-${i}" aria-labelledby="ph-tab-${i}" data-panel-group="phase" data-panel="${i}"${i === 0 ? '' : ' hidden'}>
        <div class="phase-head">
          <div><h3>${esc(p.name)}</h3><p>${esc(p.summary || '')}</p></div>
          <span class="cp-count">[ ${p.modules.length} Modules ]</span>
        </div>
        <div class="module-grid">
          ${p.modules.map((m, j) => {
            number += 1;
            return `<article class="module-card"${j >= PREVIEW_MODULES ? ' data-extra hidden' : ''}>
              <span class="module-no">Module ${pad2(number)}</span>
              <h4>${esc(m.title)}</h4>
              <p>${esc(m.text)}</p>
            </article>`;
          }).join('')}
        </div>
        ${p.modules.length > PREVIEW_MODULES ? `<button class="link-arrow cp-more" type="button" data-show-all>View all ${p.modules.length} modules</button>` : ''}
      </div>`).join('')}
    <div class="cp-deeper">
      <p>Want to dive deeper into the details?</p>
      <a class="btn btn-ghost" href="${c.brochure ? esc(c.brochure) : '#apply'}"${c.brochure ? ' download' : ''}>Get the full curriculum</a>
    </div>`;
}

function renderCourse(c) {
  document.title = `${c.title} | Nfskills`;
  const weeks = orPlaceholder(c.weeks, '[00]');
  const experts = orPlaceholder(c.experts, '[00]+');
  const brochure = c.brochure ? `href="${esc(c.brochure)}" download` : 'href="#apply"';

  document.querySelector('#course').innerHTML = `
    <section class="cp-hero ${esc(c.accent)}">
      <div class="wrap cp-hero-grid">
        <div class="cp-hero-main">
          <a class="cp-offer" href="#apply"><span>${esc(c.offer)}</span><b>Apply now →</b></a>
          <div class="cp-chips"><span>${esc(weeks)} Weeks</span><span>Enrolment ends ${esc(formatDate(c.enrolmentEnds, '[date]'))}</span></div>
          <h1 data-fx="rise">${esc(c.title)}</h1>
          <p class="lead">${esc(c.summary)}</p>
          <div class="hero-cta">
            <a class="btn btn-ghost" ${brochure}>Download brochure</a>
            <a class="btn btn-primary" href="#apply">Apply now</a>
          </div>
        </div>
        <aside class="cp-enrol">
          <button class="program-media" type="button" data-video="${esc(c.video || '')}" data-video-title="${esc(c.title)} intro video" aria-label="Play the ${esc(c.title)} intro video">
            ${c.thumbnail ? `<img src="${esc(c.thumbnail)}" alt="" loading="lazy">` : `<span class="program-thumb"><span class="weeks">${esc(weeks)} <small>weeks</small></span></span>`}
            <span class="play" aria-hidden="true"><span class="play-fill"></span><svg viewBox="0 0 24 24"><path d="M8 5.5v13l11-6.5z"/></svg></span>
          </button>
          <div class="cp-enrol-body">
            <dl class="cp-facts">
              <div><dt>Duration</dt><dd>${esc(weeks)} weeks</dd></div>
              <div><dt>Mentors</dt><dd>${esc(experts)} experts</dd></div>
              <div><dt>Course starts on</dt><dd>${esc(formatDate(c.startDate))}</dd></div>
            </dl>
            <p class="cp-countdown">${countdownOrSoon(c, 'Enrolment ends in ')}</p>
            <a class="btn btn-primary" href="#apply">Apply now</a>
            <a class="btn btn-ghost" href="#curriculum">Get the full curriculum</a>
          </div>
        </aside>
      </div>
    </section>

    <section class="cp-from">
      <div class="wrap">
        <p class="marquee-label">Mentors from</p>
        <ul class="cp-logos">${Array.from({ length: 8 }, (_, i) => `<li>[Company ${i + 1}]</li>`).join('')}</ul>
      </div>
    </section>

    <section class="section" id="glance">
      <div class="wrap">
        <div class="section-head"><span class="eyebrow">Overview</span><h2 data-fx="flip">Program at a glance</h2></div>
        ${glanceTabs(c.glance || [])}
      </div>
    </section>

    <section class="section" id="curriculum" style="padding-top:0">
      <div class="wrap">${curriculum(c)}</div>
    </section>

    ${c.mentors?.length ? `
    <section class="section dark" id="mentors">
      <div class="wrap">
        <div class="section-head"><span class="eyebrow">Mentors</span><h2 data-fx="cascade">Learn from experts who build with AI</h2></div>
        <div class="mentor-grid">
          ${c.mentors.map((m) => `<article class="mentor-card">
            ${m.photo ? `<img class="mentor-photo" src="${esc(m.photo)}" alt="">` : `<span class="mentor-photo" aria-hidden="true">${esc(initialsOf(m.name))}</span>`}
            <h3>${esc(m.name)}</h3>
            <p class="mentor-role">${esc(m.role)} @ <b>${esc(m.company)}</b></p>
            <p>${esc(m.bio)}</p>
            <span class="mentor-years">${esc(m.years)} years of experience</span>
          </article>`).join('')}
        </div>
      </div>
    </section>` : ''}

    <section class="section" id="toolkit">
      <div class="wrap">
        <div class="section-head"><span class="eyebrow">Toolkit</span><h2 data-fx="cascade">Tools you will build with</h2></div>
        <div class="tools">${c.tools.map((t) => `<span class="chip">${esc(t)}</span>`).join('')}</div>
      </div>
    </section>

    ${c.projects?.length ? `
    <section class="section" id="projects" style="padding-top:0">
      <div class="wrap">
        <div class="section-head"><span class="eyebrow">Projects</span><h2 data-fx="flip">Real-world projects you will ship</h2></div>
        <div class="grid-3 project-grid">
          ${c.projects.map((p, i) => `<article class="project-card ${esc(c.accent)}">
            <span class="cp-num">${pad2(i + 1)}</span>
            <small>${esc(p.company)}</small>
            <h3>${esc(p.title)}</h3>
            <p>${esc(p.text)}</p>
            <a class="link-arrow" ${p.brief ? `href="${esc(p.brief)}" download` : 'href="#apply"'}>Download sample brief</a>
          </article>`).join('')}
        </div>
      </div>
    </section>` : ''}

    ${c.perks?.length ? `
    <section class="section" id="careers" style="padding-top:0">
      <div class="wrap">
        <div class="section-head"><span class="eyebrow">Careers</span><h2 data-fx="rise">Support that lasts beyond the program</h2></div>
        <div class="grid-3">
          ${c.perks.map((p, i) => `<article class="glance"><span class="cp-num">${pad2(i + 1)}</span><h3>${esc(p.title)}</h3><p>${esc(p.text)}</p></article>`).join('')}
        </div>
      </div>
    </section>` : ''}

    ${c.pricing ? `
    <section class="section" id="fees" style="padding-top:0">
      <div class="wrap">
        <div class="section-head"><span class="eyebrow">Fees</span><h2 data-fx="fill">Invest in your career</h2></div>
        <div class="price-card ${esc(c.accent)}">
          <div>
            <p class="price-note">${esc(c.pricing.note)}</p>
            <p class="price"><s>${esc(c.pricing.price)}</s> <b>${esc(c.pricing.offerPrice)}</b></p>
            <p class="price-emi">${esc(c.pricing.emi)}</p>
            <p class="cp-countdown">${countdownOrSoon(c, 'Offer ends in ')}</p>
            <a class="btn btn-primary" href="#apply">Apply now</a>
          </div>
          <ul class="price-includes">${(c.pricing.includes || []).map((x) => `<li>${esc(x)}</li>`).join('')}</ul>
        </div>
      </div>
    </section>` : ''}

    ${c.faqs?.length ? `
    <section class="section" id="faqs" style="padding-top:0">
      <div class="wrap">
        <div class="section-head"><span class="eyebrow">FAQs</span><h2 data-fx="flip">Questions, answered</h2></div>
        ${c.faqs.map((f, i) => `<details class="phase faq"${i === 0 ? ' open' : ''}><summary>${esc(f.q)}</summary><p>${esc(f.a)}</p></details>`).join('')}
      </div>
    </section>` : ''}`;

  document.querySelector('#apply-title').textContent = `Apply for ${c.title}`;
  document.querySelector('#apply').hidden = false;
  tickCountdowns();
}

// Tabs (at a glance + curriculum phases) and "View all modules"
function initCourseInteractions() {
  const root = document.querySelector('#course');
  root.addEventListener('click', (e) => {
    const tab = e.target.closest('[data-tab-group]');
    if (tab) {
      const group = tab.dataset.tabGroup;
      root.querySelectorAll(`[data-tab-group="${group}"]`).forEach((t) => {
        const on = t === tab;
        t.classList.toggle('is-active', on);
        t.setAttribute('aria-selected', String(on));
      });
      root.querySelectorAll(`[data-panel-group="${group}"]`).forEach((p) => {
        p.hidden = p.dataset.panel !== tab.dataset.tab;
      });
      return;
    }
    const more = e.target.closest('[data-show-all]');
    if (more) {
      more.closest('.cp-panel').querySelectorAll('[data-extra]').forEach((m) => { m.hidden = false; });
      more.remove();
    }
  });
  // Arrow keys move between tabs in a tab list
  root.addEventListener('keydown', (e) => {
    const tab = e.target.closest('[data-tab-group]');
    if (!tab || !['ArrowLeft', 'ArrowRight'].includes(e.key)) return;
    const tabs = [...root.querySelectorAll(`[data-tab-group="${tab.dataset.tabGroup}"]`)];
    const next = tabs[(tabs.indexOf(tab) + (e.key === 'ArrowRight' ? 1 : -1) + tabs.length) % tabs.length];
    next.focus();
    next.click();
  });
}

async function loadCourse() {
  const slug = new URLSearchParams(location.search).get('slug');
  const root = document.querySelector('#course');
  initCourseInteractions();

  try {
    const courses = await getJson('/courses');
    fillFooter(courses);
    fillCourseSelects(courses, slug);
  } catch {
    fillFooter([]);
  }

  try {
    if (!slug) throw new Error('missing slug');
    renderCourse(await getJson(`/courses/${encodeURIComponent(slug)}`));
  } catch {
    root.innerHTML = `<div class="center-page"><div><h1 data-fx="bloom">Program not found</h1>
      <p>We could not find that program. It may have moved, or the backend is not running.</p>
      <a class="btn btn-primary" href="programs.html">See all programs</a></div></div>`;
  }
}

document.addEventListener('DOMContentLoaded', loadCourse);
