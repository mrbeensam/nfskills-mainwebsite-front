// Programs page (programs.html): every track as a card, a side-by-side comparison
// and an advisor form. The placeholder cards and rows in the HTML are shown until
// the API answers, and stay if the backend can't be reached.

function compareRow(c) {
  const href = `course.html?slug=${encodeURIComponent(c.slug)}`;
  const open = c.enrolmentEnds && new Date(c.enrolmentEnds) > Date.now();
  return `<tr class="${esc(c.accent)}">
    <th scope="row"><a href="${href}">${esc(c.title)}</a></th>
    <td>${esc(c.tagline)}</td>
    <td>${esc(orPlaceholder(c.weeks, '[00]'))} weeks</td>
    <td>${esc(formatDate(c.startDate))}</td>
    <td>${open ? `<span data-countdown="${esc(c.enrolmentEnds)}" data-prefix="Closes in ">&nbsp;</span>` : 'Opening soon'}</td>
    <td><a class="link-arrow" href="${href}">Details</a></td>
  </tr>`;
}

async function loadProgramsPage() {
  try {
    const courses = await getJson('/courses');
    if (courses.length) {
      document.querySelector('#program-grid').innerHTML = courses.map(programCard).join('');
      document.querySelector('#compare-body').innerHTML = courses.map(compareRow).join('');
      fillCourseSelects(courses);
      tickCountdowns();
    }
    fillFooter(courses);
  } catch {
    fillFooter([]);
  }
}

document.addEventListener('DOMContentLoaded', loadProgramsPage);
