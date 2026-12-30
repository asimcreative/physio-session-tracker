// Reports: sessions given, money received, packages sold, missed visits and who needs a new package.
import { get, patient, summary, balanceOf } from './store.js';
import { dayKey } from './data.js';
import { esc, money, num, dateShort, dateWeek, when, avatar, plural } from './ui.js';
import { icon } from './icons.js';

let root = null;
let range = 'week';
const RANGES = [['today', 'Today', 1], ['week', 'Last 7 days', 7], ['month', 'Last 30 days', 30]];

function startOf(days) { const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - (days - 1)); return d.getTime(); }

function bars(days, from, visits) {
  const s = get();
  if (days === 1) {
    // Today: sessions per physio.
    const rows = s.therapists.map((t) => [t.name, visits.filter((v) => v.therapistId === t.id).length]);
    const max = Math.max(1, ...rows.map((r) => r[1]));
    return `<div class="hbars">${rows.map(([l, n]) => `<div class="hbar"><span class="hbar-l">${esc(l)}</span><span class="hbar-t"><span style="width:${((n / max) * 100).toFixed(1)}%"></span></span><strong>${n}</strong></div>`).join('')}</div>`;
  }
  const cols = Array.from({ length: days }, (_, i) => {
    const d = new Date(from); d.setDate(d.getDate() + i);
    const key = dayKey(d.getTime());
    return { ts: d.getTime(), n: visits.filter((v) => dayKey(v.at) === key).length };
  });
  const max = Math.max(1, ...cols.map((c) => c.n));
  const step = days > 7 ? 5 : 1;
  return `<div class="vbars vbars-${days}" role="img" aria-label="Sessions per day">${cols.map((c, i) => `<div class="vbar" title="${dateWeek(c.ts)}: ${plural(c.n, 'session')}"><span class="vbar-n">${c.n || ''}</span><span class="vbar-b" style="height:${((c.n / max) * 78).toFixed(1)}%"></span><span class="vbar-l">${i % step === 0 || i === days - 1 ? (days > 7 ? dateShort(c.ts) : new Date(c.ts).toLocaleDateString('en-GB', { weekday: 'short' })) : ''}</span></div>`).join('')}</div>`;
}

