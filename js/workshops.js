// Workshops page (workshops.html): upcoming workshops as cards, then a library of past
// workshops with recordings. A workshop is "past" when its `status` is "past" in
// workshops.json (add a `recording` URL for the "Access recording" button).
// The placeholder cards in the HTML stay if the backend can't be reached.

// Category filter chips above the cards (only shown when there are two or more categories)
function initWorkshopFilters(upcoming) {
  const box = document.querySelector("#ws-filters");
  const cats = [...new Set(upcoming.map((w) => w.category).filter(Boolean))];
  if (!box || cats.length < 2) return;
  box.innerHTML = ["All", ...cats].map((c, i) =>
    `<button type="button" class="ws-filter${i === 0 ? " is-active" : ""}" aria-pressed="${i === 0}" data-cat="${i === 0 ? "" : esc(c)}">${esc(c)}</button>`).join("");
  box.hidden = false;
  box.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-cat]");
    if (!btn) return;
    box.querySelectorAll("[data-cat]").forEach((b) => {
      const on = b === btn;
      b.classList.toggle("is-active", on);
      b.setAttribute("aria-pressed", String(on));
    });
    const cat = btn.dataset.cat;
    document.querySelectorAll("#workshop-grid .ws-card").forEach((card) => {
      card.hidden = !!cat && card.dataset.category !== cat;
    });
  });
}

async function loadWorkshopsPage() {
  try {
    fillFooter(await getJson('/courses'));
  } catch {
    fillFooter([]);
  }
  try {
    const workshops = await getJson('/workshops');
    const upcoming = workshops.filter((w) => w.status !== 'past');
    const past = workshops.filter((w) => w.status === 'past');

    document.querySelector('#workshop-grid').innerHTML = upcoming.length
      ? upcoming.map(workshopCard).join('')
      : '<p class="ws-empty">New workshops are announced every month. Check back soon.</p>';

    initWorkshopFilters(upcoming);

    // With no past workshops yet, the placeholder rows in the HTML stay as a layout preview.
    if (past.length) document.querySelector('#recordings').innerHTML = past.map(recordingRow).join('');
  } catch {
    // Backend unreachable: keep the placeholder cards.
  }
}

document.addEventListener('DOMContentLoaded', loadWorkshopsPage);
