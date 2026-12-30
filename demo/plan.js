// Exercise plan: the physio builds the home exercise sheet, sees what the patient ticked this week and prints it.
import { get, patient, summary, planOf, exercise, therapist, addPlanItem, updatePlanItem, movePlanItem, removePlanItem, setPlanMessage, addExercise, doneOn } from './store.js';
import { AREAS, dayKey } from './data.js';
import { esc, dateShort, printHtml, toast, $ } from './ui.js';
import { icon } from './icons.js';

let root = null;
let pid = 'p1';
let q = '';
let area = 'All';
let draft = null;

const last7 = () => Array.from({ length: 7 }, (_, i) => Date.now() - (6 - i) * 86400000);
const dayLetter = (ts) => new Date(ts).toLocaleDateString('en-GB', { weekday: 'narrow' });

function weekDots(it) {
  const s = get();
  return `<div class="week" aria-label="Last 7 days">${last7().map((ts) => {
    const n = Math.min(it.perDay, (s.done[`${pid}|${dayKey(ts)}`] || {})[it.id] || 0);
    const cls = n >= it.perDay ? 'full' : n > 0 ? 'part' : 'none';
    const today = dayKey(ts) === dayKey(Date.now());
    return `<span class="wd wd-${cls}${today ? ' wd-today' : ''}" title="${dateShort(ts)}: ${n} of ${it.perDay} done"><i></i><b>${today ? 'Today' : dayLetter(ts)}</b></span>`;
  }).join('')}</div>`;
}

function num(it, key, label, min, max) {
  return `<label class="mini-field"><span>${label}</span><input type="number" id="f-${it.id}-${key}" data-item="${it.id}" data-key="${key}" value="${it[key]}" min="${min}" max="${max}" inputmode="numeric"></label>`;
}

function items(plan) {
  if (!plan.items.length) return `<div class="empty small-empty">${icon('plan', 28)}<p><strong>No exercises in this plan yet.</strong></p><p class="muted">Add exercises from the library on the right.</p></div>`;
  return plan.items.map((it, i) => {
    const ex = exercise(it.exId) || { name: 'Exercise', area: '', how: '' };
    return `<article class="ex" data-ex="${it.exId}">
      <span class="ex-num">${i + 1}</span>
      <div class="ex-body">
        <div class="ex-top"><h3>${esc(ex.name)}</h3><span class="tag">${esc(ex.area)}</span></div>
        <p class="muted small">${esc(ex.how)}</p>
        <div class="ex-fields">${num(it, 'sets', 'Sets', 1, 10)}${num(it, 'reps', 'Reps', 1, 50)}${num(it, 'hold', 'Hold (s)', 0, 120)}${num(it, 'perDay', 'Times a day', 1, 6)}
          <label class="mini-field grow"><span>Note for the patient</span><input type="text" id="f-${it.id}-note" data-item="${it.id}" data-key="note" value="${esc(it.note)}" placeholder="Optional"></label></div>
        ${weekDots(it)}
      </div>
      <div class="ex-tools"><button type="button" class="icon-btn" data-move="-1" data-item="${it.id}" aria-label="Move ${esc(ex.name)} up"${i === 0 ? ' disabled' : ''}>${icon('up', 18)}</button><button type="button" class="icon-btn" data-move="1" data-item="${it.id}" aria-label="Move ${esc(ex.name)} down"${i === plan.items.length - 1 ? ' disabled' : ''}>${icon('down', 18)}</button><button type="button" class="icon-btn danger" data-remove="${it.id}" aria-label="Remove ${esc(ex.name)}">${icon('trash', 18)}</button></div>
    </article>`;
  }).join('');
}

