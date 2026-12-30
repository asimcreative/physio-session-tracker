# Physio Session Tracker: free, open-source physiotherapy clinic software for session packages, progress notes and home exercise plans

[![Live demo](https://img.shields.io/badge/live%20demo-open-0b5d63?style=flat-square)](https://asimcreative.github.io/physio-session-tracker/) [![CI](https://github.com/asimcreative/physio-session-tracker/actions/workflows/ci.yml/badge.svg)](https://github.com/asimcreative/physio-session-tracker/actions/workflows/ci.yml) [![License: MIT](https://img.shields.io/badge/license-MIT-blue?style=flat-square)](LICENSE)

Physio Session Tracker is a free, open-source physiotherapy clinic tracker that counts the sessions used and left on each patient's package, keeps a progress note and pain score for every visit, and builds a printable home exercise plan the patient can tick off on their phone. It runs in the browser with sample data, so you can try every screen without creating an account.

[![Watch the demo video](docs/poster.png)](https://asimcreative.github.io/physio-session-tracker/docs/demo.mp4)

**[Watch the demo video](https://asimcreative.github.io/physio-session-tracker/docs/demo.mp4)** · **[Open the live demo](https://asimcreative.github.io/physio-session-tracker/)** · No sign-up, no install. Sample data loads on first visit.

## Try the live demo

| Screen | What it shows | Open |
|---|---|---|
| Today | The day's visits for the front desk and physios: check in, call the patient in by voice, record the session, plus who is running low and who owes money. | [Open](https://asimcreative.github.io/physio-session-tracker/demo/#/today) |
| Patients | Every patient with their package, sessions used and left, balance, last and next visit, with search and filters. | [Open](https://asimcreative.github.io/physio-session-tracker/demo/#/patients) |
| Patient file | Package and payments, a pain chart, every session with treatment and progress notes, booked visits and the home plan. | [Open](https://asimcreative.github.io/physio-session-tracker/demo/#/patient?id=p1) |
| Exercise plan | Build the home exercise plan from a library, set sets, reps, holds and times a day, see what the patient ticked and print the sheet. | [Open](https://asimcreative.github.io/physio-session-tracker/demo/#/plan?id=p1) |
| Patient phone | What the patient sees: sessions left, the next visit, today's exercises to tick off and a daily pain check-in. | [Open](https://asimcreative.github.io/physio-session-tracker/demo/#/home?patient=p1) |
| Reports | Sessions given, money received, packages started, missed visits, sessions by physio and who is due for a new package. | [Open](https://asimcreative.github.io/physio-session-tracker/demo/#/reports) |

Tip: Open the exercise plan and the patient phone screen in two windows of the same browser side by side, then add an exercise or tick one off and watch the other window update within a second.

## Screenshots

**The day's visits: check in, call the patient in and see who is running low**

![The day's visits: check in, call the patient in and see who is running low](docs/screenshots/1-today.png)

**Record pain before and after, the treatment, a progress note and the next visit**

![Record pain before and after, the treatment, a progress note and the next visit](docs/screenshots/2-record-session.png)

**Each patient's package, payments, pain chart and progress notes in one file**

![Each patient's package, payments, pain chart and progress notes in one file](docs/screenshots/3-patient-file.png)

**The patient sees sessions left, the next visit and today's exercises on their phone**

![The patient sees sessions left, the next visit and today's exercises on their phone](docs/screenshots/4-patient-phone.png)

**Build the home exercise plan and see what the patient ticked this week**

![Build the home exercise plan and see what the patient ticked this week](docs/screenshots/5-exercise-plan.png)

**Every patient with sessions used and left, balance due and the next visit**

![Every patient with sessions used and left, balance due and the next visit](docs/screenshots/6-patients.png)

**Sessions given, money received and who is due for a new package**

![Sessions given, money received and who is due for a new package](docs/screenshots/7-reports.png)

**Set your own currency, package prices, physios and treatments**

![Set your own currency, package prices, physios and treatments](docs/screenshots/8-settings.png)

## Features

- **Sessions used and left:** Each saved session comes off the patient's package, so the count of sessions left is always right.
- **Running low list:** Patients with few sessions left show on the Today screen and in Reports, so the desk can offer the next package in time.
- **Day list for the front desk:** Mark patients as arrived or missed, see how long each one has waited and book the next visit.
- **Call patients in by voice:** Call in reads the patient's name and room out loud on the desk computer, with a switch to turn the voice off.
- **Progress notes and pain scores:** Record pain before and after, the treatment given and a note for every session, shown as a timeline and a chart.
- **Home exercise plan:** Pick exercises from a library or add your own, set sets, reps, hold time and times a day, and add a message.
- **Printable exercise sheet:** Print the plan with a tick box for each day of the week, plus a printable session record for each patient.
- **Patient phone view:** Patients see sessions left and the next visit, tick off exercises and send a daily pain check-in.
- **Payments and balances:** Record cash or bank transfer against a package, with part payments and the balance due on every screen.
- **Reports:** Sessions per day, sessions by physio, money received, packages started and missed visits for today, 7 or 30 days.
- **Your own prices:** Set the currency, package names, sessions and prices, physios, rooms and the treatment list in Settings.
- **Live sync:** Screens open in the same browser update each other within a second, with no server.

## How it works

1. Add the patient and start a package, such as 6 or 10 sessions, and record what they paid.
2. On the day, the front desk marks the patient as arrived and taps Call in when the physio is ready.
3. The physio records the session: pain before and after, treatment, a progress note and the next visit. One session comes off the package.
4. The physio builds the home exercise plan and prints the sheet or shares the phone view.
5. The patient ticks off exercises at home and sends a pain check-in, and the physio sees it before the next visit.
6. The owner checks who is running low, who owes money and how many sessions the clinic gave.

## Who it is for

It is for physiotherapy clinics, sports rehab centres and physios who do home visits, who sell sessions in packages and keep track of them on paper or in a spreadsheet. Owners see who is running low on sessions, who still owes money and how many sessions the clinic gave this week. Physios get one place for progress notes, pain scores and the home exercise plan. Developers get small, readable plain JavaScript they can build on for a real clinic.

## Run it on your own computer

It is plain HTML, CSS and JavaScript with no build step and no server code.

1. Download or clone this repository: `git clone https://github.com/asimcreative/physio-session-tracker.git`
2. In the folder, start any static file server, for example `python -m http.server 8000`
3. Open `http://localhost:8000/` in your browser.

To change the sample data, menu or settings, edit `demo/data.js` (clinic, physios, package types and prices, treatments, the exercise library and the sample patients). The look is in `demo/styles.css`.

## What this demo leaves out

This is a demo with no server, so data lives in one browser: the front desk, the physio's tablet and the patient's own phone do not share records. A real setup needs a server and a database for that, plus backups. There are no staff accounts, so anyone with the link can open every screen. There are no online payments; Paid only records cash or a bank transfer the clinic has received. It does not send reminders by SMS or WhatsApp. It is a record-keeping tool only: it does not diagnose, suggest treatment or set exercise amounts, the physio decides those, and pain scores are what the patient reports. Package prices are sample numbers that you replace with your own.

## Need a custom version?

[Aymeetech](https://aymeetech.com) builds this kind of system for real businesses, with a real database, staff accounts, online payments, your own branding and support.

## FAQ

### How do I keep track of physiotherapy session packages?

Sell the patient a package with a set number of sessions. Every time a session is recorded, one comes off that package, and the app shows sessions used, sessions left and any balance due.

### What happens when a patient has no sessions left?

The Today screen and the patient file mark the package as used up. When you record the next session, the form asks you to start a new package first.

### Can patients see their exercise plan on their phone?

Yes. The patient phone screen shows today's exercises, sessions left and the next visit. In this demo it works in the same browser only; a real setup needs a server so the patient's own phone gets the plan.

### Can I print a home exercise sheet?

Yes. The exercise plan screen has a Print sheet button. It prints the exercises, the amounts, your message and a tick box for each day of the week.

### Does it diagnose patients or suggest treatment?

No. It is a record-keeping tool. The physio decides the treatment and the exercises, and pain scores are what the patient reports.

### Is Physio Session Tracker free?

Yes. It is open source under the MIT license. You can use it, change it and use it for clients.

### Where is the data stored?

In your own browser (localStorage). Nothing is sent to a server, so the demo works offline, but data on one device is not shared with another device.

### Can I use it for a real business?

Use it to try the idea, show a client or start your own version. A real business usually needs a database, staff accounts and backups, which this demo leaves out on purpose.

### Can I get a custom version?

Yes. [Aymeetech](https://aymeetech.com) builds custom versions with a real database, staff accounts, online payments and your branding.

## Contributing

Bug reports and pull requests are welcome. See [CONTRIBUTING.md](CONTRIBUTING.md). Run `npm test` before you open a pull request.

## License

MIT. Made by [Muhammad Asim Saleem](https://www.asimsaleem.dev). More free projects: [asimcreative.github.io](https://asimcreative.github.io/).
