// Workshops page (workshops.html): upcoming workshops as cards, then a library of past
// workshops with recordings. A workshop is "past" when its `status` is "past" in
// workshops.json (add a `recording` URL for the "Access recording" button).
// The placeholder cards in the HTML stay if the backend can't be reached.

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

    // With no past workshops yet, the placeholder rows in the HTML stay as a layout preview.
    if (past.length) document.querySelector('#recordings').innerHTML = past.map(recordingRow).join('');
  } catch {
    // Backend unreachable: keep the placeholder cards.
  }
}

document.addEventListener('DOMContentLoaded', loadWorkshopsPage);
