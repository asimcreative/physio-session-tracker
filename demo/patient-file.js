// Patient file: package and payments, every session with pain scores and notes, the home plan and visits.
import { get, patient, therapist, summary, packagesOf, usedOf, paidOf, balanceOf, visitsOf, sessionNo, planOf, exercise, upcoming, doneOn, setDischarged, cancelAppointment } from './store.js';
import { esc, money, meter, patientChip, avatar, dateShort, dateWeek, when, clock, painChip, plural, printHtml, toast, $ } from './ui.js';
import { sessionDialog, bookDialog, packageDialog, paymentDialog, patientDialog } from './forms.js';
import { icon } from './icons.js';

let root = null;
let pid = null;

// Pain before and after each session, as a small line chart.
function painChart(visits) {
  if (visits.length < 2) return `<p class="muted small">The chart appears after two sessions.</p>`;
  const v = visits.slice(-12);
  const W = 560, H = 190, L = 34, R = 30, T = 14, B = 30;
  const x = (i) => L + (i * (W - L - R)) / Math.max(1, v.length - 1);
  const y = (s) => T + ((10 - s) * (H - T - B)) / 10;
  const line = (k) => v.map((s, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)} ${y(s[k]).toFixed(1)}`).join(' ');
  const grid = [0, 5, 10].map((g) => `<line x1="${L}" x2="${W - R}" y1="${y(g)}" y2="${y(g)}" class="grid"/><text x="${L - 10}" y="${y(g) + 4}" text-anchor="end">${g}</text>`).join('');
  const dots = (k, cls) => v.map((s, i) => `<circle cx="${x(i).toFixed(1)}" cy="${y(s[k]).toFixed(1)}" r="4" class="${cls}"><title>${dateShort(s.at)}: pain ${k === 'painBefore' ? 'before' : 'after'} ${s[k]}</title></circle>`).join('');
  const labels = v.map((s, i) => `<text x="${x(i).toFixed(1)}" y="${H - 8}" text-anchor="middle">${dateShort(s.at)}</text>`).filter((_, i) => v.length <= 7 || i % 2 === 0 || i === v.length - 1).join('');
  return `<figure class="chart"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Pain score before and after each of the last ${v.length} sessions">${grid}<path d="${line('painBefore')}" class="l-before"/><path d="${line('painAfter')}" class="l-after"/>${dots('painBefore', 'd-before')}${dots('painAfter', 'd-after')}${labels}</svg>
  <figcaption class="legend"><span><i class="key key-before"></i>Before session</span><span><i class="key key-after"></i>After session</span><span class="muted">0 is no pain, 10 is the worst, as the patient reports it</span></figcaption></figure>`;
}

function packageCard(sm, pkgs) {
  const s = get();
  if (!pkgs.length) return `<section class="card"><div class="card-head"><h2>Package</h2></div><div class="empty small-empty"><p><strong>No package yet.</strong></p><p class="muted">Add one now, or when you save the first session.</p><button type="button" class="btn btn-primary" data-act="package">${icon('plus', 18)} Add package</button></div></section>`;
  const pkg = sm.pkg;
  const used = usedOf(pkg);
  const left = pkg.sessions - used;
  const paid = paidOf(pkg);
  const due = balanceOf(pkg);
  const older = pkgs.filter((k) => k.id !== pkg.id).reverse();
  return `<section class="card pkg-card" aria-labelledby="pkg-h">
    <div class="card-head"><h2 id="pkg-h">${esc(pkg.name)}</h2>${patientChip(sm.status)}</div>
    <div class="pkg-big"><span class="pkg-left" id="sessions-left">${left}</span><span class="pkg-of">${left === 1 ? 'session' : 'sessions'} left<br><span class="muted">${used} of ${pkg.sessions} used</span></span></div>
    ${meter(used, pkg.sessions)}
    <dl class="facts"><div><dt>Started</dt><dd>${dateShort(pkg.startedAt)}</dd></div><div><dt>Price</dt><dd>${money(pkg.price)}</dd></div><div><dt>Paid</dt><dd>${money(paid)}</dd></div><div><dt>Balance</dt><dd class="${due ? 'due' : ''}">${due ? money(due) : 'None'}</dd></div></dl>
    <div class="btn-row">${due ? `<button type="button" class="btn btn-primary" data-act="pay" data-pkg="${pkg.id}">${icon('cash', 18)} Record payment</button>` : ''}${left <= s.settings.lowAt ? `<button type="button" class="btn" data-act="package">${icon('plus', 18)} Add next package</button>` : ''}</div>
    ${pkg.payments.length ? `<h3 class="sub-h">Payments</h3><ul class="pay-list">${pkg.payments.slice().reverse().map((y) => `<li><span>${dateShort(y.at)}</span><span class="muted">${y.method === 'bank' ? 'Bank transfer' : 'Cash'}</span><strong>${money(y.amount)}</strong></li>`).join('')}</ul>` : '<p class="muted small">No payment received yet.</p>'}
    ${older.length ? `<h3 class="sub-h">Earlier packages</h3><ul class="pay-list">${older.map((k) => `<li><span>${esc(k.name)}</span><span class="muted">${usedOf(k)} of ${k.sessions} used</span><strong class="${balanceOf(k) ? 'due' : ''}">${balanceOf(k) ? money(balanceOf(k)) + ' due' : 'Paid'}</strong>${balanceOf(k) ? `<button type="button" class="btn btn-small" data-act="pay" data-pkg="${k.id}">Pay</button>` : ''}</li>`).join('')}</ul>` : ''}
  </section>`;
}

function planCard() {
  const plan = planOf(pid);
  const week = Array.from({ length: 7 }, (_, i) => doneOn(pid, Date.now() - i * 86400000));
  const did = week.reduce((n, d) => n + d.did, 0);
  const planned = week.reduce((n, d) => n + d.planned, 0);
  return `<section class="card" aria-labelledby="plan-h">
    <div class="card-head"><h2 id="plan-h">Home exercise plan</h2><a class="link" href="#/plan?id=${pid}">Edit plan ${icon('chevron', 16)}</a></div>
    ${plan.items.length ? `<p class="adherence"><strong>${did} of ${planned}</strong> rounds done in the last 7 days, as ticked on the patient's phone.</p>
    <ul class="plan-mini">${plan.items.map((it) => `<li><strong>${esc(exercise(it.exId)?.name || 'Exercise')}</strong><span class="muted small">${it.sets} × ${it.reps}${it.hold ? `, hold ${it.hold} s` : ''}, ${it.perDay} a day</span></li>`).join('')}</ul>
    <a class="btn btn-quiet" href="#/home?patient=${pid}">${icon('phone', 18)} See the patient's phone view</a>`
    : `<div class="empty small-empty"><p class="muted">No exercises yet.</p><a class="btn" href="#/plan?id=${pid}">${icon('plus', 18)} Build the plan</a></div>`}
  </section>`;
}

function timeline(visits) {
  if (!visits.length) return `<div class="empty small-empty">${icon('note', 26)}<p><strong>No sessions yet.</strong></p><p class="muted">Record the first session when the patient arrives.</p></div>`;
  return `<ol class="timeline">${visits.slice().reverse().map((v) => {
    const k = get().packages.find((x) => x.id === v.packageId);
    return `<li class="tl-item"><div class="tl-date"><strong>${dateShort(v.at)}</strong><span>${clock(v.at)}</span></div>
    <div class="tl-body"><div class="tl-top"><strong>Session ${sessionNo(v)}${k ? ` of ${k.sessions}` : ''}</strong><span class="muted small">${esc(therapist(v.therapistId)?.name || '')}</span><span class="pain-pair" aria-label="Pain ${v.painBefore} before, ${v.painAfter} after">${painChip(v.painBefore)}${icon('chevron', 14)}${painChip(v.painAfter)}</span></div>
    ${v.treatments.length ? `<div class="tags">${v.treatments.map((t) => `<span class="tag">${esc(t)}</span>`).join('')}</div>` : ''}
    ${v.note ? `<p class="tl-note">${esc(v.note)}</p>` : ''}</div></li>`;
  }).join('')}</ol>`;
}

function render() {
  const p = patient(pid);
  if (!p) { root.innerHTML = `<div class="empty">${icon('users', 28)}<p><strong>This patient is not in the list.</strong></p><a class="btn" href="#/patients">Back to patients</a></div>`; return; }
  const s = get();
  const sm = summary(pid);
  const pkgs = packagesOf(pid);
  const visits = visitsOf(pid);
  const next = upcoming(pid);
  const checks = s.checkins.filter((c) => c.patientId === pid).sort((a, b) => b.at - a.at).slice(0, 5);
  const t = therapist(p.therapistId);
  root.innerHTML = `
  <a class="back" href="#/patients">${icon('back', 18)} All patients</a>
  <section class="card head-card">
    <div class="who-big">${avatar(p.name, 'lg')}<div><div class="name-row"><h1>${esc(p.name)}</h1>${patientChip(sm.status)}</div>
      <p class="muted">${esc(p.phone)} · ${p.age ? `${esc(p.age)} years · ` : ''}${p.sex === 'F' ? 'Female' : 'Male'} · ${esc(t?.name || 'No physio')}${p.homeVisit ? ' · Home visits' : ''} · Patient since ${dateShort(p.since)}</p>
      <p class="reason"><span class="muted">Reason for visit:</span> ${esc(p.reason)}</p></div></div>
    <div class="btn-row">${p.discharged ? `<button type="button" class="btn btn-primary" data-act="reopen">Reopen file</button>` : `<button type="button" class="btn btn-primary" data-act="session" id="record-session">${icon('note', 18)} Record session</button><button type="button" class="btn" data-act="book">${icon('today', 18)} Book visit</button><button type="button" class="btn" data-act="package">${icon('plus', 18)} Add package</button>`}
      <button type="button" class="btn btn-quiet" data-act="edit">${icon('edit', 18)} Edit</button><button type="button" class="btn btn-quiet" data-act="print">${icon('print', 18)} Print record</button>${p.discharged ? '' : `<button type="button" class="btn btn-quiet" data-act="discharge">Discharge</button>`}</div>
  </section>
  <div class="file-grid">
    <div class="col-main">
      <section class="card" aria-labelledby="pain-h"><div class="card-head"><h2 id="pain-h">Pain score by session</h2><span class="muted small">${plural(visits.length, 'session')} on record</span></div>${painChart(visits)}</section>
      <section class="card" aria-labelledby="tl-h"><div class="card-head"><h2 id="tl-h">Sessions and progress notes</h2></div>${timeline(visits)}</section>
    </div>
    <div class="col-side">
      ${packageCard(sm, pkgs)}
      <section class="card" aria-labelledby="next-h"><div class="card-head"><h2 id="next-h">Booked visits</h2></div>
        ${next.length ? `<ul class="pay-list">${next.map((a) => `<li><span>${when(a.at)}</span><span class="muted">${esc(therapist(a.therapistId)?.name || '')}</span><button type="button" class="btn btn-small btn-quiet" data-cancel="${a.id}" aria-label="Cancel the visit on ${dateWeek(a.at)}">Cancel</button></li>`).join('')}</ul>` : '<p class="muted small">No visit booked.</p>'}
      </section>
      ${planCard()}
      <section class="card" aria-labelledby="check-h"><div class="card-head"><h2 id="check-h">Pain check-ins from home</h2></div>
        ${checks.length ? `<ul class="pay-list">${checks.map((c) => `<li><span>${when(c.at)}</span><span class="muted small">pain as reported</span>${painChip(c.score)}</li>`).join('')}</ul>` : '<p class="muted small">None yet. Patients send these from their phone view.</p>'}
      </section>
    </div>
  </div>`;
}

function printRecord() {
  const s = get();
  const p = patient(pid);
  const sm = summary(pid);
  const visits = visitsOf(pid);
  printHtml(`<div class="sheet"><header class="sheet-head"><div><h1>${esc(s.settings.clinic)}</h1><p>Session record · printed ${dateShort(Date.now())}</p></div><p>${esc(s.settings.phone)}</p></header>
  <h2>${esc(p.name)}</h2><p>${esc(p.phone)} · ${esc(p.reason)} · ${esc(therapist(p.therapistId)?.name || '')}</p>
  ${sm.pkg ? `<p><strong>${esc(sm.pkg.name)}:</strong> ${usedOf(sm.pkg)} of ${sm.pkg.sessions} used, ${sm.left} left. Balance due: ${money(sm.balance)}.</p>` : ''}
  <table class="sheet-table"><thead><tr><th>Date</th><th>Session</th><th>Physio</th><th>Pain before</th><th>Pain after</th><th>Treatment</th><th>Note</th></tr></thead>
  <tbody>${visits.map((v) => `<tr><td>${dateShort(v.at)}</td><td>${sessionNo(v)}</td><td>${esc(therapist(v.therapistId)?.name || '')}</td><td>${v.painBefore}</td><td>${v.painAfter}</td><td>${esc(v.treatments.join(', '))}</td><td>${esc(v.note)}</td></tr>`).join('')}</tbody></table>
  <p class="sheet-foot">A record of sessions given. Pain scores are as the patient reported them.</p></div>`);
}

function onClick(e) {
  const b = e.target.closest('button');
  if (!b) return;
  const p = patient(pid);
  const act = b.dataset.act;
  if (act === 'session') sessionDialog({ patientId: pid });
  if (act === 'book') bookDialog({ patientId: pid });
  if (act === 'package') packageDialog(pid);
  if (act === 'pay') { const k = get().packages.find((x) => x.id === b.dataset.pkg); if (k) paymentDialog(k); }
  if (act === 'edit') patientDialog(p);
  if (act === 'print') printRecord();
  if (act === 'discharge') { if (confirm(`Discharge ${p.name}? Future booked visits are cancelled. You can reopen the file later.`)) { setDischarged(pid, true); toast(`${p.name} discharged`); } }
  if (act === 'reopen') { setDischarged(pid, false); toast('File reopened'); }
  if (b.dataset.cancel) { cancelAppointment(b.dataset.cancel); toast('Visit cancelled'); }
}

export default {
  mount(el, params) { root = el; pid = params.get('id') || 'p1'; render(); el.addEventListener('click', onClick); },
  update() { if (root && !document.querySelector('dialog[open]')) render(); },
  unmount() { root?.removeEventListener('click', onClick); root = null; },
};
