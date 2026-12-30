// Today: the front desk and physio list for the day. Check patients in, call them in, record the session.
import { get, patient, therapist, summary, setStatus, usedOf, sessionNo, balanceOf } from './store.js';
import { dayKey } from './data.js';
import { esc, money, clock, dateLong, minsSince, plural, meter, apptChip, avatar, voiceOn, setVoice, callOut, toast, $, $$, when, firstName } from './ui.js';
import { sessionDialog, bookDialog, packageDialog, paymentDialog } from './forms.js';
import { icon } from './icons.js';

let root = null;
let who = 'all';

function todays() {
  const key = dayKey(Date.now());
  return get().appointments.filter((a) => dayKey(a.at) === key && a.status !== 'cancelled').sort((a, b) => a.at - b.at || a.therapistId.localeCompare(b.therapistId));
}

function actions(a, sm) {
  const name = esc(sm.p.name);
  if (a.status === 'booked') return `<button type="button" class="btn btn-primary" data-act="arrived">${icon('check', 18)} Arrived</button><button type="button" class="btn btn-quiet" data-act="missed" aria-label="Mark ${name} as missed">Missed</button>`;
  if (a.status === 'arrived') return `<button type="button" class="btn btn-primary" data-act="call">${icon('speaker', 18)} Call in</button>`;
  if (a.status === 'in') return `<button type="button" class="btn btn-primary" data-act="session">${icon('note', 18)} Record session</button>`;
  if (a.status === 'missed') return `<button type="button" class="btn btn-quiet" data-act="undo">Undo</button><button type="button" class="btn" data-act="rebook">Book again</button>`;
  const v = get().visits.find((x) => x.id === a.visitId);
  return v ? `<a class="btn btn-quiet" href="#/patient?id=${a.patientId}">Session ${sessionNo(v)} saved ${icon('chevron', 16)}</a>` : '';
}

function row(a) {
  const sm = summary(a.patientId);
  const t = therapist(a.therapistId);
  const total = sm.pkg ? sm.pkg.sessions : 0;
  const used = sm.pkg ? usedOf(sm.pkg) : 0;
  let pkg;
  if (sm.status === 'none') pkg = `<span class="pkg-empty">No package yet</span>`;
  else if (sm.status === 'finished') pkg = `<span class="pkg-empty pkg-bad">${icon('alert', 16)} All ${total} sessions used</span>`;
  else pkg = `${meter(used, total)}<span class="pkg-text"><strong>${sm.left} left</strong> of ${total}</span>`;
  let wait = '';
  if (a.status === 'arrived' && a.arrivedAt) wait = `<span class="wait">${icon('clock', 15)} ${minsSince(a.arrivedAt) < 1 ? 'just arrived' : `waiting ${minsSince(a.arrivedAt)} min`}</span>`;
  if (a.status === 'in') wait = `<span class="wait">with ${esc(firstName(t?.name || ''))}</span>`;
  return `<article class="appt appt-${a.status}" data-appt="${a.id}" data-patient="${a.patientId}">
    <div class="appt-time"><strong>${clock(a.at)}</strong><span>${esc(t?.room || '')}</span></div>
    <div class="appt-who">${avatar(sm.p.name)}<div><a class="appt-name" href="#/patient?id=${a.patientId}">${esc(sm.p.name)}</a><span class="appt-reason">${esc(sm.p.reason)}</span><span class="appt-meta">${esc(t?.name || '')}${sm.p.homeVisit ? ' · Home visit' : ''}</span></div></div>
    <div class="appt-pkg">${pkg}</div>
    <div class="appt-status">${apptChip(a.status)}${wait}</div>
    <div class="appt-actions">${actions(a, sm)}</div>
  </article>`;
}