function render() {
  const s = get();
  const [, label, days] = RANGES.find((r) => r[0] === range);
  const from = startOf(days);
  const visits = s.visits.filter((v) => v.at >= from);
  const payments = s.packages.flatMap((k) => k.payments.map((y) => ({ ...y, k }))).filter((y) => y.at >= from).sort((a, b) => b.at - a.at);
  const received = payments.reduce((n, y) => n + y.amount, 0);
  const cash = payments.filter((y) => y.method === 'cash').reduce((n, y) => n + y.amount, 0);
  const sold = s.packages.filter((k) => k.startedAt >= from);
  const missed = s.appointments.filter((a) => a.status === 'missed' && a.at >= from).length;
  const seen = new Set(visits.map((v) => v.patientId)).size;
  const due = s.packages.reduce((n, k) => n + balanceOf(k), 0);
  const prepaid = s.patients.filter((p) => !p.discharged).reduce((n, p) => n + summary(p.id).left, 0);
  const renew = s.patients.map((p) => summary(p.id)).filter((x) => x.status === 'low' || x.status === 'finished').sort((a, b) => a.left - b.left);
  const byType = s.packageTypes.map((t) => { const list = sold.filter((k) => k.typeId === t.id); return { t, n: list.length, value: list.reduce((n, k) => n + k.price, 0) }; }).filter((x) => x.n);
  const perT = s.therapists.map((t) => ({ t, n: visits.filter((v) => v.therapistId === t.id).length, pts: new Set(visits.filter((v) => v.therapistId === t.id).map((v) => v.patientId)).size }));
  const kpis = [
    ['Sessions given', num(visits.length), `${plural(seen, 'patient')} seen`],
    ['Money received', money(received), `${money(cash)} cash, ${money(received - cash)} bank`],
    ['Packages started', num(sold.length), `${money(sold.reduce((n, k) => n + k.price, 0))} in package value`],
    ['Missed visits', num(missed), label.toLowerCase()],
    ['Balance due', money(due), 'all patients, any date'],
    ['Prepaid sessions', num(prepaid), 'still to give'],
  ];
  root.innerHTML = `
  <div class="page-head">
    <div><h1>Reports</h1><p class="muted">${esc(s.settings.clinic)} · ${label}${days > 1 ? `, ${dateShort(from)} to ${dateShort(Date.now())}` : ''}</p></div>
    <div class="head-actions"><div class="seg seg-btns" role="group" aria-label="Date range">${RANGES.map(([k, l]) => `<button type="button" data-range="${k}" aria-pressed="${range === k}">${l}</button>`).join('')}</div>
    <button type="button" class="btn btn-quiet" id="print-report">${icon('print', 18)} Print</button></div>
  </div>
  <div class="kpis kpis-6">${kpis.map(([l, v, sub]) => `<div class="kpi"><span class="kpi-label">${l}</span><span class="kpi-num">${v}</span><span class="kpi-sub">${sub}</span></div>`).join('')}</div>
  <div class="report-grid">
    <section class="card span-2" aria-labelledby="r-bars"><div class="card-head"><h2 id="r-bars">${days === 1 ? 'Sessions by physio today' : 'Sessions per day'}</h2></div>${bars(days, from, visits)}</section>
    <section class="card" aria-labelledby="r-t"><div class="card-head"><h2 id="r-t">By physio</h2></div>
      <table class="table compact"><thead><tr><th scope="col">Physio</th><th scope="col" class="num">Sessions</th><th scope="col" class="num">Patients</th></tr></thead><tbody>${perT.map((x) => `<tr><td>${esc(x.t.name)}</td><td class="num">${x.n}</td><td class="num">${x.pts}</td></tr>`).join('')}</tbody></table>
      <h3 class="sub-h">Packages started</h3>
      ${byType.length ? `<table class="table compact"><tbody>${byType.map((x) => `<tr><td>${esc(x.t.name)}</td><td class="num">${x.n}</td><td class="num">${money(x.value)}</td></tr>`).join('')}</tbody></table>` : '<p class="muted small">No new packages in this range.</p>'}
    </section>
    <section class="card" aria-labelledby="r-pay"><div class="card-head"><h2 id="r-pay">Payments received <span class="count">${payments.length}</span></h2><strong>${money(received)}</strong></div>
      ${payments.length ? `<ul class="pay-list">${payments.map((y) => `<li><span>${dateShort(y.at)}</span><span class="grow">${esc(patient(y.k.patientId)?.name || '')}<span class="muted small"> · ${y.method === 'bank' ? 'Bank transfer' : 'Cash'}</span></span><strong>${money(y.amount)}</strong></li>`).join('')}</ul>` : '<p class="muted small">No payments in this range.</p>'}
    </section>
    <section class="card span-2" aria-labelledby="r-renew"><div class="card-head"><h2 id="r-renew">Due for a new package <span class="count">${renew.length}</span></h2></div>
      ${renew.length ? `<ul class="renew">${renew.map((x) => `<li><a href="#/patient?id=${x.p.id}">${avatar(x.p.name, 'sm')}<span class="grow"><strong>${esc(x.p.name)}</strong><span class="muted small">${esc(x.pkg.name)} · ${x.left ? `${x.left} left` : 'all used'} · ${x.next ? 'next ' + when(x.next.at) : 'no visit booked'}</span></span>${icon('chevron', 16)}</a></li>`).join('')}</ul>` : '<p class="muted small">Nobody is running low.</p>'}
    </section>
  </div>`;
}

function onClick(e) {
  const b = e.target.closest('button');
  if (b?.dataset.range) { range = b.dataset.range; render(); }
  if (b?.id === 'print-report') window.print();
}

export default {
  mount(el) { root = el; render(); el.addEventListener('click', onClick); },
  update() { if (root) render(); },
  unmount() { root?.removeEventListener('click', onClick); root = null; },
};

