// Workshop detail page: workshop.html?slug=<workshop-slug>
// Section order: hero (title, date tile, time, share row + speaker card), about,
// who should join, key takeaways, bonus callout, speaker, community,
// final CTA, then the registration form that lives in workshop.html.

function dateTile(iso) {
  const d = iso ? new Date(iso) : null;
  const ok = d && !Number.isNaN(d.getTime());
  return `<div class="wd-date-tile">
    <span>${ok ? esc(d.toLocaleDateString('en-IN', { month: 'short' })) : '[Mon]'}</span>
    <b>${ok ? d.getDate() : '[00]'}</b>
  </div>`;
}

function shareRow(title) {
  const url = encodeURIComponent(location.href);
  const text = encodeURIComponent(title);
  return `<div class="wd-share">
    <span>Spread the word</span>
    <a href="https://wa.me/?text=${text}%20${url}" target="_blank" rel="noopener" aria-label="Share on WhatsApp">WhatsApp</a>
    <a href="https://www.linkedin.com/sharing/share-offsite/?url=${url}" target="_blank" rel="noopener" aria-label="Share on LinkedIn">LinkedIn</a>
    <a href="https://twitter.com/intent/tweet?text=${text}&url=${url}" target="_blank" rel="noopener" aria-label="Share on X">X</a>
    <button type="button" data-copy-link>Copy link</button>
  </div>`;
}

function speakerCard(s, full) {
  return `<div class="wd-speaker${full ? ' is-full' : ''}">
    ${speakerAvatar(s, 'wd-speaker-photo')}
    <div>
      <b>${esc(s.name)}</b>
      <span>${esc(s.role)}</span>
      <p${full ? '' : ' class="wd-clamp"'}>${esc(s.bio)}</p>
      <div class="wd-speaker-links">
        ${full ? '' : '<button type="button" class="wd-more" data-show-bio>Show more</button>'}
        ${s.linkedin ? `<a class="link-arrow" href="${esc(s.linkedin)}" target="_blank" rel="noopener">LinkedIn</a>` : ''}
      </div>
    </div>
  </div>`;
}

