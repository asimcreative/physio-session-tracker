// Patient phone: what the patient sees at home. Sessions left, the next visit, today's exercises and a pain check-in.
import { get, patient, therapist, summary, planOf, exercise, doneOn, markDone, painCheck, visitsOf } from './store.js';
import { dayKey } from './data.js';
import { esc, when, dateShort, firstName, toast, painChip } from './ui.js';
import { icon } from './icons.js';

let root = null;
let pid = 'p1';
let open = null;

function ring(did, planned) {
  const r = 26, c = 2 * Math.PI * r;
  const pct = planned ? did / planned : 0;
  return `<svg class="ring" viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="${r}" class="ring-bg"/>${pct > 0 ? `<circle cx="32" cy="32" r="${r}" class="ring-fg" stroke-dasharray="${(c * pct).toFixed(1)} ${c.toFixed(1)}" transform="rotate(-90 32 32)"/>` : ''}</svg>`;
}

function nextWith(a, p) {
  const t = therapist(a.therapistId);
  const where = p.homeVisit ? 'at home' : t?.room || '';
  return esc([t?.name, where].filter(Boolean).join(', '));
}

function render() {
  const s = get();
  const p = patient(pid);
  if (!p) { root.innerHTML = `<div class="empty">${icon('users', 28)}<p><strong>Patient not found.</strong></p></div>`; return; }
  const sm = summary(pid);
  const plan = planOf(pid);
  const today = doneOn(pid, Date.now());
  const t = therapist(p.therapistId);
  const last = visitsOf(pid).slice(-3).reverse();
  const check = s.checkins.find((c) => c.patientId === pid && dayKey(c.at) === dayKey(Date.now()));
  const people = s.patients.filter((x) => !x.discharged).sort((a, b) => a.name.localeCompare(b.name));
  let pkgText;
  if (sm.status === 'none') pkgText = `<p class="hero-big">No package yet</p><p>The clinic adds it at your first visit.</p>`;
  else if (sm.status === 'finished') pkgText = `<p class="hero-big">0 sessions left</p><p>All ${sm.total} sessions on your ${esc(sm.pkg.name)} are used. Ask at the desk about the next package.</p>`;
  else pkgText = `<p class="hero-big"><span id="phone-left">${sm.left}</span> ${sm.left === 1 ? 'session' : 'sessions'} left</p><p>${sm.used} of ${sm.total} used on your ${esc(sm.pkg.name)}</p><div class="hero-meter"><span style="width:${((sm.used / sm.total) * 100).toFixed(1)}%"></span></div>`;
  root.innerHTML = `
  <label class="viewing"><span>Viewing as</span><select id="as-patient">${people.map((x) => `<option value="${x.id}"${x.id === pid ? ' selected' : ''}>${esc(x.name)}</option>`).join('')}</select></label>
  <section class="hero">
    <p class="hero-hi">Hello, ${esc(firstName(p.name))}</p>
    <p class="hero-clinic">${esc(s.settings.clinic)}</p>
    ${pkgText}
  </section>
  <section class="pcard next-card">${icon('today', 22)}<div><span class="muted small">Next visit</span>${sm.next ? `<strong>${when(sm.next.at)}</strong><span class="small muted">${nextWith(sm.next, p)}</span>` : `<strong>Not booked yet</strong><span class="small muted">Call ${esc(s.settings.phone)} to book</span>`}</div></section>
  ${plan.message ? `<section class="pcard msg-card">${icon('note', 22)}<div><span class="muted small">From ${esc(t?.name || 'your physio')}</span><p>${esc(plan.message)}</p></div></section>` : ''}
  <section class="pcard" aria-labelledby="ex-h">
    <div class="today-head">${ring(today.did, today.planned)}<div><h2 id="ex-h">Today's exercises</h2><p class="muted small" id="phone-progress">${plan.items.length ? `${today.did} of ${today.planned} rounds done` : 'Your physio has not added exercises yet.'}</p></div></div>
    <ul class="pex-list">${plan.items.map((it) => {
      const ex = exercise(it.exId) || { name: 'Exercise', how: '' };
      const n = Math.min(it.perDay, today.day[it.id] || 0);
      const full = n >= it.perDay;
      return `<li class="pex${full ? ' pex-done' : ''}" data-item="${it.id}">
        <button type="button" class="pex-head" data-open="${it.id}" aria-expanded="${open === it.id}"><span class="pex-name">${esc(ex.name)}</span><span class="pex-amt">${it.sets} × ${it.reps}${it.hold ? `, hold ${it.hold} s` : ''}</span></button>
        ${open === it.id ? `<p class="pex-how">${esc(ex.how)}</p>` : ''}${it.note ? `<p class="pex-note">${esc(it.note)}</p>` : ''}
        <div class="pex-foot"><span class="pex-count">${Array.from({ length: it.perDay }, (_, i) => `<i class="${i < n ? 'on' : ''}"></i>`).join('')}<span>${n} of ${it.perDay} today</span></span>
        ${full ? `<span class="pex-ok">${icon('check', 18)} Done for today</span><button type="button" class="link-btn" data-undo="${it.id}">Undo</button>` : `<button type="button" class="btn btn-primary btn-big" data-done="${it.id}">${icon('check', 20)} Mark done</button>`}</div>
      </li>`;
    }).join('')}</ul>
  </section>
  <section class="pcard" aria-labelledby="pain-q">
    <h2 id="pain-q">How is your pain today?</h2>
    <p class="muted small">0 is no pain, 10 is the worst. Your physio sees this before your next visit.</p>
    <div class="pain-pick" role="group" aria-label="Pain from 0 to 10">${Array.from({ length: 11 }, (_, i) => `<button type="button" data-pain="${i}" aria-pressed="${check?.score === i}">${i}</button>`).join('')}</div>
    ${check ? `<p class="saved">${icon('check', 16)} Saved: ${check.score} out of 10 today</p>` : ''}
  </section>
  ${last.length ? `<section class="pcard" aria-labelledby="vis-h"><h2 id="vis-h">Your recent visits</h2><ul class="pvisits">${last.map((v) => `<li><span>${dateShort(v.at)}</span><span class="muted small">${esc(therapist(v.therapistId)?.name || '')}</span><span class="pain-pair">${painChip(v.painBefore)}${icon('chevron', 12)}${painChip(v.painAfter)}</span></li>`).join('')}</ul><p class="muted small">Pain before and after each session.</p></section>` : ''}
  <p class="fine">This page is a record from your clinic. It is not medical advice. If something feels wrong, call ${esc(s.settings.phone)}.</p>`;
}

function onClick(e) {
  const b = e.target.closest('button');
  if (!b) return;
  if (b.dataset.open) { open = open === b.dataset.open ? null : b.dataset.open; render(); return; }
  if (b.dataset.done) {
    markDone(pid, b.dataset.done, 1);
    const it = planOf(pid).items.find((x) => x.id === b.dataset.done);
    const n = (doneOn(pid, Date.now()).day[b.dataset.done] || 0);
    if (it && n >= it.perDay) toast(`${exercise(it.exId)?.name}: done for today`);
    return;
  }
  if (b.dataset.undo) { markDone(pid, b.dataset.undo, -1); return; }
  if (b.dataset.pain) { painCheck(pid, Number(b.dataset.pain)); toast('Thank you. Your physio will see it.'); }
}
function onChange(e) { if (e.target.id === 'as-patient') location.hash = `#/home?patient=${e.target.value}`; }

export default {
  mount(el, params) { root = el; pid = params.get('patient') || 'p1'; open = null; render(); el.addEventListener('click', onClick); el.addEventListener('change', onChange); },
  update() { if (root) render(); },
  unmount() { root?.removeEventListener('click', onClick); root?.removeEventListener('change', onChange); root = null; },
};
