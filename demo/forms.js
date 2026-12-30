// The dialogs staff use most: record a session, book a visit, add a package, take a payment, add or edit a patient.
import { get, patient, therapist, activePackage, usedOf, balanceOf, recordSession, book, addPackage, addPayment, savePatient, summary, packageType } from './store.js';
import { esc, money, openDialog, toast, $, $$, dateValue, timeValue, fromInputs, plural, when } from './ui.js';
import { icon } from './icons.js';

const therapistOptions = (sel) => get().therapists.map((t) => `<option value="${t.id}"${t.id === sel ? ' selected' : ''}>${esc(t.name)}</option>`).join('');
const typeOptions = (sel) => get().packageTypes.map((t) => `<option value="${t.id}"${t.id === sel ? ' selected' : ''}>${esc(t.name)}: ${t.sessions} ${t.sessions === 1 ? 'session' : 'sessions'}, ${money(t.price)}</option>`).join('');

function painScale(name, value) {
  return `<fieldset class="pain-scale"><legend>${name === 'before' ? 'Pain before (0 to 10, as the patient says)' : 'Pain after'}</legend><div class="scale" role="radiogroup">${Array.from({ length: 11 }, (_, i) => `<label class="scale-btn"><input type="radio" name="pain-${name}" value="${i}"${i === value ? ' checked' : ''}><span>${i}</span></label>`).join('')}</div></fieldset>`;
}

// Record a treatment session. One session comes off the patient's package when it is saved.
export function sessionDialog({ patientId, apptId, therapistId, onSaved }) {
  const s = get();
  const p = patient(patientId);
  const pkg = activePackage(patientId);
  const visits = s.visits.filter((v) => v.patientId === patientId).sort((a, b) => b.at - a.at);
  const last = visits[0];
  const t = therapistId || p.therapistId;
  const next = new Date(); next.setDate(next.getDate() + 3);
  const lastTime = last ? new Date(last.at) : new Date();
  next.setHours(lastTime.getHours(), lastTime.getMinutes() >= 30 ? 30 : 0, 0, 0);
  const pkgLine = pkg
    ? `<div class="pkg-line">${icon('cash', 18)}<span><strong>Session ${usedOf(pkg) + 1} of ${pkg.sessions}</strong> on the ${esc(pkg.name)}. ${plural(pkg.sessions - usedOf(pkg) - 1, 'session')} left after this one.</span></div>`
    : `<div class="pkg-line pkg-warn">${icon('alert', 18)}<span><strong>No sessions left.</strong> Start a new package to save this session.</span></div>
       <label class="field"><span>New package</span><select id="s-type">${typeOptions('pack6')}</select></label>`;
  const body = `<form id="session-form" class="form">
    <div class="who-row"><div class="who"><strong>${esc(p.name)}</strong><span class="muted">${esc(p.reason)}</span></div>
    <label class="field"><span>Physio</span><select id="s-therapist">${therapistOptions(t)}</select></label></div>
    ${pkgLine}
    ${painScale('before', last ? Math.min(10, last.painAfter + 1) : 5)}
    ${painScale('after', last ? last.painAfter : 4)}
    <fieldset class="field"><legend>Treatment given</legend><div class="toggles">${s.treatments.map((x) => `<label class="toggle"><input type="checkbox" name="tr" value="${esc(x)}"${last && last.treatments.includes(x) ? ' checked' : ''}><span>${esc(x)}</span></label>`).join('')}</div></fieldset>
    <label class="field"><span>Progress note</span><textarea id="s-note" rows="2" placeholder="What you did, how the patient responded, what to try next time"></textarea></label>
    <div class="next-row"><label class="check"><input type="checkbox" id="s-book" checked><span>Book the next visit</span></label>
      <label class="field inline"><span class="sr-only">Date</span><input type="date" id="s-date" value="${dateValue(next)}"></label>
      <label class="field inline"><span class="sr-only">Time</span><input type="time" id="s-time" value="${timeValue(next)}" step="900"></label></div>
    <p class="form-error" id="s-error" role="alert"></p>
    <div class="dialog-actions"><button type="button" class="btn" data-close>Cancel</button><button type="submit" class="btn btn-primary" id="save-session">${icon('check', 18)} Save session</button></div>
  </form>`;
  const { el, close } = openDialog('Record session', body, { wide: true, id: 'session-dialog' });
  $('#s-book', el).addEventListener('change', (e) => { $('#s-date', el).disabled = $('#s-time', el).disabled = !e.target.checked; });
  $('#session-form', el).addEventListener('submit', (e) => {
    e.preventDefault();
    const val = (n) => Number(($(`input[name="pain-${n}"]:checked`, el) || {}).value ?? 0);
    const nextAt = $('#s-book', el).checked && $('#s-date', el).value ? fromInputs($('#s-date', el).value, $('#s-time', el).value) : null;
    const res = recordSession({
      apptId, patientId, therapistId: $('#s-therapist', el).value,
      painBefore: val('before'), painAfter: val('after'),
      treatments: $$('input[name="tr"]:checked', el).map((c) => c.value),
      note: $('#s-note', el).value, newTypeId: $('#s-type', el)?.value, nextAt,
    });
    if (res.error) { $('#s-error', el).textContent = res.error; return; }
    close();
    toast(`Session saved. ${plural(res.left, 'session')} left for ${p.name.split(' ')[0]}`);
    onSaved?.(res);
  });
}

