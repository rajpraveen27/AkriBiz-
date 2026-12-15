# Akribiz HR Connect

An installable, mobile-first employee self-service HR web application for **Akribiz Business Solution** (Noida branch pilot). It **complements Microsoft Dynamics NAV (Navision)** and does not replace it — **Navision remains the master system of record.**

> **Prototype Notice:** This application runs on simulated **Demo data** persisted in `localStorage` behind a decoupled adapter contract (`HrDataAdapter` in `src/services/hrService.ts`), ready to be connected to a Microsoft Dynamics NAV or Business Central API later.

---

## Tech Stack
- **Frontend:** React 18, TypeScript, Vite, Tailwind CSS, React Router v6, Lucide Icons (`2px` stroke outline icons paired with text labels)
- **PWA & Cross-Platform Support:** Installable Web App Manifest (`public/manifest.webmanifest`), Service Worker (`public/sw.js`), mobile bottom bar (`<600px` with iOS/iPadOS safe-area inset & 16px input sizing to prevent Safari zoom), collapsible tablet side rail (`600–1024px`), and desktop 12-column grid (`>1024px` tested for Windows & macOS Chrome/Safari/Edge).

---

## Run Locally

```bash
npm install
npm run dev
```

Open `http://localhost:5173/` in your browser.

### Build & Type-Check
```bash
npm run build
```

### Run Automated Tests
```bash
npm test
```

---

## Demo Logins & Role Switcher

All demo accounts accept the password **`Password123`**, or you can switch roles in one click using the **Quick Demo Role Switcher** on the Login screen (and in the top-right account menu / Profile screen).

| Role | Name | Employee ID | Work Email | Primary Navigation |
|---|---|---|---|---|
| **Employee** | Sagun | `AKB-0142` | `sagun@akribiz.com` | Home, Leave, Inbox, Profile (+ Attendance, Payslips, Performance, Onboarding) |
| **HR Manager** | Rohit Sharma | `AKB-0018` | `rohit.sharma@akribiz.com` | Dashboard, Leave approvals, Attendance, Employees, Performance, Announcements, Reports, Settings |
| **Administrator** | Amit | `AKB-0005` | `amit.admin@akribiz.com` | Users, Roles, Audit Logs, Integration, Settings |

*(There is also a pending registration seed account `Neha Verma / AKB-0194` ready for Admin approval testing.)*

---

## What Is Simulated (vs. Real Production Integration)
- **Microsoft SSO:** Simulated Entra ID / Microsoft 365 account picker on the Login screen (`Continue with Microsoft SSO`).
- **Forgot Password (OTP):** Generates a deterministic demo 6-digit OTP (`482910`) shown on screen so you can verify password reset and unlock a 3-attempt locked account.
- **Microsoft Dynamics NAV (Navision) Sync:** Simulated read-only sync state (`"Synced from Navision (demo)"`), record counts (`40` employees), diagnostic warnings, and manual sync trigger in the Administrator `Integration` console.
- **Payroll & Payslips:** Read-only monthly statements synced from Navision (demo) with pure-TypeScript client-side PDF 1.4 statement download. **Payroll is never calculated inside the app.**
- **Persistence:** All state is stored locally in browser `localStorage` (`akribiz_hr_connect_v2`). Use the **Reset** button on Login or Admin `Settings` to restore initial demo data.

---

## Usability Target Verification (Tap Counts from Home)
- **Apply for leave:** `<= 3` taps from Home (`Home -> Leave Quick Action -> Fill & Submit`) — within the `<= 4` taps / `<60s` target.
- **Find latest payslip:** `1` tap from Home to latest statement (`Home -> Payslip Quick Action`), `2` taps to download sample PDF — within the `<= 3` taps target.
- **Ask HR & see status:** `2` taps from Home (`Home -> Ask HR Quick Action -> Send to HR` -> lands directly on `My HR queries` showing `Awaiting HR`).
- **HR approves leave:** `1` click from HR Dashboard (`Approve` button in Pending leave requests table) — well under `<20s`.
- **Admin approves user & assigns role:** `2` clicks on Admin `Users` (`Select Role` -> `Approve`) — well under `<60s`.