function library(plan) {
  const s = get();
  const inPlan = new Set(plan.items.map((i) => i.exId));
  const words = q.toLowerCase().trim();
  const list = s.library.filter((e) => (area === 'All' || e.area === area) && (!words || `${e.name} ${e.area} ${e.how}`.toLowerCase().includes(words)));
  return `<section class="card lib" aria-labelledby="lib-h">
    <div class="card-head"><h2 id="lib-h">Exercise library <span class="count">${s.library.length}</span></h2></div>
    <label class="search">${icon('search', 18)}<span class="sr-only">Search exercises</span><input id="lib-q" type="search" placeholder="Search exercises" value="${esc(q)}" autocomplete="off"></label>
    <div class="chips chips-tight" role="group" aria-label="Body area">${['All', ...AREAS].map((a) => `<button type="button" class="filter" data-area="${a}" aria-pressed="${area === a}">${a}</button>`).join('')}</div>
    <ul class="lib-list">${list.length ? list.map((e) => `<li><div><strong>${esc(e.name)}</strong><span class="muted small">${esc(e.area)}</span></div>${inPlan.has(e.id) ? `<span class="in-plan">${icon('check', 16)} In plan</span>` : `<button type="button" class="btn btn-small" data-add="${e.id}" aria-label="Add ${esc(e.name)}">${icon('plus', 16)} Add</button>`}</li>`).join('') : '<li class="muted small">No exercises match.</li>'}</ul>
    <details class="own"><summary>Add your own exercise</summary>
      <form id="own-form" class="form">
        <label class="field"><span>Name</span><input id="own-name" required></label>
        <label class="field"><span>Body area</span><select id="own-area">${AREAS.map((a) => `<option>${a}</option>`).join('')}</select></label>
        <label class="field"><span>How to do it</span><textarea id="own-how" rows="2" required></textarea></label>
        <button type="submit" class="btn">${icon('plus', 18)} Add to library</button>
      </form></details>
  </section>`;
}

function render() {
  const s = get();
  const p = patient(pid);
  const plan = planOf(pid);
  const focus = document.activeElement && root.contains(document.activeElement) ? { id: document.activeElement.id, start: document.activeElement.selectionStart } : null;
  const active = s.patients.filter((x) => !x.discharged || x.id === pid).sort((a, b) => a.name.localeCompare(b.name));
  const week = last7().map((ts) => doneOn(pid, ts));
  const did = week.reduce((n, d) => n + d.did, 0);
  const planned = week.reduce((n, d) => n + d.planned, 0);
  const today = doneOn(pid, Date.now());
  const sm = p ? summary(pid) : null;
  if (draft === null) draft = plan.message;
  root.innerHTML = `
  <div class="page-head">
    <div><h1>Exercise plan</h1><p class="muted">${p ? `${esc(p.reason)} · ${esc(therapist(p.therapistId)?.name || '')}${plan.updatedAt ? ` · updated ${dateShort(plan.updatedAt)}` : ''}` : ''}</p></div>
    <div class="head-actions">
      <label class="field inline"><span class="sr-only">Patient</span><select id="plan-patient">${active.map((x) => `<option value="${x.id}"${x.id === pid ? ' selected' : ''}>${esc(x.name)}</option>`).join('')}</select></label>
      <button type="button" class="btn" id="print-plan"${plan.items.length ? '' : ' disabled'}>${icon('print', 18)} Print sheet</button>
      <a class="btn btn-quiet" href="#/home?patient=${pid}">${icon('phone', 18)} Patient phone</a>
    </div>
  </div>
  <div class="split split-plan">
    <div class="col-main">
      <section class="card" aria-labelledby="items-h">
        <div class="card-head"><h2 id="items-h">${p ? esc(p.name) : ''}'s home plan <span class="count">${plan.items.length}</span></h2>
          <div class="plan-stats"><span><strong id="today-done">${today.did} of ${today.planned}</strong> today</span><span><strong>${did} of ${planned}</strong> in 7 days</span>${sm?.pkg ? `<span><strong>${sm.left}</strong> sessions left</span>` : ''}</div></div>
        <div class="ex-list">${items(plan)}</div>
      </section>
      <section class="card" aria-labelledby="msg-h">
        <div class="card-head"><h2 id="msg-h">Message on the sheet and the patient's phone</h2></div>
        <label class="field"><span class="sr-only">Message</span><textarea id="plan-msg" rows="2" placeholder="For example: bring this sheet to your next visit">${esc(draft)}</textarea></label>
        <div class="btn-row"><button type="button" class="btn btn-primary" id="save-msg">${icon('check', 18)} Save message</button><span class="muted small">Exercise changes save as you type.</span></div>
      </section>
    </div>
    <aside class="side">${library(plan)}</aside>
  </div>`;
  if (focus?.id) {
    const el = document.getElementById(focus.id);
    if (el) { el.focus(); try { if (focus.start != null) el.setSelectionRange(focus.start, focus.start); } catch { /* number inputs */ } }
  }
}