// Book a visit for a patient (or let the front desk pick one).
export function bookDialog({ patientId } = {}) {
  const s = get();
  const list = s.patients.filter((p) => !p.discharged).sort((a, b) => a.name.localeCompare(b.name));
  const d = new Date(); d.setDate(d.getDate() + 1); d.setHours(10, 0, 0, 0);
  const body = `<form id="book-form" class="form">
    <label class="field"><span>Patient</span><select id="b-patient">${list.map((p) => `<option value="${p.id}"${p.id === patientId ? ' selected' : ''}>${esc(p.name)}</option>`).join('')}</select></label>
    <label class="field"><span>Physio</span><select id="b-therapist">${therapistOptions((patient(patientId) || list[0]).therapistId)}</select></label>
    <div class="grid-2"><label class="field"><span>Date</span><input type="date" id="b-date" value="${dateValue(d)}" required></label>
    <label class="field"><span>Time</span><input type="time" id="b-time" value="10:00" step="900" required></label></div>
    <p class="muted small" id="b-info"></p>
    <div class="dialog-actions"><button type="button" class="btn" data-close>Cancel</button><button type="submit" class="btn btn-primary">${icon('check', 18)} Book visit</button></div>
  </form>`;
  const { el, close } = openDialog('Book a visit', body, { id: 'book-dialog' });
  const info = () => {
    const sm = summary($('#b-patient', el).value);
    $('#b-info', el).textContent = sm.status === 'none' ? 'No package yet. You can start one when the session is saved.' : sm.status === 'finished' ? 'All sessions on the package are used. Offer a new package at the visit.' : `${plural(sm.left, 'session')} left on the ${sm.pkg.name}.`;
  };
  $('#b-patient', el).addEventListener('change', (e) => { $('#b-therapist', el).value = patient(e.target.value).therapistId; info(); });
  info();
  $('#book-form', el).addEventListener('submit', (e) => {
    e.preventDefault();
    const at = fromInputs($('#b-date', el).value, $('#b-time', el).value);
    book({ patientId: $('#b-patient', el).value, therapistId: $('#b-therapist', el).value, at });
    close();
    toast(`Visit booked for ${when(at)}`);
  });
}

// Start a new package, with an optional first payment.
export function packageDialog(patientId) {
  const p = patient(patientId);
  const body = `<form id="pkg-form" class="form">
    <p class="muted">${esc(p.name)}</p>
    <label class="field"><span>Package</span><select id="k-type">${typeOptions('pack6')}</select></label>
    <div class="grid-2"><label class="field"><span>Received now</span><input type="number" id="k-pay" min="0" step="500" inputmode="numeric"></label>
    <fieldset class="field"><legend>How</legend><div class="seg"><label><input type="radio" name="k-method" value="cash" checked><span>Cash</span></label><label><input type="radio" name="k-method" value="bank"><span>Bank transfer</span></label></div></fieldset></div>
    <p class="muted small">Leave Received now empty if the patient pays later. The balance shows on the patient file.</p>
    <div class="dialog-actions"><button type="button" class="btn" data-close>Cancel</button><button type="submit" class="btn btn-primary" id="save-package">${icon('plus', 18)} Add package</button></div>
  </form>`;
  const { el, close } = openDialog('Add a package', body, { id: 'package-dialog' });
  const fill = () => { $('#k-pay', el).value = packageType($('#k-type', el).value)?.price || ''; };
  $('#k-type', el).addEventListener('change', fill);
  fill();
  $('#pkg-form', el).addEventListener('submit', (e) => {
    e.preventDefault();
    const pkg = addPackage(patientId, $('#k-type', el).value, Number($('#k-pay', el).value) || 0, $('input[name="k-method"]:checked', el).value);
    close();
    if (pkg) toast(`${pkg.name} added for ${p.name}`);
  });
}

