// Patients: everyone on the books with their package, sessions left, balance and last visit.
import { get, summary, therapist } from './store.js';
import { esc, money, meter, patientChip, avatar, ago, when, $ } from './ui.js';
import { patientDialog } from './forms.js';
import { icon } from './icons.js';

let root = null;
let query = '';
let filter = 'all';

const FILTERS = [
  ['all', 'All current', (x) => x.status !== 'discharged'],
  ['active', 'Active', (x) => x.status === 'active'],
  ['low', 'Running low', (x) => x.status === 'low' || x.status === 'finished'],
  ['due', 'Balance due', (x) => x.balance > 0],
  ['none', 'No package', (x) => x.status === 'none'],
  ['discharged', 'Discharged', (x) => x.status === 'discharged'],
];

function matches(x, q) {
  if (!q) return true;
  const hay = `${x.p.name} ${x.p.phone} ${x.p.reason} ${therapist(x.p.therapistId)?.name || ''}`.toLowerCase();
  return q.toLowerCase().split(/\s+/).every((w) => hay.includes(w));
}

function rows(list) {
  if (!list.length) return `<div class="empty">${icon('users', 28)}<p><strong>No patients match.</strong></p><p class="muted">Try another name or phone number, or clear the filter.</p></div>`;
  return `<div class="table-wrap"><table class="table patients-table">
    <thead><tr><th scope="col">Patient</th><th scope="col">Reason for visit</th><th scope="col">Package</th><th scope="col" class="num">Left</th><th scope="col" class="num">Balance</th><th scope="col">Last visit</th><th scope="col">Next visit</th></tr></thead>
    <tbody>${list.map((x) => `<tr data-row="${x.p.id}">
      <td><a class="cell-who" href="#/patient?id=${x.p.id}">${avatar(x.p.name, 'sm')}<span><strong>${esc(x.p.name)}</strong><span class="muted small">${esc(x.p.phone)} · ${esc(therapist(x.p.therapistId)?.name || '')}</span></span></a></td>
      <td class="cell-reason">${esc(x.p.reason)}</td>
      <td class="cell-pkg">${x.pkg ? `<span class="small">${esc(x.pkg.name)}</span>${meter(x.used, x.total)}<span class="muted small">${x.used} of ${x.total} used</span>` : '<span class="muted small">None yet</span>'}</td>
      <td class="num"><span class="left-num left-${x.status}">${x.status === 'none' || x.status === 'discharged' ? '–' : x.left}</span>${patientChip(x.status)}</td>
      <td class="num">${x.balance ? `<strong class="due">${money(x.balance)}</strong>` : '<span class="muted small">Paid</span>'}</td>
      <td class="small">${x.last ? ago(x.last.at) : '<span class="muted">Not yet</span>'}</td>
      <td class="small">${x.next ? when(x.next.at) : '<span class="muted">Not booked</span>'}</td>
    </tr>`).join('')}</tbody></table></div>`;
}

function render(keepFocus) {
  const all = get().patients.map((p) => summary(p.id)).sort((a, b) => a.p.name.localeCompare(b.p.name));
  const f = FILTERS.find((x) => x[0] === filter);
  const list = all.filter(f[2]).filter((x) => matches(x, query));
  const current = all.filter((x) => x.status !== 'discharged');
  const totalLeft = current.reduce((n, x) => n + x.left, 0);
  const owed = all.reduce((n, x) => n + x.balance, 0);
  root.innerHTML = `
  <div class="page-head">
    <div><h1>Patients</h1><p class="muted">${current.length} current patients · ${totalLeft} prepaid sessions still to give · ${money(owed)} balance due</p></div>
    <div class="head-actions"><button type="button" class="btn btn-primary" id="new-patient">${icon('plus', 18)} New patient</button></div>
  </div>
  <section class="card">
    <div class="toolbar">
      <label class="search">${icon('search', 18)}<span class="sr-only">Search patients</span><input id="q" type="search" placeholder="Search name, phone or reason" value="${esc(query)}" autocomplete="off"></label>
      <div class="chips" role="group" aria-label="Filter patients">${FILTERS.map(([k, l, fn]) => `<button type="button" class="filter" data-filter="${k}" aria-pressed="${filter === k}">${l} <span class="count">${all.filter(fn).length}</span></button>`).join('')}</div>
    </div>
    ${rows(list)}
  </section>`;
  if (keepFocus) { const q = $('#q', root); q.focus(); q.setSelectionRange(q.value.length, q.value.length); }
}

function onClick(e) {
  const b = e.target.closest('button');
  if (b?.id === 'new-patient') return patientDialog(null, (id) => { location.hash = `#/patient?id=${id}`; });
  if (b?.dataset.filter) { filter = b.dataset.filter; render(); return; }
  const tr = e.target.closest('tr[data-row]');
  if (tr && !e.target.closest('a')) location.hash = `#/patient?id=${tr.dataset.row}`;
}
function onInput(e) { if (e.target.id === 'q') { query = e.target.value; render(true); } }

export default {
  mount(el) { root = el; render(); el.addEventListener('click', onClick); el.addEventListener('input', onInput); },
  update() { if (root && !document.querySelector('dialog[open]')) render(document.activeElement?.id === 'q'); },
  unmount() { root?.removeEventListener('click', onClick); root?.removeEventListener('input', onInput); root = null; },
};

