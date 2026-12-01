# Mindoro Medical Center-Calapan: website and admin (concept preview)

A presentation build of a new website and staff system for Mindoro Medical Center-Calapan (MMCC). It is not the hospital's official site; it is hidden from search engines and labelled "Concept preview".

## Run it

```bash
npm install
npm run dev
```

Open http://localhost:3000 for the public site and http://localhost:3000/admin for the staff side (use the one-click demo buttons on the sign-in page).

The first run creates `data/db.json` from the sample data in `src/lib/seed.ts`. Submissions and uploaded CVs are stored under `data/`, which git ignores. **Admin → Demo tools** can reset the sample data or remove it in one step.

Copy `.env.example` to `.env.local` to change settings. With `ANTHROPIC_API_KEY` set, the chatbot and agents use Claude; without it they run on built-in rules, so the demo works offline.

## What is real and what is sample

Real (from MMCC's public pages): name, address, phone numbers, email, Facebook page, "always open", the HMO department, the Pacific Cross and Medocare listings, the March 2024 blessing and inauguration, and the First Friday Mass post.

Sample (tagged `sample: true`, shown with a "Sample" tag on screen): doctors and schedules, rooms, departments' hours and coverage, packages, patient stories, most news posts, jobs, feedback, appointments and other HMO names. Doctors use illustrated avatars on purpose, so no real person's photo is passed off as an MMCC doctor.

## How it is built

- Next.js 16 (App Router), React 19, Tailwind CSS 4, TypeScript.
- **3D logo**: Three.js (`src/components/three/logoScene.ts`). The opening loader assembles the logo petal by petal; the hero shows it floating and following the pointer. Phones with Save-Data, low memory or reduced motion get a flat animated SVG instead.
- **Data**: one JSON file through `src/lib/db.ts`. Moving to a hosted database means replacing that module.
- **Chatbot and agents** (`src/lib/agents/`): Front desk (public chat), Feedback (sorts and drafts replies), Content (turns notes or a Facebook post into a draft article in English and Filipino) and Operations (room briefing and questions). Agents only draft; staff approve, and every action is logged. Emergency words always show the ER call button, checked in code before any model is called.
- **Room board** (`/admin/rooms`): room status only, no patient data. Open screens refresh every 2 seconds.

## Pages

Public: `/`, `/about`, `/services`, `/departments`, `/doctors`, `/news`, `/patient-guide`, `/careers`, `/feedback`, `/appointment`, `/contact`, with an English/Filipino switch.

Admin: dashboard, room board, website content (CMS and site settings), feedback inbox, appointments, careers, agents, users and roles, activity log, demo tools.

## Before going live

Replace the sample data with MMCC's own, use MMCC-supplied photos and footage, set `SESSION_SECRET` and `DEMO_MODE=false`, move the data to a hosted database, and remove `robots: noindex` in `src/app/layout.tsx` once MMCC approves.