// Record money received against a package. Paid means cash or a bank transfer the clinic has received.
export function paymentDialog(pkg) {
  const due = balanceOf(pkg);
  const p = patient(pkg.patientId);
  const body = `<form id="pay-form" class="form">
    <div class="pay-sum"><span>${esc(p.name)}, ${esc(pkg.name)}</span><strong>${money(due)} due</strong></div>
    <label class="field"><span>Amount received (${esc(get().settings.currency)})</span><input type="number" id="y-amount" min="1" max="${due}" step="1" value="${due}" required inputmode="numeric"></label>
    <fieldset class="field"><legend>How</legend><div class="seg"><label><input type="radio" name="y-method" value="cash" checked><span>Cash</span></label><label><input type="radio" name="y-method" value="bank"><span>Bank transfer</span></label></div></fieldset>
    <div class="dialog-actions"><button type="button" class="btn" data-close>Cancel</button><button type="submit" class="btn btn-primary" id="mark-paid">${icon('check', 18)} Paid</button></div>
  </form>`;
  const { el, close } = openDialog('Record a payment', body, { id: 'pay-dialog' });
  $('#pay-form', el).addEventListener('submit', (e) => {
    e.preventDefault();
    const amount = Math.min(due, Number($('#y-amount', el).value) || 0);
    if (amount <= 0) return;
    addPayment(pkg.id, amount, $('input[name="y-method"]:checked', el).value);
    close();
    toast(`${money(amount)} received from ${p.name}`);
  });
}

// Add a new patient or change an existing one.
export function patientDialog(existing, onSaved) {
  const p = existing || { name: '', phone: '', age: '', sex: 'F', reason: '', therapistId: get().therapists[0]?.id, homeVisit: false };
  const body = `<form id="patient-form" class="form">
    <div class="grid-2"><label class="field"><span>Full name</span><input id="f-name" required value="${esc(p.name)}" autocomplete="off"></label>
    <label class="field"><span>Phone</span><input id="f-phone" required value="${esc(p.phone)}" placeholder="0300-0000000" inputmode="tel"></label></div>
    <div class="grid-2"><label class="field"><span>Age</span><input id="f-age" type="number" min="1" max="120" value="${esc(p.age)}"></label>
    <fieldset class="field"><legend>Sex</legend><div class="seg"><label><input type="radio" name="f-sex" value="F"${p.sex === 'F' ? ' checked' : ''}><span>Female</span></label><label><input type="radio" name="f-sex" value="M"${p.sex === 'M' ? ' checked' : ''}><span>Male</span></label></div></fieldset></div>
    <label class="field"><span>Reason for visit (as referred or as the patient says)</span><input id="f-reason" required value="${esc(p.reason)}"></label>
    <label class="field"><span>Physio</span><select id="f-therapist">${therapistOptions(p.therapistId)}</select></label>
    <label class="check"><input type="checkbox" id="f-home"${p.homeVisit ? ' checked' : ''}><span>Home visits</span></label>
    <div class="dialog-actions"><button type="button" class="btn" data-close>Cancel</button><button type="submit" class="btn btn-primary" id="save-patient">${icon('check', 18)} ${existing ? 'Save changes' : 'Add patient'}</button></div>
  </form>`;
  const { el, close } = openDialog(existing ? 'Edit patient' : 'New patient', body, { id: 'patient-dialog' });
  $('#patient-form', el).addEventListener('submit', (e) => {
    e.preventDefault();
    const data = { name: $('#f-name', el).value.trim(), phone: $('#f-phone', el).value.trim(), age: Number($('#f-age', el).value) || '', sex: $('input[name="f-sex"]:checked', el).value, reason: $('#f-reason', el).value.trim(), therapistId: $('#f-therapist', el).value, homeVisit: $('#f-home', el).checked };
    if (existing) data.id = existing.id;
    const id = savePatient(data);
    close();
    toast(existing ? 'Patient details saved' : `${data.name} added`);
    onSaved?.(id);
  });
}

export const therapistName = (id) => therapist(id)?.name || 'No physio';
