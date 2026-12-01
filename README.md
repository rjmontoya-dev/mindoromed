# Mindoro Medical Center-Calapan: website and admin (concept preview)

A presentation build of a new website and staff system for Mindoro Medical Center-Calapan (MMCC). It is not the hospital's official site; it is hidden from search engines and labelled "Concept preview".

## Run it

```bash
npm install
npm run dev
```

Open http://localhost:3000 for the public site and http://localhost:3000/admin for the staff side (use the one-click demo buttons on the sign-in page).

The first run creates the database `data/mmcc.db` (SQLite, built into Node 22, nothing to install) from the sample data in `src/lib/seed.ts` and `src/lib/hospital/seed.ts`. Submissions and uploaded CVs are stored under `data/`, which git ignores. **Admin → Demo tools** can reset the sample data or remove it in one step.

Copy `.env.example` to `.env.local` to change settings. With `ANTHROPIC_API_KEY` set, the chatbot and agents use Claude; without it they run on built-in rules, so the demo works offline.

## What is real and what is sample

Real (from MMCC's public pages): name, address, phone numbers, email, Facebook page, "always open", the HMO department, the Pacific Cross and Medocare listings, the March 2024 blessing and inauguration, and the First Friday Mass post.

Sample (tagged `sample: true`, shown with a "Sample" tag on screen): all 40 patients and their visits, bills and payments, the 47 beds, the price list, doctors and schedules, departments' hours and coverage, packages, patient stories, most news posts, jobs, feedback, appointments and other HMO names. Doctors use illustrated avatars on purpose, so no real person's photo is passed off as an MMCC doctor.

## How it is built

- Next.js 16 (App Router), React 19, Tailwind CSS 4, TypeScript.
- **3D logo**: Three.js (`src/components/three/logoScene.ts`). The opening loader assembles the logo petal by petal; the hero shows it floating and following the pointer. Phones with Save-Data, low memory or reduced motion get a flat animated SVG instead.
- **Data**: one SQLite database. Website content is a JSON document (`src/lib/db.ts`); patients, visits, beds, charges, HMO approvals, payments and promissory notes are proper tables (`src/lib/sqlite.ts`, `src/lib/hospital/`). Money is stored in whole centavos; hospital, visit and receipt numbers come from counters that never repeat or skip; every multi-table change runs in one transaction. Moving to PostgreSQL for the hosted version means porting `sqlite.ts` and `hospital/store.ts`.
- **Hospital system** (`/admin`): patient registration with duplicate warning, ER log with triage, clinic visits, admission/transfer/discharge, bed board with the patient in each bed, charges from a price list, statement of account, senior/PWD discount, HMO letters of authorization, cashier and daily cash report, promissory notes, printable statement and acknowledgement receipt, and a census dashboard. Six staff roles (administrator, admitting/ER desk, nurse station, billing/HMO, cashier, editor) each see only their screens.
- **Rules built in**: no deposit before emergency treatment (RA 10932); patients are never held for unpaid bills, they can leave on a promissory note (RA 9439); senior/PWD discount removes VAT on VAT-able items then takes 20% off (demo calculation, to be confirmed with MMCC's accountant); receipts are acknowledgement receipts, not BIR official receipts.
- **Chatbot and agents** (`src/lib/agents/`): Front desk (public chat), Feedback (sorts and drafts replies), Content (turns notes or a Facebook post into a draft article in English and Filipino) and Operations (bed and census briefing, and questions). Agents only draft; staff approve, and every action is logged. Emergency words always show the ER call button, checked in code before any model is called.
- **Bed board** (`/admin/rooms`): one tile per bed with the admitted patient (staff only). Open screens refresh every 2 seconds.

## Pages

Public: `/`, `/about`, `/services`, `/departments`, `/doctors`, `/news`, `/patient-guide`, `/careers`, `/feedback`, `/appointment`, `/contact`, with an English/Filipino switch.

Admin: dashboard, census, patients, emergency room, admissions, bed board, visit accounts, billing and HMO, cashier, printouts, website content (CMS and site settings), feedback inbox, appointments, careers, agents, users and roles, activity log, demo tools.

## Before going live

Replace the sample data with MMCC's own, use MMCC-supplied photos and footage, set `SESSION_SECRET` and `DEMO_MODE=false`, move the data to a hosted database with backups, register with the National Privacy Commission as needed, get BIR approval before printing official receipts, and remove `robots: noindex` in `src/app/layout.tsx` once MMCC approves.
