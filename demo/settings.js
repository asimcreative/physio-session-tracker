// Settings: clinic details, currency, package types and prices, physios and the treatment list.
import { get, saveSettings, savePackageType, removePackageType, saveTherapist, setTreatments } from './store.js';
import { esc, money, toast, keepFocus, $ } from './ui.js';
import { icon } from './icons.js';

let root = null;

function render() {
  const s = get();
  const used = new Set(s.packages.map((k) => k.typeId));
  root.innerHTML = `
  <div class="page-head"><div><h1>Settings</h1><p class="muted">Changes apply on every screen at once. Packages already sold keep the price and sessions they were sold with.</p></div></div>
  <div class="settings-grid"><div class="col-main settings-left">
    <section class="card" aria-labelledby="c-h">
      <div class="card-head"><h2 id="c-h">Clinic</h2></div>
      <form id="clinic-form" class="form">
        <label class="field"><span>Clinic name</span><input id="c-name" value="${esc(s.settings.clinic)}" required></label>
        <label class="field"><span>Clinic phone (shown to patients)</span><input id="c-phone" value="${esc(s.settings.phone)}" inputmode="tel"></label>
        <div class="grid-2"><label class="field"><span>Currency</span><input id="c-cur" value="${esc(s.settings.currency)}" maxlength="5" required></label>
        <label class="field"><span>Warn when sessions left are</span><input id="c-low" type="number" min="0" max="5" value="${s.settings.lowAt}"></label></div>
        <label class="field"><span>Session length (minutes)</span><input id="c-mins" type="number" min="15" max="120" step="5" value="${s.settings.sessionMins}"></label>
        <button type="submit" class="btn btn-primary" id="save-clinic">${icon('check', 18)} Save clinic details</button>
      </form>
    </section>
    <section class="card" aria-labelledby="t-h">
      <div class="card-head"><h2 id="t-h">Physios</h2></div>
      <ul class="edit-list">${s.therapists.map((t) => `<li data-ther="${t.id}"><label class="field"><span class="sr-only">Name</span><input id="th-${t.id}-name" data-tf="name" value="${esc(t.name)}"></label><label class="field"><span class="sr-only">Room</span><input id="th-${t.id}-room" data-tf="room" value="${esc(t.room)}"></label></li>`).join('')}</ul>
      <form id="ther-form" class="inline-form">
        <label class="field"><span>New physio</span><input id="th-name" placeholder="Name" required></label>
        <label class="field"><span>Room</span><input id="th-room" value="Room ${s.therapists.length + 1}"></label>
        <button type="submit" class="btn">${icon('plus', 18)} Add</button>
      </form>
    </section>
  </div><div class="col-main">
    <section class="card" aria-labelledby="k-h">
      <div class="card-head"><h2 id="k-h">Packages and prices</h2></div>
      <p class="muted small card-note">These are sample prices. Enter your own.</p>
      <div class="table-wrap"><table class="table edit-table"><thead><tr><th scope="col">Package name</th><th scope="col">Sessions</th><th scope="col">Price (${esc(s.settings.currency)})</th><th scope="col" class="num">Per session</th><th scope="col"><span class="sr-only">Remove</span></th></tr></thead>
      <tbody>${s.packageTypes.map((t) => `<tr data-type="${t.id}">
        <td><label><span class="sr-only">Name</span><input id="pt-${t.id}-name" data-f="name" value="${esc(t.name)}"></label></td>
        <td><label><span class="sr-only">Sessions</span><input id="pt-${t.id}-sessions" data-f="sessions" type="number" min="1" max="60" value="${t.sessions}"></label></td>
        <td><label><span class="sr-only">Price</span><input id="pt-${t.id}-price" data-f="price" type="number" min="0" step="500" value="${t.price}"></label></td>
        <td class="num">${money(t.price / t.sessions)}</td>
        <td>${used.has(t.id) ? '<span class="muted small">In use</span>' : `<button type="button" class="icon-btn danger" data-del-type="${t.id}" aria-label="Remove ${esc(t.name)}">${icon('trash', 18)}</button>`}</td></tr>`).join('')}</tbody></table></div>
      <form id="type-form" class="inline-form">
        <label class="field"><span>New package</span><input id="t-name" placeholder="For example 12-session pack" required></label>
        <label class="field"><span>Sessions</span><input id="t-sessions" type="number" min="1" max="60" value="12" required></label>
        <label class="field"><span>Price</span><input id="t-price" type="number" min="0" step="500" required></label>
        <button type="submit" class="btn">${icon('plus', 18)} Add</button>
      </form>
    </section>
    <section class="card" aria-labelledby="tr-h">
      <div class="card-head"><h2 id="tr-h">Treatments on the session form</h2></div>
      <div class="tags tags-edit">${s.treatments.map((t, i) => `<span class="tag">${esc(t)}<button type="button" data-del-tr="${i}" aria-label="Remove ${esc(t)}">${icon('x', 14)}</button></span>`).join('')}</div>
      <form id="tr-form" class="inline-form"><label class="field"><span>Add a treatment</span><input id="tr-name" placeholder="For example Hydrotherapy" required></label><button type="submit" class="btn">${icon('plus', 18)} Add</button></form>
    </section>
  </div></div>`;
}

function onSubmit(e) {
  e.preventDefault();
  const id = e.target.id;
  if (id === 'clinic-form') {
    saveSettings({ clinic: $('#c-name', root).value.trim(), phone: $('#c-phone', root).value.trim(), currency: $('#c-cur', root).value.trim() || 'Rs', lowAt: Math.max(0, Number($('#c-low', root).value) || 0), sessionMins: Number($('#c-mins', root).value) || 45 });
    toast('Clinic details saved');
  }
  if (id === 'type-form') {
    savePackageType({ name: $('#t-name', root).value.trim(), sessions: Math.max(1, Number($('#t-sessions', root).value) || 1), price: Math.max(0, Number($('#t-price', root).value) || 0) });
    toast('Package added');
  }
  if (id === 'ther-form') { saveTherapist({ name: $('#th-name', root).value.trim(), room: $('#th-room', root).value.trim() }); toast('Physio added'); }
  if (id === 'tr-form') {
    const v = $('#tr-name', root).value.trim();
    if (v && !get().treatments.includes(v)) { setTreatments([...get().treatments, v]); toast(`${v} added`); }
  }
}

function onChange(e) {
  const t = e.target;
  const row = t.closest('[data-type]');
  if (row && t.dataset.f) {
    const v = t.dataset.f === 'name' ? t.value.trim() : Math.max(t.dataset.f === 'sessions' ? 1 : 0, Number(t.value) || 0);
    savePackageType({ id: row.dataset.type, [t.dataset.f]: v });
    toast('Package saved');
  }
  const th = t.closest('[data-ther]');
  if (th && t.dataset.tf) { saveTherapist({ id: th.dataset.ther, [t.dataset.tf]: t.value.trim() }); toast('Physio saved'); }
}

function onClick(e) {
  const b = e.target.closest('button');
  if (!b) return;
  if (b.dataset.delType) { removePackageType(b.dataset.delType); toast('Package removed'); }
  if (b.dataset.delTr) { const list = get().treatments.slice(); list.splice(Number(b.dataset.delTr), 1); setTreatments(list); }
}

export default {
  mount(el) { root = el; render(); el.addEventListener('submit', onSubmit); el.addEventListener('change', onChange); el.addEventListener('click', onClick); },
  update() { if (root) keepFocus(root, render); },
  unmount() { root?.removeEventListener('submit', onSubmit); root?.removeEventListener('change', onChange); root?.removeEventListener('click', onClick); root = null; },
};

