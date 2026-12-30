// Shared helpers: escaping, money and date formats, chips, toasts, the dialog and the voice call.
import { get } from './store.js';
import { icon } from './icons.js';

export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
export const num = (n) => Math.round(n).toLocaleString('en-US');
export const money = (n) => `${esc(get().settings.currency)} ${num(n)}`;
export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
export const plural = (n, one, many = one + 's') => `${n} ${n === 1 ? one : many}`;

export const clock = (ts) => new Date(ts).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
export const dateShort = (ts) => new Date(ts).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
export const dateLong = (ts) => new Date(ts).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' });
export const dateWeek = (ts) => new Date(ts).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
const startOfDay = (ts) => { const d = new Date(ts); d.setHours(0, 0, 0, 0); return d.getTime(); };
export const daysFrom = (ts, now = Date.now()) => Math.round((startOfDay(ts) - startOfDay(now)) / 86400000);
export function when(ts) {
  const d = daysFrom(ts);
  if (d === 0) return `Today, ${clock(ts)}`;
  if (d === 1) return `Tomorrow, ${clock(ts)}`;
  if (d === -1) return `Yesterday, ${clock(ts)}`;
  return `${dateWeek(ts)}, ${clock(ts)}`;
}
export function ago(ts) {
  const d = -daysFrom(ts);
  if (d <= 0) return 'today';
  if (d === 1) return 'yesterday';
  return `${d} days ago`;
}
export const minsSince = (ts) => Math.max(0, Math.floor((Date.now() - ts) / 60000));
export const initials = (name) => name.replace(/^Dr\.\s*/, '').split(/\s+/).map((w) => w[0]).slice(0, 2).join('').toUpperCase();
export const firstName = (name) => name.replace(/^Dr\.\s*/, '').split(/\s+/)[0];

// Input helpers for <input type="date"> and <input type="time">.
export const dateValue = (ts) => { const d = new Date(ts); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
export const timeValue = (ts) => { const d = new Date(ts); return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`; };
export function fromInputs(date, time) {
  const [y, m, d] = date.split('-').map(Number);
  const [h, min] = (time || '09:00').split(':').map(Number);
  return new Date(y, m - 1, d, h, min).getTime();
}

// ---------- chips ----------
const PATIENT = {
  active: ['Active', 'chip-ok'],
  low: ['Running low', 'chip-warn'],
  finished: ['Pack used up', 'chip-bad'],
  none: ['No package', 'chip-grey'],
  discharged: ['Discharged', 'chip-grey'],
};
export const patientChip = (status) => `<span class="chip ${PATIENT[status][1]}">${PATIENT[status][0]}</span>`;
const APPT = {
  booked: ['Booked', 'chip-blue'],
  arrived: ['Waiting', 'chip-warn'],
  in: ['In session', 'chip-violet'],
  done: ['Done', 'chip-ok'],
  missed: ['Missed', 'chip-bad'],
  cancelled: ['Cancelled', 'chip-grey'],
};
export const apptChip = (status) => `<span class="chip ${APPT[status][1]}">${APPT[status][0]}</span>`;
export const PATIENT_LABELS = Object.fromEntries(Object.entries(PATIENT).map(([k, v]) => [k, v[0]]));

export function painChip(score) {
  const tone = score >= 7 ? 'pain-high' : score >= 4 ? 'pain-mid' : 'pain-low';
  return `<span class="pain ${tone}" title="Pain ${score} out of 10">${score}</span>`;
}

// A bar showing used and left sessions.
export function meter(used, total) {
  const pct = total ? Math.min(100, (used / total) * 100) : 0;
  return `<span class="meter" role="img" aria-label="${used} of ${total} sessions used"><span style="width:${pct.toFixed(1)}%"></span></span>`;
}

export const avatar = (name, cls = '') => `<span class="avatar ${cls}" aria-hidden="true">${esc(initials(name))}</span>`;

// ---------- toasts ----------
export function toast(msg, action) {
  const box = $('#toasts');
  const t = document.createElement('div');
  t.className = 'toast';
  t.innerHTML = `<span class="toast-text">${icon('check', 18)} ${esc(msg)}</span>`;
  if (action) {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = action.label;
    b.addEventListener('click', () => { action.fn(); t.remove(); });
    t.appendChild(b);
  }
  box.appendChild(t);
  setTimeout(() => t.classList.add('out'), action ? 5200 : 2600);
  setTimeout(() => t.remove(), action ? 5600 : 2950);
}

// ---------- dialog ----------
// Opens a modal <dialog>. build(el) fills it and wires events; close() shuts it.
export function openDialog(title, body, { wide = false, id = '' } = {}) {
  const d = document.createElement('dialog');
  d.className = `dialog${wide ? ' dialog-wide' : ''}`;
  if (id) d.id = id;
  d.innerHTML = `<div class="dialog-head"><h2>${esc(title)}</h2><button type="button" class="icon-btn" data-close aria-label="Close">${icon('x')}</button></div><div class="dialog-body">${body}</div>`;
  document.body.appendChild(d);
  const close = () => { d.close(); d.remove(); document.dispatchEvent(new Event('dialogclosed')); };
  d.addEventListener('click', (e) => { if (e.target === d || e.target.closest('[data-close]')) close(); });
  d.addEventListener('cancel', (e) => { e.preventDefault(); close(); });
  d.showModal();
  return { el: d, close };
}

// ---------- calling a patient in ----------
// The browser reads the name out only after a staff member taps Call in. The switch mutes it.
const VOICE_KEY = 'physio-session-tracker:voice';
export const voiceOn = () => localStorage.getItem(VOICE_KEY) !== 'off';
export function setVoice(on) { localStorage.setItem(VOICE_KEY, on ? 'on' : 'off'); }
export function callOut(text) {
  if (!voiceOn() || !('speechSynthesis' in window)) return false;
  try {
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.rate = 0.92;
    u.lang = 'en-GB';
    speechSynthesis.speak(u);
    return true;
  } catch { return false; }
}

// Redraw a screen without losing the field the person is typing in (found again by its id).
export function keepFocus(root, draw) {
  const a = document.activeElement;
  const id = a && root.contains(a) && a.id ? a.id : null;
  let pos = null;
  try { pos = id ? a.selectionStart : null; } catch { pos = null; }
  draw();
  if (!id) return;
  const el = document.getElementById(id);
  if (!el) return;
  el.focus();
  try { if (pos != null) el.setSelectionRange(pos, pos); } catch { /* not a text field */ }
}

// Print a block of HTML with the print styles.
export function printHtml(html) {
  const area = $('#print-area');
  area.innerHTML = html;
  window.print();
}
