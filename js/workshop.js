// Workshop detail page: workshop.html?slug=<workshop-slug>
// Layout: hero (title, date tile, time + speaker card), then two columns: the content
// (about, who should join, takeaways, bonus, speaker) and a sticky event card (date, time,
// format, countdown, register, add to calendar, share). Then community, final CTA, the
// registration form that lives in workshop.html, and other upcoming workshops.
// js/detail.js adds the progress line, the sticky section links and the bottom Register bar.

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

const GIFT_ICON = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 11h16v9a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1zM3 7h18v4H3zM12 7v14M12 7c-1.5-3.5-6-3.5-6-1s3.5 1 6 1zm0 0c1.5-3.5 6-3.5 6-1s-3.5 1-6 1z"/></svg>`;

// Sticky event card beside the content
function ticket(w, past) {
  const t = workshopTimes(w);
  const cta = past && w.recording
    ? `<a class="btn btn-primary" href="${esc(w.recording)}" target="_blank" rel="noopener">▶ Watch the recording</a>`
    : `<a class="btn btn-primary" href="#register">Register now${w.price ? ` for ${esc(w.price)}` : ''}</a>`;
  return `<aside class="wd-ticket ${esc(w.accent)}">
    <div class="wd-ticket-head">
      <span class="wd-ticket-type">${esc(w.type)}</span>
      <b class="wd-ticket-price">${esc(w.price || '')}</b>
    </div>
    <dl class="wd-ticket-facts">
      <div><dt>Date</dt><dd>${esc(workshopDate(w.date))}</dd></div>
      <div><dt>Time</dt><dd>${esc(w.time)}</dd></div>
      <div><dt>Format</dt><dd>${esc(w.mode)}</dd></div>
      <div><dt>Where</dt><dd>${esc(w.location)}</dd></div>
    </dl>
    ${!past && t ? `<p class="wd-starts" data-starts="${esc(t.start.toISOString())}">&nbsp;</p>` : ''}
    ${past ? '<p class="wd-starts"><b>This session has ended</b></p>' : ''}
    ${cta}
    ${past ? '' : calendarLinks(w)}
    ${shareRow(w.title)}
  </aside>`;
}