function renderWorkshop(w) {
  document.title = `${w.title} | Nfskills`;
  const past = w.status === 'past';
  const cta = past && w.recording
    ? `<a class="btn btn-primary" href="${esc(w.recording)}" target="_blank" rel="noopener">▶ Watch the recording</a>`
    : `<a class="btn btn-primary" href="#register">Register now${w.price ? ` for ${esc(w.price)}` : ''}</a>`;
  const s = w.speaker || {};

  document.querySelector('#workshop').innerHTML = `
    <section class="wd-hero ${esc(w.accent)}">
      <div class="wrap wd-hero-grid">
        <div>
          <span class="wd-pill">${past ? 'Recording available' : '✦ Limited seats'}</span>
          <h1 data-fx="rise">${esc(w.title)}</h1>
          <div class="wd-when">
            ${dateTile(w.date)}
            <div><small>Time</small><b>${esc(w.time)}</b><span>${esc(w.mode)} · ${esc(w.location)}</span></div>
          </div>
          <div class="hero-cta">${cta}</div>
          ${shareRow(w.title)}
        </div>
        ${speakerCard(s, false)}
      </div>
    </section>

    <section class="section wd-section">
      <div class="wrap wd-narrow">
        <h2 data-fx="flip">About the workshop</h2>
        <p>${esc(w.about?.intro)}</p>
        ${w.about?.explore?.length ? `<p class="wd-sub">You'll explore:</p><ul class="wd-list">${w.about.explore.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}
        ${w.about?.audience ? `<p>${esc(w.about.audience)}</p>` : ''}
      </div>
    </section>

    ${w.whoShouldJoin?.length ? `
    <section class="section wd-section" style="padding-top:0">
      <div class="wrap wd-narrow">
        <h2 data-fx="cascade">Who should join</h2>
        <ul class="wd-list wd-check">${w.whoShouldJoin.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>
      </div>
    </section>` : ''}

    ${w.takeaways?.length ? `
    <section class="section wd-section" style="padding-top:0">
      <div class="wrap">
        <h2 data-fx="shine">Key takeaways</h2>
        <div class="grid-3 wd-takeaways">
          ${w.takeaways.map((t, i) => `<article class="glance"><span class="cp-num">${String(i + 1).padStart(2, '0')}</span><p>${esc(t)}</p></article>`).join('')}
        </div>
      </div>
    </section>` : ''}

    ${w.bonus ? `
    <section class="section wd-section" style="padding-top:0">
      <div class="wrap">
        <div class="wd-bonus ${esc(w.accent)}">
          <span class="wd-bonus-icon" aria-hidden="true">🎁</span>
          <div><h3>${esc(w.bonus.title)}</h3><p>${esc(w.bonus.text)}</p></div>
        </div>
      </div>
    </section>` : ''}

    <section class="section wd-section" style="padding-top:0">
      <div class="wrap wd-narrow">
        <h2 data-fx="flip">Speaker for the session</h2>
        ${speakerCard(s, true)}
      </div>
    </section>

    <section class="section">
      <div class="wrap wd-community">
        <div>
          <h2 data-fx="rise">Join our community and keep the learning going</h2>
          <a class="btn btn-ghost" href="index.html#contact">Join our community</a>
        </div>
        <ul class="wd-list wd-check">
          <li>[Community benefit 1, e.g. exclusive events]</li>
          <li>[Community benefit 2, e.g. career support]</li>
          <li>[Community benefit 3, e.g. side-project collaborations]</li>
          <li>[Community benefit 4, e.g. offline meetups]</li>
        </ul>
      </div>
    </section>

    ${past ? '' : `
    <section class="section" style="padding-top:0">
      <div class="wrap">
        <div class="wd-final ${esc(w.accent)}">
          <span class="eyebrow">${esc(w.type)} on</span>
          <h2>${esc(w.title)}</h2>
          <p>${esc(w.time)}, ${esc(workshopDate(w.date))}</p>
          <a class="btn btn-primary" href="#register">Register now${w.price ? ` for ${esc(w.price)}` : ''}</a>
        </div>
      </div>
    </section>`}`;

  document.querySelector('#register-title').textContent = `Register for ${w.title}`;
  document.querySelector('#register').hidden = past;
}


function initWorkshopInteractions() {
  document.querySelector('#workshop').addEventListener('click', async (e) => {
    const more = e.target.closest('[data-show-bio]');
    if (more) {
      more.closest('.wd-speaker').querySelector('.wd-clamp')?.classList.remove('wd-clamp');
      more.remove();
      return;
    }
    const copy = e.target.closest('[data-copy-link]');
    if (copy) {
      try {
        await navigator.clipboard.writeText(location.href);
        copy.textContent = 'Copied!';
      } catch {
        copy.textContent = 'Copy failed';
      }
      setTimeout(() => { copy.textContent = 'Copy link'; }, 1800);
    }
  });
}

async function loadWorkshop() {
  const slug = new URLSearchParams(location.search).get('slug');
  const root = document.querySelector('#workshop');
  initWorkshopInteractions();

  try {
    fillFooter(await getJson('/courses'));
  } catch {
    fillFooter([]);
  }

  try {
    const workshops = await getJson('/workshops');
    document.querySelectorAll('select[data-workshop-select]').forEach((select) => {
      select.innerHTML = '<option value="">Select a workshop</option>' + workshops.map(
        (w) => `<option value="${esc(w.slug)}"${w.slug === slug ? ' selected' : ''}>${esc(w.title)}</option>`
      ).join('');
    });
  } catch {
    // The form still renders; the select stays empty.
  }

  try {
    if (!slug) throw new Error('missing slug');
    renderWorkshop(await getJson(`/workshops/${encodeURIComponent(slug)}`));
  } catch {
    root.innerHTML = `<div class="center-page"><div><h1 data-fx="bloom">Workshop not found</h1>
      <p>We could not find that workshop. It may have moved, or the backend is not running.</p>
      <a class="btn btn-primary" href="workshops.html">See all workshops</a></div></div>`;
  }
}

document.addEventListener('DOMContentLoaded', loadWorkshop);
