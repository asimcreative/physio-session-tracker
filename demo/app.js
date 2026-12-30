// Router and top bar. Each screen is a view with mount(el, params) and update(why).
import { subscribe, resetDemo } from './store.js';
import { icon } from './icons.js';
import { $, toast } from './ui.js';
import today from './today.js';
import patients from './patients.js';
import patientFile from './patient-file.js';
import plan from './plan.js';
import home from './home.js';
import reports from './reports.js';
import settings from './settings.js';

const NAV = [
  { key: 'today', label: 'Today', icon: 'today', href: '#/today' },
  { key: 'patients', label: 'Patients', icon: 'users', href: '#/patients' },
  { key: 'plan', label: 'Exercise plans', icon: 'plan', href: '#/plan?id=p1' },
  { key: 'home', label: 'Patient phone', icon: 'phone', href: '#/home?patient=p1' },
  { key: 'reports', label: 'Reports', icon: 'chart', href: '#/reports' },
  { key: 'settings', label: 'Settings', icon: 'gear', href: '#/settings' },
];
const ROUTES = {
  today: { view: today, nav: 'today', title: 'Today' },
  patients: { view: patients, nav: 'patients', title: 'Patients' },
  patient: { view: patientFile, nav: 'patients', title: 'Patient file' },
  plan: { view: plan, nav: 'plan', title: 'Exercise plan' },
  home: { view: home, nav: 'home', title: 'Patient phone' },
  reports: { view: reports, nav: 'reports', title: 'Reports' },
  settings: { view: settings, nav: 'settings', title: 'Settings' },
};

let current = null;

function parse() {
  const raw = location.hash.replace(/^#\/?/, '');
  const [path, query] = raw.split('?');
  return { name: ROUTES[path] ? path : 'today', params: new URLSearchParams(query || '') };
}

function topbar(active) {
  return `<header class="topbar">
  <a class="brand" href="#/today"><span class="brand-mark">${icon('logo', 22)}</span><span class="brand-name">Physio Session Tracker</span></a>
  <nav class="nav" aria-label="Screens">${NAV.map((r) => `<a href="${r.href}"${r.key === active ? ' aria-current="page"' : ''}>${icon(r.icon, 18)}<span>${r.label}</span></a>`).join('')}</nav>
  <div class="top-actions"><span class="sample-chip" title="All names, phone numbers and amounts are made up">Sample data</span><button type="button" class="btn-text" id="reset-demo">${icon('reset', 18)}<span>Reset demo</span></button></div>
</header>`;
}

function render() {
  const { name, params } = parse();
  const r = ROUTES[name];
  document.title = `${r.title} | Physio Session Tracker demo`;
  document.body.dataset.screen = name;
  $('#topbar').innerHTML = topbar(r.nav);
  $('#reset-demo').addEventListener('click', () => {
    if (!confirm('Reset the demo? This puts back the sample patients, packages, sessions and plans.')) return;
    resetDemo();
    toast('Sample data restored');
  });
  // On narrow screens the nav scrolls sideways; keep the current screen's link in view.
  const nav = $('.nav');
  const on = nav.querySelector('[aria-current]');
  if (on && nav.scrollWidth > nav.clientWidth) nav.scrollLeft = on.offsetLeft - (nav.clientWidth - on.offsetWidth) / 2;
  document.querySelectorAll('dialog').forEach((d) => d.remove());
  const el = $('#view');
  current?.unmount?.();
  el.innerHTML = '';
  el.className = `view view-${name}`;
  current = r.view;
  current.mount(el, params);
}

window.addEventListener('hashchange', () => { render(); window.scrollTo(0, 0); });
subscribe((why) => current?.update?.(why));
// Screens skip redraws while a dialog is open, so redraw once it closes.
document.addEventListener('dialogclosed', () => current?.update?.('dialog'));
// Refresh waiting times once a minute.
setInterval(() => current?.update?.('tick'), 30000);
render();
