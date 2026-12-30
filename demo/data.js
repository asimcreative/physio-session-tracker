// Sample data for the demo. Every name, phone number and amount here is made up.
// Change the clinic, prices, physios, treatments and the exercise library here, or in the Settings screen.

export const VERSION = 1;
const DAY = 86400000;

// A time on a day relative to today, for example at(3, 12, 45) is 3 days ago at 12:45.
export function at(daysAgo, h, m = 0) {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  d.setHours(h, m, 0, 0);
  return d.getTime();
}

export const dayKey = (ts) => {
  const d = new Date(ts);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

export const AREAS = ['Back', 'Neck', 'Shoulder', 'Elbow', 'Hip', 'Knee', 'Ankle', 'Foot'];

// Short movement descriptions for the printed sheet. The physio chooses sets, reps and holds.
export const LIBRARY = [
  { id: 'pelvic-tilt', area: 'Back', name: 'Pelvic tilt', how: 'Lie on your back with knees bent. Flatten your lower back into the floor, hold, then relax.' },
  { id: 'bridge', area: 'Back', name: 'Bridge', how: 'Lie on your back with knees bent. Lift your hips until your body makes a straight line, hold, then lower slowly.' },
  { id: 'knee-chest', area: 'Back', name: 'Knee to chest', how: 'Lie on your back. Pull one knee gently toward your chest, hold, then change sides.' },
  { id: 'cat-camel', area: 'Back', name: 'Cat and camel', how: 'On hands and knees, round your back up, then let it dip gently. Move slowly.' },
  { id: 'bird-dog', area: 'Back', name: 'Bird dog', how: 'On hands and knees, reach one arm forward and the other leg back, hold, then change sides.' },
  { id: 'chin-tuck', area: 'Neck', name: 'Chin tuck', how: 'Sit tall. Slide your chin straight back without tipping your head, hold, then relax.' },
  { id: 'neck-side', area: 'Neck', name: 'Neck side bend', how: 'Sit tall. Tilt one ear toward your shoulder, hold, then change sides.' },
  { id: 'shoulder-roll', area: 'Neck', name: 'Shoulder rolls', how: 'Sit tall. Roll both shoulders up, back and down in a slow circle.' },
  { id: 'pendulum', area: 'Shoulder', name: 'Pendulum swing', how: 'Lean on a table with your good arm. Let the other arm hang and swing it in small circles.' },
  { id: 'wall-walk', area: 'Shoulder', name: 'Finger wall walk', how: 'Face a wall. Walk your fingers up the wall as far as is comfortable, then walk them back down.' },
  { id: 'towel-stretch', area: 'Shoulder', name: 'Towel stretch behind back', how: 'Hold a towel behind your back with both hands. Pull it gently upward with the top hand.' },
  { id: 'wrist-lift', area: 'Elbow', name: 'Wrist lift with a bottle', how: 'Rest your forearm on a table, palm down. Lift a small water bottle by bending the wrist up, then lower slowly.' },
  { id: 'forearm-stretch', area: 'Elbow', name: 'Forearm stretch', how: 'Hold your arm out straight, palm down. Use the other hand to bend the wrist down gently.' },
  { id: 'clam', area: 'Hip', name: 'Clam', how: 'Lie on your side with knees bent. Lift the top knee while your feet stay together, then lower.' },
  { id: 'side-leg', area: 'Hip', name: 'Side leg raise', how: 'Lie on your side. Lift the top leg a little, keeping it straight, then lower slowly.' },
  { id: 'quad-set', area: 'Knee', name: 'Quad set', how: 'Sit with your leg straight. Tighten the front thigh to press the back of the knee down, hold, then relax.' },
  { id: 'slr', area: 'Knee', name: 'Straight leg raise', how: 'Lie on your back with one knee bent. Lift the straight leg to the height of the other knee, then lower slowly.' },
  { id: 'heel-slide', area: 'Knee', name: 'Heel slide', how: 'Lie on your back. Slide your heel toward you to bend the knee, then slide it back out.' },
  { id: 'sit-stand', area: 'Knee', name: 'Sit to stand', how: 'Sit on a firm chair. Stand up without using your hands, then sit down slowly.' },
  { id: 'mini-squat', area: 'Knee', name: 'Mini squat', how: 'Hold a counter. Bend your knees a little with your back straight, then stand up.' },
  { id: 'ankle-alpha', area: 'Ankle', name: 'Ankle alphabet', how: 'Sit and lift your foot. Draw the letters A to Z in the air with your big toe.' },
  { id: 'calf-raise', area: 'Ankle', name: 'Calf raise', how: 'Hold a counter. Rise up on your toes, hold, then lower slowly.' },
  { id: 'one-leg', area: 'Ankle', name: 'Single leg balance', how: 'Hold a counter. Stand on one leg and stay steady, then change sides.' },
  { id: 'towel-scrunch', area: 'Foot', name: 'Towel scrunch', how: 'Sit with a small towel under your foot. Pull the towel toward you with your toes.' },
  { id: 'calf-wall', area: 'Foot', name: 'Calf stretch at a wall', how: 'Hands on a wall, one leg back with the heel down. Lean forward until you feel a stretch in the calf.' },
];

const THERAPISTS = [
  { id: 't1', name: 'Dr. Sana Malik', room: 'Room 1' },
  { id: 't2', name: 'Dr. Hamza Qureshi', room: 'Room 2' },
];

const PACKAGE_TYPES = [
  { id: 'single', name: 'Single session', sessions: 1, price: 3000 },
  { id: 'pack6', name: '6-session pack', sessions: 6, price: 16000 },
  { id: 'pack10', name: '10-session pack', sessions: 10, price: 25000 },
  { id: 'home5', name: 'Home visit pack', sessions: 5, price: 20000 },
];

const TREATMENTS = ['Exercise therapy', 'Manual therapy', 'Stretching', 'Heat pack', 'Cold pack', 'TENS', 'Ultrasound', 'Taping', 'Gait training', 'Balance training'];

// One row per patient: package, the days (ago) of the sessions already used, pain at the first and last visit,
// payments as [amount, method, daysAgo], and the visit time.
const PATIENTS = [
  { id: 'p1', name: 'Ayesha Khan', age: 34, sex: 'F', reason: 'Lower back pain from long hours at a desk', t: 't1', pkg: 'pack10', days: [14, 11, 7, 4], pain: [7, 5], pay: [[25000, 'bank', 14]], time: [12, 45], tr: ['Manual therapy', 'Exercise therapy', 'Heat pack'],
    plan: [['pelvic-tilt', 2, 10, 5, 2], ['bridge', 2, 10, 3, 2], ['knee-chest', 1, 5, 20, 2], ['cat-camel', 1, 10, 0, 1]], msg: 'Please do these twice a day, morning and evening. Bring this sheet to your next visit.' },
  { id: 'p2', name: 'Bilal Ahmed', age: 41, sex: 'M', reason: 'Right knee, rehab after ACL surgery', t: 't2', pkg: 'pack10', days: [24, 21, 18, 15, 12, 9, 6, 3], pain: [6, 3], pay: [[12000, 'cash', 24], [6000, 'cash', 6]], time: [12, 0], tr: ['Exercise therapy', 'Balance training', 'Cold pack'],
    plan: [['quad-set', 3, 10, 5, 3], ['slr', 3, 10, 0, 2], ['heel-slide', 2, 15, 0, 2], ['mini-squat', 2, 10, 0, 1]], msg: 'Bring your knee brace and these notes to the next visit.' },
  { id: 'p3', name: 'Fatima Noor', age: 58, sex: 'F', reason: 'Left shoulder stiffness, hard to reach up', t: 't1', pkg: 'pack6', days: [12, 9, 6, 3, 0], pain: [7, 4], pay: [[16000, 'bank', 12]], time: [9, 0], tr: ['Manual therapy', 'Stretching', 'Heat pack'],
    plan: [['pendulum', 1, 20, 0, 3], ['wall-walk', 2, 8, 0, 2], ['towel-stretch', 1, 5, 15, 2]], msg: 'Move slowly and stay in a comfortable range. We will check your reach again next visit.' },
  { id: 'p4', name: 'Usman Tariq', age: 27, sex: 'M', reason: 'Right ankle sprain while playing football', t: 't2', pkg: 'pack6', days: [3, 0], pain: [6, 5], pay: [[8000, 'cash', 3], [8000, 'cash', 0]], time: [9, 45], tr: ['Taping', 'Exercise therapy', 'Cold pack'],
    plan: [['ankle-alpha', 2, 1, 0, 2], ['calf-raise', 2, 12, 2, 2], ['one-leg', 3, 1, 30, 2]], msg: 'Keep the tape on until tomorrow evening. No football until we clear you.' },
  { id: 'p5', name: 'Zainab Raza', age: 46, sex: 'F', reason: 'Neck and upper back pain', t: 't1', pkg: 'pack6', days: [20, 17, 14, 10, 7, 4], pain: [6, 2], pay: [[16000, 'cash', 20]], time: [15, 30], tr: ['Manual therapy', 'TENS', 'Exercise therapy'],
    plan: [['chin-tuck', 2, 10, 5, 3], ['neck-side', 1, 5, 15, 2], ['shoulder-roll', 1, 10, 0, 3]], msg: 'Take a short break from the screen every hour and do the chin tucks.' },
  { id: 'p6', name: 'Hassan Ali', age: 63, sex: 'M', reason: 'Left hip replacement rehab, home visits', t: 't2', pkg: 'home5', days: [9, 6, 2], pain: [5, 3], pay: [[5000, 'cash', 9], [5000, 'cash', 2]], time: [14, 0], tr: ['Gait training', 'Exercise therapy', 'Balance training'], home: true,
    plan: [['sit-stand', 2, 8, 0, 2], ['side-leg', 2, 10, 0, 2], ['heel-slide', 2, 10, 0, 2]], msg: 'Use the walker for every walk outside the house for now.' },
  { id: 'p7', name: 'Maryam Siddiqui', age: 30, sex: 'F', reason: 'Right elbow pain when lifting', t: 't1', pkg: 'pack6', days: [5], pain: [5, 5], pay: [], time: [14, 45], tr: ['Ultrasound', 'Exercise therapy'],
    plan: [['wrist-lift', 3, 12, 0, 1], ['forearm-stretch', 1, 3, 30, 3]], msg: 'Start the wrist lifts with a half full bottle.' },
  { id: 'p8', name: 'Imran Shah', age: 52, sex: 'M', reason: 'Lower back pain after lifting', t: 't2', pkg: 'pack10', days: [70, 66, 63, 59, 56, 52, 49, 45, 42, 38], pain: [8, 1], pay: [[25000, 'bank', 70]], time: [17, 0], tr: ['Manual therapy', 'Exercise therapy'], discharged: 38,
    plan: [['bird-dog', 2, 10, 5, 1], ['bridge', 2, 12, 3, 1]], msg: 'Keep up the home plan three times a week.' },
  { id: 'p9', name: 'Sadia Iqbal', age: 38, sex: 'F', reason: 'Heel pain with the first steps in the morning', t: 't2', pkg: 'pack6', days: [10, 7, 4], pain: [6, 4], pay: [[16000, 'bank', 10]], time: [11, 15], tr: ['Stretching', 'Taping', 'Ultrasound'],
    plan: [['calf-wall', 3, 1, 30, 2], ['towel-scrunch', 2, 15, 0, 2], ['calf-raise', 2, 10, 2, 1]], msg: 'Do the calf stretch before you get out of bed.' },
  { id: 'p10', name: 'Kamran Javed', age: 45, sex: 'M', reason: 'Pain in both knees on stairs', t: 't1', pkg: 'pack10', days: [16, 13, 10, 7, 3, 0], pain: [6, 3], pay: [[15000, 'bank', 16], [10000, 'bank', 3]], time: [10, 30], tr: ['Exercise therapy', 'Heat pack', 'Manual therapy'],
    plan: [['quad-set', 2, 10, 5, 2], ['sit-stand', 2, 10, 0, 2], ['mini-squat', 2, 10, 0, 1]], msg: 'Take the stairs one step at a time for this week.' },
  { id: 'p11', name: 'Nida Hussain', age: 29, sex: 'F', reason: 'Pain between the shoulder blades', t: 't1', pkg: null, days: [], pain: [6, 6], pay: [], time: [16, 15], tr: [], plan: [], msg: '' },
];

const NOTES = [
  'Moving better than last time. Progressed the home plan.',
  'Some soreness after the last visit, eased off the load.',
  'Good effort today. Reviewed form for each exercise.',
  'Range of movement better. Patient doing the plan most days.',
  'First visit. Took history, checked movement and taught the home plan.',
];

// Today's list. The status is fixed so the demo looks the same at any hour.
const TODAY = [
  ['p3', 'done'], ['p4', 'done'], ['p10', 'done'], ['p9', 'missed'], ['p2', 'arrived'],
  ['p1', 'booked'], ['p6', 'booked'], ['p7', 'booked'], ['p5', 'booked'], ['p11', 'booked'],
];

export function sampleState() {
  const now = Date.now();
  const patients = [];
  const packages = [];
  const visits = [];
  const appointments = [];
  const plans = {};
  const done = {};
  const checkins = [];
  let n = 1;
  const id = (p) => `${p}${n++}`;

  for (const s of PATIENTS) {
    const first = s.days.length ? s.days[0] : 0;
    patients.push({ id: s.id, name: s.name, phone: `0300-00000${String(Number(s.id.slice(1))).padStart(2, '0')}`, age: s.age, sex: s.sex, reason: s.reason, therapistId: s.t, homeVisit: !!s.home, since: at(first + 2, 10), discharged: s.discharged ? at(s.discharged, 18) : null });
    if (s.pkg) {
      const type = PACKAGE_TYPES.find((p) => p.id === s.pkg);
      const pk = { id: id('k'), patientId: s.id, typeId: type.id, name: type.name, sessions: type.sessions, price: type.price, startedAt: at(first, s.time[0], s.time[1] - 5), payments: s.pay.map(([amount, method, d]) => ({ id: id('y'), amount, method, at: at(d, s.time[0], s.time[1] + 50) })) };
      packages.push(pk);
      s.days.forEach((d, i) => {
        const steps = Math.max(1, s.days.length - 1);
        const before = Math.round(s.pain[0] + ((s.pain[1] - s.pain[0]) * i) / steps);
        const v = { id: id('v'), patientId: s.id, packageId: pk.id, therapistId: s.t, at: at(d, s.time[0], s.time[1] + 45), painBefore: before, painAfter: Math.max(0, before - (i % 3 === 1 ? 1 : 2)), treatments: s.tr.slice(0, 2 + (i % 2)), note: i === 0 ? NOTES[4] : NOTES[i % 4] };
        visits.push(v);
        if (d === 0) appointments.push({ id: id('a'), patientId: s.id, therapistId: s.t, at: at(0, s.time[0], s.time[1]), status: 'done', visitId: v.id, arrivedAt: at(0, s.time[0], s.time[1] - 8) });
      });
    }
    if (s.plan.length) {
      plans[s.id] = { items: s.plan.map(([exId, sets, reps, hold, perDay]) => ({ id: id('e'), exId, sets, reps, hold, perDay, note: '' })), message: s.msg, updatedAt: at(s.days[s.days.length - 1] ?? 0, s.time[0] + 1) };
    }
  }

  for (const [pid, status] of TODAY) {
    if (status === 'done') continue;
    const s = PATIENTS.find((p) => p.id === pid);
    const a = { id: id('a'), patientId: pid, therapistId: s.t, at: at(0, s.time[0], s.time[1]), status };
    if (status === 'arrived') a.arrivedAt = now - 7 * 60000;
    appointments.push(a);
  }
  // Next visits already booked, and a missed one last week.
  [['p1', -3], ['p2', -2], ['p3', -3], ['p4', -2], ['p10', -4], ['p9', -1], ['p6', -3], ['p7', -4]].forEach(([pid, d]) => {
    const s = PATIENTS.find((p) => p.id === pid);
    appointments.push({ id: id('a'), patientId: pid, therapistId: s.t, at: at(d, s.time[0], s.time[1]), status: 'booked' });
  });
  appointments.push({ id: id('a'), patientId: 'p7', therapistId: 't1', at: at(2, 11, 0), status: 'missed' });

  // Exercises the patients ticked on their phone in the last week.
  const pattern = [1, 1, 0, 1, 1, 1, 0];
  for (const s of PATIENTS.filter((p) => p.plan.length && !p.discharged)) {
    const seed = Number(s.id.slice(1));
    for (let d = 1; d <= 6; d++) {
      if (!pattern[(d + seed) % 7]) continue;
      const key = `${s.id}|${dayKey(at(d, 9))}`;
      done[key] = {};
      plans[s.id].items.forEach((it, i) => { done[key][it.id] = (d + i + seed) % 4 === 0 ? Math.max(0, it.perDay - 1) : it.perDay; });
    }
  }
  checkins.push({ id: id('c'), patientId: 'p1', score: 6, at: at(2, 21, 10) }, { id: id('c'), patientId: 'p1', score: 5, at: at(1, 20, 40) }, { id: id('c'), patientId: 'p2', score: 4, at: at(1, 22, 5) });

  return {
    version: VERSION,
    settings: { clinic: 'Sukoon Physio Clinic', phone: '0300-0000100', currency: 'Rs', lowAt: 2, sessionMins: 45 },
    therapists: THERAPISTS.map((t) => ({ ...t })),
    packageTypes: PACKAGE_TYPES.map((p) => ({ ...p })),
    treatments: [...TREATMENTS],
    library: LIBRARY.map((e) => ({ ...e })),
    patients, packages, visits, appointments, plans, done, checkins,
    seededAt: now,
  };
}

export { DAY };
