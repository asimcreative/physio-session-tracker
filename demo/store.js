// State, saving and live sync. Screens read through the lookups and change data through the actions.
// Everything is saved in localStorage. Other screens open in the same browser hear about each change
// through BroadcastChannel (and the storage event as a fallback) and read the saved data again.
import { sampleState, VERSION, dayKey } from './data.js';

const KEY = 'physio-session-tracker:v1';
const channel = 'BroadcastChannel' in window ? new BroadcastChannel('physio-session-tracker') : null;
const listeners = new Set();
let state = load();

function load() {
  try {
    const s = JSON.parse(localStorage.getItem(KEY));
    if (s && s.version === VERSION) return s;
  } catch { /* use fresh sample data */ }
  const fresh = sampleState();
  localStorage.setItem(KEY, JSON.stringify(fresh));
  return fresh;
}

export const get = () => state;
export const subscribe = (fn) => { listeners.add(fn); return () => listeners.delete(fn); };
const notify = (why) => listeners.forEach((fn) => fn(why));

function commit(why) {
  localStorage.setItem(KEY, JSON.stringify(state));
  channel?.postMessage({ why });
  notify(why);
}
function reload(why) { state = load(); notify(why || 'sync'); }
channel?.addEventListener('message', (e) => reload(e.data?.why));
window.addEventListener('storage', (e) => { if (e.key === KEY || e.key === null) reload('sync'); });

// Read the latest saved data before every change, so two open screens never undo each other.
const pull = () => { state = load(); };
const uid = (p) => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const sum = (list, f) => list.reduce((n, x) => n + f(x), 0);

export function resetDemo() { state = sampleState(); commit('reset'); }

// ---------- lookups ----------
export const patient = (id) => state.patients.find((p) => p.id === id);
export const therapist = (id) => state.therapists.find((t) => t.id === id);
export const exercise = (id) => state.library.find((e) => e.id === id);
export const packageType = (id) => state.packageTypes.find((t) => t.id === id);
export const packagesOf = (pid) => state.packages.filter((k) => k.patientId === pid).sort((a, b) => a.startedAt - b.startedAt);
export const visitsOf = (pid) => state.visits.filter((v) => v.patientId === pid).sort((a, b) => a.at - b.at);
export const usedOf = (pkg) => state.visits.filter((v) => v.packageId === pkg.id).length;
export const paidOf = (pkg) => sum(pkg.payments, (y) => y.amount);
export const balanceOf = (pkg) => Math.max(0, pkg.price - paidOf(pkg));
export const activePackage = (pid) => packagesOf(pid).find((k) => usedOf(k) < k.sessions) || null;
export const planOf = (pid) => state.plans[pid] || { items: [], message: '', updatedAt: null };

// Which session number of its package a visit was (1 based).
export function sessionNo(visit) {
  return state.visits.filter((v) => v.packageId === visit.packageId && v.at <= visit.at).length;
}

export function upcoming(pid, from = Date.now()) {
  const start = new Date(from); start.setHours(0, 0, 0, 0);
  return state.appointments.filter((a) => a.patientId === pid && a.status === 'booked' && a.at >= start.getTime()).sort((a, b) => a.at - b.at);
}

// Everything a list row needs about one patient. Status is one of:
// discharged, none (no package yet), finished (all sessions used), low (few left), active.
export function summary(pid) {
  const p = patient(pid);
  const pkgs = packagesOf(pid);
  const active = activePackage(pid);
  const pkg = active || pkgs[pkgs.length - 1] || null;
  const used = pkg ? usedOf(pkg) : 0;
  const total = pkg ? pkg.sessions : 0;
  const left = active ? active.sessions - usedOf(active) : 0;
  const balance = sum(pkgs, balanceOf);
  const visits = visitsOf(pid);
  let status = 'active';
  if (p.discharged) status = 'discharged';
  else if (!pkgs.length) status = 'none';
  else if (!active) status = 'finished';
  else if (left <= state.settings.lowAt) status = 'low';
  return { p, pkg, used, total, left, balance, status, last: visits[visits.length - 1] || null, visits: visits.length, next: upcoming(pid)[0] || null };
}

