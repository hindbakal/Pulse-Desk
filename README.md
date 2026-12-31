# Pulse Desk

[![CI](https://github.com/hindbakal/pulse-desk/actions/workflows/blank.yml/badge.svg)](https://github.com/hindbakal/pulse-desk/actions/workflows/blank.yml)
![Angular](https://img.shields.io/badge/Angular-22-dd0031)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178c6)
![Vitest](https://img.shields.io/badge/tests-Vitest-6e9f18)

Pulse Desk is a phone-first web app for newsroom managers. It shows **how many people are reading right now** and lets editors **approve breaking-news push alerts from their phone**, with stricter rules outside office hours.

This is a **portfolio project**. Readers are simulated and the people are fictional.

*Français plus bas.*

| Live readers | Alerts waiting | History |
|---|---|---|
| ![Live readers](docs/live.png) | ![Alerts waiting](docs/alerts.png) | ![History](docs/history.png) |

## Features

- **Live readers:** the current number, a one-hour chart, the peak, the average and the trend, plus the five most-read stories. It updates every few seconds.
- **Push-alert approvals.** An editor writes the alert (90 characters at most) and picks the audience. It goes out only once it is approved.
- **Approval rules** (Winnipeg time):
  - **Office hours** (Monday to Friday, 08:00 to 20:00): one approval.
  - **After hours and weekends:** two approvals, and one must come from a **chief editor**.
  - **All subscribers:** always two approvals.
  - Nobody can approve their own request, an audience manager can watch but not approve, a request **expires after 30 minutes**, and anyone allowed to decide can stop an alert with a reason.
- **History:** every approved, stopped and expired alert, with who decided and why.
- **Bilingual:** English and French, with numbers and dates in the Canadian format of each language.
- **Demo switch:** "Acting as" changes the signed-in person, so the rules can be tried in one minute.

## How it's built

- **Angular 22** with standalone components, **signals** and the new control flow (`@if`, `@for`), **TypeScript strict** with strict templates.
- **Pure, tested rules:** the approval policy (`src/app/core/policy.ts`) and the audience maths (`src/app/core/audience.ts`) have no Angular code. The time-zone logic uses `Intl`, so it follows Winnipeg time, summer and winter.
- **Replaceable data source:** the live feed is a simulation with a seeded random generator. A real analytics stream could replace `AudienceFeed` without changing the pages.
- **Saved in the browser:** requests and decisions are kept in `localStorage`, so the demo survives a reload.
- **31 unit and component tests** with **Vitest**, a **Prettier** check and a production build run on every push with **GitHub Actions**. Running the workflow by hand publishes a live demo on **GitHub Pages**.

## Run it locally

Requirements: Node.js 22.

```bash
git clone https://github.com/hindbakal/pulse-desk.git
cd pulse-desk
npm install
npm start
```

Open http://localhost:4200. Other commands: `npm test`, `npm run build`, `npm run format`.

## Project structure

```
src/app/core/policy.ts         approval rules, office hours, expiry (pure TypeScript)
src/app/core/audience.ts       reader simulation, summary and sparkline maths (pure TypeScript)
src/app/core/alert-store.ts    requests and decisions with signals, saved in localStorage
src/app/core/audience-feed.ts  live feed service
src/app/core/i18n.ts           English and French strings
src/app/pages/                 Live, Alerts and History pages
```

---

## En français

Pulse Desk est une application web pensée pour le téléphone, destinée aux responsables d’une salle de rédaction. Elle affiche **le nombre de lecteurs en ce moment** et permet d’**approuver les alertes de dernière heure depuis le téléphone**, avec des règles plus strictes hors des heures de bureau.

- Heures de bureau : une approbation. Soir et fin de semaine : deux approbations, dont une d’un rédacteur en chef. Tous les abonnés : toujours deux.
- Personne n’approuve sa propre demande, et une demande expire après 30 minutes.
- Angular 22, signals, TypeScript strict, 31 tests Vitest et intégration continue avec GitHub Actions.

Projet de portfolio : lecteurs simulés et personnes fictives.

![Alertes en français](docs/alerts-fr.png)

## Author

**Hind Bakal**, web and mobile application developer · [hindbakal.github.io](https://hindbakal.github.io) · [GitHub](https://github.com/hindbakal) · [LinkedIn](https://www.linkedin.com/in/hind-bakal-266a9b303)

Licensed under the [MIT License](LICENSE).