function renderWorkshop(w, all) {
  document.title = `${w.title} | Nfskills`;
  const past = w.status === 'past';
  const cta = past && w.recording
    ? `<a class="btn btn-primary" href="${esc(w.recording)}" target="_blank" rel="noopener">▶ Watch the recording</a>`
    : `<a class="btn btn-primary" href="#register">Register now${w.price ? ` for ${esc(w.price)}` : ''}</a>`;
  const s = w.speaker || {};
  const others = (all || []).filter((o) => o.slug !== w.slug && o.status !== 'past').slice(0, 2);

  document.querySelector('#workshop').innerHTML = `
    <section class="wd-hero ${esc(w.accent)}" data-hero>
      <div class="wrap wd-hero-grid">
        <div>
          <a class="dt-back" href="workshops.html">← All workshops</a>
          <div class="wd-pills">
            <span class="wd-pill">${past ? 'Recording available' : '✦ Limited seats'}</span>
            ${w.category ? `<span class="wd-pill is-quiet">${esc(w.category)}</span>` : ''}
          </div>
          <h1 data-fx="rise">${esc(w.title)}</h1>
          ${w.summary ? `<p class="lead wd-lead">${esc(w.summary)}</p>` : ''}
          <div class="wd-when">
            ${dateTile(w.date)}
            <div><small>Time</small><b>${esc(w.time)}</b><span>${esc(w.mode)} · ${esc(w.location)}</span></div>
          </div>
          <div class="hero-cta">${cta}<a class="btn btn-ghost" href="#about">What you'll learn</a></div>
        </div>
        ${speakerCard(s, false)}
      </div>
    </section>

    <section class="section wd-body">
      <div class="wrap wd-layout">
        <div class="wd-main">
          <article class="wd-block" id="about" data-nav="About">
            <span class="eyebrow">About</span>
            <h2 data-fx="flip">About the workshop</h2>
            <p class="wd-intro">${esc(w.about?.intro)}</p>
            ${w.about?.explore?.length ? `
              <p class="wd-sub">You'll explore</p>
              <ol class="wd-topics">${w.about.explore.map((x, i) => `<li><span>${String(i + 1).padStart(2, '0')}</span>${esc(x)}</li>`).join('')}</ol>` : ''}
            ${w.about?.audience ? `<p class="wd-audience">${esc(w.about.audience)}</p>` : ''}
          </article>

          ${w.whoShouldJoin?.length ? `
          <article class="wd-block" id="who" data-nav="Who it's for">
            <span class="eyebrow">Audience</span>
            <h2 data-fx="cascade">Who should join</h2>
            <ul class="wd-who">${w.whoShouldJoin.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>
          </article>` : ''}

          ${w.takeaways?.length ? `
          <article class="wd-block" id="takeaways" data-nav="Takeaways">
            <span class="eyebrow">Outcomes</span>
            <h2 data-fx="shine">Key takeaways</h2>
            <div class="wd-takeaways">
              ${w.takeaways.map((t, i) => `<div class="wd-take"><span class="cp-num">${String(i + 1).padStart(2, '0')}</span><p>${esc(t)}</p></div>`).join('')}
            </div>
          </article>` : ''}

          ${w.bonus ? `
          <div class="wd-bonus ${esc(w.accent)}">
            <span class="wd-bonus-icon">${GIFT_ICON}</span>
            <div><h3>${esc(w.bonus.title)}</h3><p>${esc(w.bonus.text)}</p></div>
          </div>` : ''}

          <article class="wd-block" id="speaker" data-nav="Speaker">
            <span class="eyebrow">Speaker</span>
            <h2 data-fx="flip">Speaker for the session</h2>
            ${speakerCard(s, true)}
          </article>
        </div>
        ${ticket(w, past)}
      </div>
    </section>

    <section class="section" id="community">
      <div class="wrap wd-community">
        <div>
          <span class="eyebrow">Community</span>
          <h2 data-fx="rise">Join our community and keep the learning going</h2>
          <a class="btn btn-ghost" href="index.html#contact">Join our community</a>
        </div>
        <ul class="wd-perks">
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

  document.querySelector('#more-workshops')?.remove();
  if (others.length) {
    document.querySelector('#register').insertAdjacentHTML('afterend', `
      <section class="section" id="more-workshops">
        <div class="wrap">
          <div class="section-head"><span class="eyebrow">Keep learning</span><h2 data-fx="flip">More upcoming workshops</h2></div>
          <div class="ws-grid">${others.map(workshopCard).join('')}</div>
          <p class="wd-all"><a class="link-arrow" href="workshops.html">See all workshops</a></p>
        </div>
      </section>`);
  }

  const t = workshopTimes(w);
  initDetailChrome({
    root: document.querySelector('#workshop'),
    title: w.title,
    meta: `${esc(workshopDate(w.date))} · ${esc(w.time)}`,
    ctaHref: past ? (w.recording || '') : '#register',
    ctaLabel: past ? 'Watch the recording' : `Register${w.price ? ` · ${w.price}` : ''}`,
    formSelector: '#register',
  });
  if (t) tickStarts();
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

  let workshops = [];
  try {
    workshops = await getJson('/workshops');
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
    renderWorkshop(await getJson(`/workshops/${encodeURIComponent(slug)}`), workshops);
  } catch {
    root.innerHTML = `<div class="center-page"><div><h1 data-fx="bloom">Workshop not found</h1>
      <p>We could not find that workshop. It may have moved, or the backend is not running.</p>
      <a class="btn btn-primary" href="workshops.html">See all workshops</a></div></div>`;
  }
}

document.addEventListener('DOMContentLoaded', loadWorkshop);