function printSheet() {
  const s = get();
  const p = patient(pid);
  const plan = planOf(pid);
  const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  printHtml(`<div class="sheet"><header class="sheet-head"><div><h1>${esc(s.settings.clinic)}</h1><p>Home exercise plan · ${dateShort(Date.now())}</p></div><p>${esc(s.settings.phone)}</p></header>
  <h2>${esc(p.name)}</h2><p>Physio: ${esc(therapist(p.therapistId)?.name || '')}</p>
  ${plan.message ? `<p class="sheet-msg">${esc(plan.message)}</p>` : ''}
  <table class="sheet-table"><thead><tr><th>Exercise</th><th>How</th><th>Amount</th>${days.map((d) => `<th class="tick">${d}</th>`).join('')}</tr></thead>
  <tbody>${plan.items.map((it) => { const ex = exercise(it.exId) || {}; return `<tr><td><strong>${esc(ex.name)}</strong>${it.note ? `<br>${esc(it.note)}` : ''}</td><td>${esc(ex.how)}</td><td>${it.sets} × ${it.reps}${it.hold ? `, hold ${it.hold} s` : ''}<br>${it.perDay} times a day</td>${days.map(() => '<td class="tick"></td>').join('')}</tr>`; }).join('')}</tbody></table>
  <p class="sheet-foot">Plan set by your physio. Ask them before you change it.</p></div>`);
}

function onClick(e) {
  const b = e.target.closest('button');
  if (!b) return;
  if (b.id === 'print-plan') return printSheet();
  if (b.id === 'save-msg') { setPlanMessage(pid, $('#plan-msg', root).value); draft = null; toast('Message saved'); return; }
  if (b.dataset.area) { area = b.dataset.area; render(); return; }
  if (b.dataset.add) { addPlanItem(pid, b.dataset.add); toast(`${exercise(b.dataset.add)?.name} added to the plan`); return; }
  if (b.dataset.move) { movePlanItem(pid, b.dataset.item, Number(b.dataset.move)); return; }
  if (b.dataset.remove) {
    const plan = planOf(pid);
    const it = plan.items.find((x) => x.id === b.dataset.remove);
    removePlanItem(pid, b.dataset.remove);
    if (it) toast(`${exercise(it.exId)?.name} removed`, { label: 'Undo', fn: () => addPlanItem(pid, it.exId) });
  }
}

function onInput(e) {
  const t = e.target;
  if (t.id === 'lib-q') { q = t.value; render(); return; }
  if (t.id === 'plan-msg') { draft = t.value; return; }
  if (t.dataset.item && t.dataset.key) {
    const key = t.dataset.key;
    if (key === 'note') { updatePlanItem(pid, t.dataset.item, { note: t.value }); return; }
    const v = Math.round(Number(t.value));
    if (t.value === '' || !Number.isFinite(v)) return;
    updatePlanItem(pid, t.dataset.item, { [key]: Math.max(Number(t.min), Math.min(Number(t.max), v)) });
  }
}

function onChange(e) {
  if (e.target.id === 'plan-patient') { location.hash = `#/plan?id=${e.target.value}`; }
}

function onSubmit(e) {
  if (e.target.id !== 'own-form') return;
  e.preventDefault();
  const ex = addExercise({ name: $('#own-name', root).value, area: $('#own-area', root).value, how: $('#own-how', root).value });
  addPlanItem(pid, ex.id);
  toast(`${ex.name} added to the library and the plan`);
}

export default {
  mount(el, params) {
    root = el;
    pid = params.get('id') || 'p1';
    if (!patient(pid)) pid = get().patients[0]?.id;
    draft = null;
    render();
    el.addEventListener('click', onClick);
    el.addEventListener('input', onInput);
    el.addEventListener('change', onChange);
    el.addEventListener('submit', onSubmit);
  },
  update(why) {
    if (!root || document.querySelector('dialog[open]')) return;
    if (why === 'reset') draft = null;
    render();
  },
  unmount() {
    root?.removeEventListener('click', onClick);
    root?.removeEventListener('input', onInput);
    root?.removeEventListener('change', onChange);
    root?.removeEventListener('submit', onSubmit);
    root = null;
  },
};