// Exercise rounds done on one day, and the rounds planned for that day.
export function doneOn(pid, ts) {
  const plan = planOf(pid);
  const day = state.done[`${pid}|${dayKey(ts)}`] || {};
  const planned = sum(plan.items, (i) => i.perDay);
  const did = sum(plan.items, (i) => Math.min(i.perDay, day[i.id] || 0));
  return { planned, did, day };
}

// ---------- front desk ----------
export function book({ patientId, therapistId, at }) {
  pull();
  state.appointments.push({ id: uid('a'), patientId, therapistId, at, status: 'booked' });
  commit('book');
}

export function setStatus(id, status) {
  pull();
  const a = state.appointments.find((x) => x.id === id);
  if (!a) return;
  const before = a.status;
  a.status = status;
  if (status === 'arrived' && before === 'booked') a.arrivedAt = Date.now();
  if (status === 'in') a.calledAt = Date.now();
  if (status === 'booked') { delete a.arrivedAt; delete a.calledAt; }
  commit('status');
}

export function cancelAppointment(id) {
  pull();
  state.appointments = state.appointments.filter((a) => a.id !== id);
  commit('book');
}

// Saves a treatment session and uses one session from the patient's package.
// If no sessions are left, newTypeId starts a new package first.
export function recordSession({ apptId, patientId, therapistId, painBefore, painAfter, treatments, note, newTypeId, nextAt }) {
  pull();
  let pkg = activePackage(patientId);
  if (!pkg) {
    const type = packageType(newTypeId);
    if (!type) return { error: 'Choose a package to start.' };
    pkg = newPackage(patientId, type);
  }
  const visit = { id: uid('v'), patientId, packageId: pkg.id, therapistId, at: Date.now(), painBefore, painAfter, treatments, note: note.trim() };
  state.visits.push(visit);
  const appt = apptId && state.appointments.find((a) => a.id === apptId);
  if (appt) { appt.status = 'done'; appt.visitId = visit.id; }
  else {
    // A walk-in: close today's booked visit for this patient if there is one.
    const today = state.appointments.find((a) => a.patientId === patientId && dayKey(a.at) === dayKey(Date.now()) && ['booked', 'arrived', 'in'].includes(a.status));
    if (today) { today.status = 'done'; today.visitId = visit.id; }
  }
  if (nextAt) state.appointments.push({ id: uid('a'), patientId, therapistId, at: nextAt, status: 'booked' });
  commit('session');
  return { visit, pkg, left: pkg.sessions - usedOf(pkg) };
}

function newPackage(patientId, type) {
  const pkg = { id: uid('k'), patientId, typeId: type.id, name: type.name, sessions: type.sessions, price: type.price, startedAt: Date.now(), payments: [] };
  state.packages.push(pkg);
  return pkg;
}

export function addPackage(patientId, typeId, payNow, method) {
  pull();
  const type = packageType(typeId);
  if (!type) return null;
  const pkg = newPackage(patientId, type);
  if (payNow > 0) pkg.payments.push({ id: uid('y'), amount: Math.min(payNow, pkg.price), method, at: Date.now() });
  const p = patient(patientId);
  if (p) p.discharged = null;
  commit('package');
  return pkg;
}

export function addPayment(packageId, amount, method) {
  pull();
  const pkg = state.packages.find((k) => k.id === packageId);
  if (!pkg || amount <= 0) return null;
  pkg.payments.push({ id: uid('y'), amount: Math.min(amount, balanceOf(pkg)), method, at: Date.now() });
  commit('payment');
  return pkg;
}

export function savePatient(data) {
  pull();
  const p = data.id && patient(data.id);
  if (p) Object.assign(p, data);
  else state.patients.push({ ...data, id: uid('p'), since: Date.now(), discharged: null });
  commit('patient');
  return data.id || state.patients[state.patients.length - 1].id;
}

