# InternConnect - Integrated and Deployed (Phase 6)

**The Ultimate Training & Co-op Platform.** One place for students in Saudi Arabia to find Co-op, internship and summer training, apply, and track every application. Companies post training roles and shortlist applicants; admins approve companies and moderate listings.

Team 14 · SWE 363-01 · KFUPM

This repository holds the **React front-end** (`src/`) and the **Node.js + Express + MongoDB back-end** ([`server/`](server/README.md)), connected: every screen reads and writes through the REST API, and in production one Express server serves both the API and the built front-end on a single HTTPS URL.

- **Live app:** _add the URL after deploying (see [Deployment](#deployment))_
- **API reference, database design, security and tests:** [server/README.md](server/README.md)

- Phase 3 annotated wireframes (Figma): https://www.figma.com/design/TTgWHwlEfcfQgtLAXtT716/InternConnect---Phase-3-Annotated-Wireframes?node-id=0-1
- Phase 3 clickable prototype (Figma Make): https://www.figma.com/make/Kq6KXCPbxBB8ZD8cK04Jdz/InternConnect-Desktop-Prototype
- Screenshots of every prototype screen: [docs/prototype/](docs/prototype/README.md)

---

## Features

| Role | What you can do |
| --- | --- |
| **Guest** | Browse and search open listings with typo-tolerant search and 7 filters, view listing details, get asked to log in when saving or applying. |
| **Student** | Dashboard with recommendations (Strong / Good match), profile with PDF resume, search, apply with screening questions, save listings with 2-day deadline reminders, track internal and external applications, withdraw / decline an offer, notifications and settings. |
| **Company** | Register (CR number + admin approval), company profile, create / edit / close / reopen postings with screening questions, view and review applicants, build shortlist tables by hand or with the chat assistant, approve a shortlist, export it (CSV / Excel) and finalize accepted applicants. |
| **Admin** | Approve or reject company requests, suspend / reactivate users, remove postings, review imported listings and duplicates, enable / disable the external source, view platform statistics. |

Automatic actions from Phase 3 (auto-closing postings at the deadline, deadline reminders, moving applicants to *Under Review*) run on the server every hour.

## Tech stack

- [React 19](https://react.dev/) + [Vite](https://vite.dev/)
- [React Router 7](https://reactrouter.com/) for pages and role-protected routes
- [Tailwind CSS 4](https://tailwindcss.com/) with design tokens taken from the Figma prototype (`src/index.css`)
- [lucide-react](https://lucide.dev/) icons, [Recharts](https://recharts.org/) for admin charts, [dnd-kit](https://dndkit.com/) for drag and drop in shortlist tables
- ESLint for code quality
- Back-end: Node.js 22, Express 5, MongoDB with Mongoose, JWT auth, zod validation (details in [server/README.md](server/README.md))

## Getting started

**Requirements:** [Node.js](https://nodejs.org/) 22 or newer, npm, and a MongoDB database (a free [MongoDB Atlas](https://www.mongodb.com/atlas) cluster, Docker, or a local install).

```bash
git clone <repository-url>
cd <repository-folder>
npm install                      # front-end
cd server && npm install         # back-end
cp .env.example .env             # set MONGODB_URI and JWT_SECRET (see server/README.md)
npm run seed                     # load the demo data
npm run dev                      # API on http://localhost:5000
```

In a second terminal, from the repository root:

```bash
npm run dev                      # front-end on http://localhost:5173
```

Open http://localhost:5173. Vite forwards every `/api` request to the API on port 5000, so no front-end configuration is needed.

| Script (repository root) | What it does |
| --- | --- |
| `npm run dev` | Start the front-end with hot reload |
| `npm run build` | Build the production files into `dist/` (the API serves them in production) |
| `npm run lint` | Check the front-end and back-end code with ESLint |

The back-end scripts (`dev`, `start`, `seed`, `test`) are listed in [server/README.md](server/README.md).

> **Tip (Windows / OneDrive):** if `npm run dev` crashes with `EPERM ... node_modules\.vite`, OneDrive is locking files. Delete `node_modules/.vite` and run it again, or keep the project outside a synced folder.

### Environment variables

The front-end needs none: it calls `/api` on its own origin. `.env.example` documents the optional `VITE_API_URL` for an API on another domain. The back-end variables (database, JWT secret, allowed origins …) are in [server/README.md](server/README.md#environment-variables). `.env` files are git-ignored and must never be committed.

## Demo accounts

The login page has buttons that fill these in for you.

| Role | Email | Password | What you'll see |
| --- | --- | --- | --- |
| Student | `nora@iau.edu.sa` | `Student123` | Dashboard, applications in every status, saved listings |
| Company | `hr@aramcodigital.sa` | `Company123` | Open postings, a closed posting ready for shortlisting, an approved shortlist |
| Company (pending) | `admin@naseej.sa` | `Company123` | "Waiting for approval" page |
| Company (rejected) | `careers@novaretail.sa` | `Company123` | Rejection reason + resubmit form |
| Admin | `admin@internconnect.sa` | `Demo-d2ad0606dba5` | Admin console |
| Unverified student | `new.student@ksu.edu.sa` | `Student123` | "Verify your email first" message |
| Suspended student | `suspended@ksu.edu.sa` | `Student123` | "Your account has been suspended" message |

Entering a wrong password 5 times locks the account for 15 minutes (FR-A3). To start again from the demo data, run `npm run seed` in `server/` (it empties the database first).

## Usage examples

1. **Find and save a listing as a guest:** search `aramco` on the landing page, then click the bookmark: you are asked to log in or sign up, and after logging in you return to the same listing.
2. **Apply as a student:** log in as Nora, open *Data Analytics Intern*, click **Apply now**, answer the screening question and submit. The application appears in *Applications* as **Applied**.
3. **Shortlist as a company:** log in as Aramco Digital, open *AI Engineer Trainee* (closed) → **Applicants**, build a table by dragging applicants or ask the assistant ("make a table of the 5 strongest Python applicants"), then **Use as shortlist**.
4. **Approve a company as admin:** log in as admin, open *Requests*, open *Naseej Technology* and approve it. Logging in as `admin@naseej.sa` now opens the company dashboard.

## How the front-end talks to the API

- `src/lib/api.js` is the only place that calls `fetch`. It adds the JWT (`Authorization: Bearer …`, kept in localStorage), turns error responses into `ApiError { status, message, details }`, and logs the user out when the server answers 401.
- `src/hooks/useApi.js` loads data for a page: `const { data, loading, error, reload } = useApi('/listings', { q })`. Pages show a spinner while loading and an error message if the request fails.
- `src/context/AuthProvider.jsx` logs in, registers, verifies email and resets passwords through `/api/auth/*`, and on page load asks `GET /api/auth/me` who is logged in, so a refresh keeps the session.
- All business rules (status changes, notifications, deadlines, matching, the audit log) run on the server; the pages only display and submit.

## Deployment

One Docker image runs everything: it builds the front-end, installs the back-end, and starts Express, which serves `/api/*` and the React app on the same URL. Any host that runs a Dockerfile works (Render, Railway, Fly.io …).

1. **Database:** create a free MongoDB Atlas cluster, add a database user, allow the host's IPs, and copy the connection string.
2. **App:** create a web service from this repository (it finds the `Dockerfile`) and set these environment variables:

   | Variable | Value |
   | --- | --- |
   | `NODE_ENV` | `production` (set by the image) |
   | `MONGODB_URI` | the Atlas connection string |
   | `JWT_SECRET` | 64 random hex characters: `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"` |
   | `CLIENT_ORIGIN` | the app's own URL, e.g. `https://internconnect.onrender.com` |
   | `DEMO_VERIFY_LINKS` | `true`, so sign-ups can verify without an email service (reset links are never exposed) |
   | `PORT` | usually set by the host |

3. **Demo data (optional):** from your machine, run `cd server && MONGODB_URI=<atlas uri> SEED_ADMIN_PASSWORD=<strong password> NODE_ENV=production npm run seed -- --force`. The admin account gets that password instead of the public demo one.
4. **Check:** `https://<your-app>/api/health` answers `{"status":"ok"}`.

What production adds: HTTP is redirected to HTTPS (behind the host's proxy), Helmet sets security headers (CSP, HSTS …), responses are gzip-compressed, hashed assets are cached for a year, and internal error details are never sent to the browser.

Build the image locally with `docker build -t internconnect .`. In production mode it redirects plain HTTP to HTTPS, so for local work use the two `npm run dev` servers above.

## Project structure

```
src/                 React front-end
  components/
    ui/          shared building blocks (Button, Input, Modal, Table, Badge ...)
    layout/      Navbar, layouts, notification bell, account menu
    listings/    ListingCard, FilterBar, LoginPromptModal (used by guest + student pages)
  context/       AuthProvider (JWT login against the API) and ToastProvider
  data/          seed.js - the demo data (loaded into MongoDB by server/scripts/seed.js)
  features/      one folder per area, each owned by one team member
    guest/       landing, listing detail, 404                 (Musa)
    auth/        sign up, login, password reset, pending       (Musa)
    student/     dashboard, profile, search, apply, tracker... (Asim)
    company/     dashboard, postings, applicants, profile      (Bahaa)
    company/shortlist/  shortlist tables, assistant, export   (Raed)
    admin/       requests, users, postings, imports, stats     (Raed)
  hooks/         useApi, saved listings, notifications, filters
  lib/           api client, constants, validation, formatting, export
  routes/        all routes (dashboards load on first visit), route guard and URL helpers (PATHS)
server/              Express + MongoDB API, tests and seed script (see server/README.md)
public/              favicon, robots.txt and a sample resume PDF
Dockerfile           one image for the API and the built front-end
```

## Team

| Member | ID | Role | Front-end responsibility |
| --- | --- | --- | --- |
| Musa ibn Rashid | 202437440 | Project Manager & Frontend Developer | Project setup, shared components, data store, routing, guest and auth screens, README |
| Asim Asiri | 202338490 | UI/UX Designer & QA Tester | Student screens (dashboard, profile, search, apply, saved, tracker, settings, notifications) |
| Bahaa Najjar | 202372990 | Backend Developer & API Specialist | Company screens (dashboard, postings, posting form, applicants, applicant detail, profile) |
| Raed Abumostafa | 202443380 | AI Integration & Database Admin | Shortlist tables + chat assistant, shortlist export / finalize, all admin screens |

How we work with branches and pull requests is described in [CONTRIBUTING.md](CONTRIBUTING.md). AI tool usage is declared in [AI_USAGE.md](AI_USAGE.md).