function render() {
  const s = get();
  const all = todays();
  const list = who === 'all' ? all : all.filter((a) => a.therapistId === who);
  const count = (st) => all.filter((a) => st.includes(a.status)).length;
  const kpis = [
    ['Booked today', all.length, ''],
    ['Seen', count(['done']), 'ok'],
    ['Waiting or in session', count(['arrived', 'in']), 'warn'],
    ['Still to come', count(['booked']), ''],
    ['Missed', count(['missed']), 'bad'],
  ];
  const low = s.patients.map((p) => summary(p.id)).filter((x) => x.status === 'low' || x.status === 'finished').sort((a, b) => a.left - b.left);
  const owing = s.packages.filter((k) => balanceOf(k) > 0).map((k) => ({ k, p: patient(k.patientId) })).sort((a, b) => balanceOf(b.k) - balanceOf(a.k));
  const owed = owing.reduce((n, x) => n + balanceOf(x.k), 0);
  root.innerHTML = `
  <div class="page-head">
    <div><h1>Today</h1><p class="muted">${dateLong(Date.now())} · ${esc(s.settings.clinic)}</p></div>
    <div class="head-actions">
      <button type="button" class="switch" id="voice" role="switch" aria-checked="${voiceOn()}">${icon(voiceOn() ? 'speaker' : 'mute', 18)}<span>Voice call ${voiceOn() ? 'on' : 'off'}</span></button>
      <button type="button" class="btn btn-primary" id="book-visit">${icon('plus', 18)} Book visit</button>
    </div>
  </div>
  <div class="kpis">${kpis.map(([l, v, tone]) => `<div class="kpi ${tone ? 'kpi-' + tone : ''}"><span class="kpi-num">${v}</span><span class="kpi-label">${l}</span></div>`).join('')}</div>
  <div class="split">
    <section class="card" aria-labelledby="list-h">
      <div class="card-head"><h2 id="list-h">Appointments <span class="count">${list.length}</span></h2>
        <div class="seg seg-btns" role="group" aria-label="Show physio">${[['all', 'Everyone'], ...s.therapists.map((t) => [t.id, t.name.replace(/^Dr\.\s*/, '')])].map(([k, l]) => `<button type="button" data-who="${k}" aria-pressed="${who === k}">${esc(l)}</button>`).join('')}</div></div>
      <div class="appts">${list.length ? list.map(row).join('') : `<div class="empty">${icon('today', 28)}<p><strong>No visits on this list today.</strong></p><p class="muted">Book a visit, or pick another physio.</p></div>`}</div>
    </section>
    <aside class="side">
      <section class="card" aria-labelledby="low-h">
        <div class="card-head"><h2 id="low-h">Running low <span class="count">${low.length}</span></h2></div>
        <p class="muted small card-note">Patients with ${s.settings.lowAt} or fewer sessions left. Offer the next package before the last visit.</p>
        <ul class="mini-list">${low.length ? low.map((x) => `<li><a href="#/patient?id=${x.p.id}">${avatar(x.p.name, 'sm')}<span class="grow"><strong>${esc(x.p.name)}</strong><span class="muted small">${x.next ? 'Next: ' + when(x.next.at) : 'No visit booked'}</span></span></a>${x.status === 'finished' ? `<button type="button" class="btn btn-small" data-renew="${x.p.id}">Add package</button>` : `<span class="left-badge">${x.left} left</span>`}</li>`).join('') : '<li class="muted small">Nobody is running low.</li>'}</ul>
      </section>
      <section class="card" aria-labelledby="owe-h">
        <div class="card-head"><h2 id="owe-h">Balance due</h2><strong class="owed">${money(owed)}</strong></div>
        <ul class="mini-list">${owing.length ? owing.map((x) => `<li><a href="#/patient?id=${x.p.id}">${avatar(x.p.name, 'sm')}<span class="grow"><strong>${esc(x.p.name)}</strong><span class="muted small">${esc(x.k.name)}</span></span></a><button type="button" class="btn btn-small" data-pay="${x.k.id}">${money(balanceOf(x.k))}</button></li>`).join('') : '<li class="muted small">Every package is paid in full.</li>'}</ul>
      </section>
    </aside>
  </div>`;
}

function onClick(e) {
  const b = e.target.closest('button');
  if (!b) return;
  if (b.id === 'book-visit') return bookDialog();
  if (b.id === 'voice') { setVoice(!voiceOn()); render(); return; }
  if (b.dataset.who) { who = b.dataset.who; render(); return; }
  if (b.dataset.renew) return packageDialog(b.dataset.renew);
  if (b.dataset.pay) { const k = get().packages.find((x) => x.id === b.dataset.pay); if (k) paymentDialog(k); return; }
  const card = b.closest('[data-appt]');
  if (!card) return;
  const a = get().appointments.find((x) => x.id === card.dataset.appt);
  if (!a) return;
  const p = patient(a.patientId);
  const act = b.dataset.act;
  if (act === 'arrived') { setStatus(a.id, 'arrived'); toast(`${p.name} checked in`); }
  if (act === 'missed') { setStatus(a.id, 'missed'); toast(`${p.name} marked as missed`, { label: 'Undo', fn: () => setStatus(a.id, 'booked') }); }
  if (act === 'undo') setStatus(a.id, 'booked');
  if (act === 'rebook') bookDialog({ patientId: a.patientId });
  if (act === 'call') {
    const t = therapist(a.therapistId);
    setStatus(a.id, 'in');
    callOut(`${p.name}, please come to ${t?.room || 'the treatment room'}.`);
    toast(`${p.name} called to ${t?.room || 'the room'}`);
  }
  if (act === 'session') sessionDialog({ patientId: a.patientId, apptId: a.id, therapistId: a.therapistId });
}

export default {
  mount(el) {
    root = el;
    render();
    el.addEventListener('click', onClick);
  },
  update() { if (root && !document.querySelector('dialog[open]')) render(); },
  unmount() { root?.removeEventListener('click', onClick); root = null; },
};