export function setDischarged(pid, yes) {
  pull();
  const p = patient(pid);
  if (!p) return;
  p.discharged = yes ? Date.now() : null;
  if (yes) state.appointments.forEach((a) => { if (a.patientId === pid && a.status === 'booked' && a.at > Date.now()) a.status = 'cancelled'; });
  commit('patient');
}

// ---------- exercise plans ----------
function ensurePlan(pid) {
  if (!state.plans[pid]) state.plans[pid] = { items: [], message: '', updatedAt: Date.now() };
  return state.plans[pid];
}
export function addPlanItem(pid, exId) {
  pull();
  const plan = ensurePlan(pid);
  if (plan.items.some((i) => i.exId === exId)) return;
  plan.items.push({ id: uid('e'), exId, sets: 2, reps: 10, hold: 0, perDay: 2, note: '' });
  plan.updatedAt = Date.now();
  commit('plan');
}
export function updatePlanItem(pid, itemId, patch) {
  pull();
  const it = planOf(pid).items.find((i) => i.id === itemId);
  if (!it) return;
  Object.assign(it, patch);
  state.plans[pid].updatedAt = Date.now();
  commit('plan');
}
export function movePlanItem(pid, itemId, dir) {
  pull();
  const items = planOf(pid).items;
  const i = items.findIndex((x) => x.id === itemId);
  const j = i + dir;
  if (i < 0 || j < 0 || j >= items.length) return;
  [items[i], items[j]] = [items[j], items[i]];
  state.plans[pid].updatedAt = Date.now();
  commit('plan');
}
export function removePlanItem(pid, itemId) {
  pull();
  const plan = planOf(pid);
  plan.items = plan.items.filter((i) => i.id !== itemId);
  if (state.plans[pid]) state.plans[pid].updatedAt = Date.now();
  commit('plan');
}
export function setPlanMessage(pid, message) {
  pull();
  const plan = ensurePlan(pid);
  plan.message = message.trim();
  plan.updatedAt = Date.now();
  commit('plan');
}
export function addExercise({ name, area, how }) {
  pull();
  const ex = { id: uid('x'), name: name.trim(), area, how: how.trim() };
  state.library.push(ex);
  commit('library');
  return ex;
}

// ---------- patient phone ----------
export function markDone(pid, itemId, delta) {
  pull();
  const it = planOf(pid).items.find((i) => i.id === itemId);
  if (!it) return;
  const key = `${pid}|${dayKey(Date.now())}`;
  const day = state.done[key] || (state.done[key] = {});
  day[itemId] = Math.max(0, Math.min(it.perDay, (day[itemId] || 0) + delta));
  commit('done');
}
export function painCheck(pid, score) {
  pull();
  const today = dayKey(Date.now());
  const old = state.checkins.find((c) => c.patientId === pid && dayKey(c.at) === today);
  if (old) { old.score = score; old.at = Date.now(); }
  else state.checkins.push({ id: uid('c'), patientId: pid, score, at: Date.now() });
  commit('checkin');
}

// ---------- settings ----------
export function saveSettings(data) { pull(); Object.assign(state.settings, data); commit('settings'); }
export function savePackageType(data) {
  pull();
  const t = data.id && packageType(data.id);
  if (t) Object.assign(t, data);
  else state.packageTypes.push({ ...data, id: uid('pt') });
  commit('settings');
}
export function removePackageType(id) { pull(); state.packageTypes = state.packageTypes.filter((t) => t.id !== id); commit('settings'); }
export function saveTherapist(data) {
  pull();
  const t = data.id && therapist(data.id);
  if (t) Object.assign(t, data);
  else state.therapists.push({ ...data, id: uid('t') });
  commit('settings');
}
export function setTreatments(list) { pull(); state.treatments = list; commit('settings'); }
