# AGENTS.md — Akribiz HR Connect Design & Business Rules

This file captures the authoritative product, UX, visual design, accessibility, and engineering rules for **Akribiz HR Connect** (Akribiz Business Solution, Noida branch pilot). Follow these rules in every stage and verification pass.

---

## 1. Product Purpose & Business Boundaries
- **Product:** **Akribiz HR Connect**, an employee self-service HR web application for Akribiz Business Solution.
- **System of Record:** Complements **Microsoft Dynamics NAV (Navision)** and does **not** replace it. **Navision stays the master record.**
- **Problem Addressed:**
  - 6 of 10 surveyed users rarely use the existing HR system; common tasks must be obvious on the Home screen.
  - Improve HR–employee communication and timely notifications (5/10 neutral on communication, 4/10 neutral on notification timeliness).
  - Provide fast, mobile-first access to leave, attendance, payslips, and HR queries.
- **Prototype & Simulation Honesty:**
  - Working prototype using realistic mock data persisted in `localStorage` behind a decoupled service/adapter layer (`src/services/`) so Dynamics NAV or Business Central can be connected later.
  - Simulate **Microsoft SSO**, **OTP password reset**, and **Navision sync**.
  - Explicitly label the app **"Demo data"** and profile/admin sync badges **"Synced from Navision (demo)"**. Never claim a live NAV/payroll integration.
  - **Do NOT calculate payroll** in the app; payslips are read-only statements synced from Navision (demo).

---

## 2. Visual Design System
Tone: Calm, trustworthy, efficient, with generous white space.

### Color Tokens
| Token | Hex | Use |
|---|---|---|
| Navy | `#1F3A5F` | Headers, primary buttons, headings |
| Teal | `#0B7A6B` | Links, accents, active navigation, charts, dashboard action CTAs (`Approve`, `+ New announcement`, `+ Ask HR`) |
| Cloud | `#F5F7FA` | Page background |
| Ink | `#1B2430` | Primary body text |
| Slate | `#5B6B7F` | Secondary text, labels, metadata |
| Success | `#1E7B45` | Approved status, read/complete positive states |
| Amber | `#F2A93B` | Pending / warning (use light amber tint background with dark high-contrast text `>= 4.5:1`) |
| Red | `#C62F2F` | Rejected status, errors, account lock alerts |

### Typography
- **Headings:** `Poppins` SemiBold — H1 `24px / 32px` (`20px / 28px` on small phones `< 600px`), H2 `18px / 26px`.
- **Body:** `Inter` Regular / Medium — `14px / 22px` (never smaller than `14px` on mobile).
- **Captions / Helpers:** `Inter` Regular — `12px / 16px`.

### Layout, Surfaces & Iconography
- **8px spacing grid** (`8px`, `16px`, `24px`, `32px`).
- **Cards:** White (`#FFFFFF`) surface, `12px` radius, thin border (`#E2E8F0` / slate-tinted border).
- **Icons:** Single outline icon family (`lucide-react`), `24px` grid, `2px` stroke, **always paired with a text label**.
- **Buttons:** One primary button per screen (Navy `#1F3A5F`, or Teal `#0B7A6B` on HR dashboard/Inbox primary workspace actions matching Figures 6–7). Secondary buttons are outlined. Disabled states must be clearly labelled.
- **Status Chips:** Always include **both text and colour** (never colour alone):
  - Approved / Resolved / Active: green tint + `#1E7B45` text
  - Pending / Awaiting HR / Self-assessment: light amber tint + dark amber/ink text (`>= 4.5:1` contrast)
  - Replied / In Review: light teal tint + `#0B7A6B` text
  - Rejected / Locked / Error: light red tint + `#C62F2F` text

---

## 3. Responsive Layout Rules
- **Mobile (`< 600px`):** Single column, stacked cards, full-width primary buttons, persistent **bottom navigation** for Employee (`Home, Leave, Inbox, Profile`); accessible mobile menu drawer for HR Manager / Administrator.
- **Tablet (`600px – 1024px`):** Two-column grid where appropriate, collapsible side rail with icons and labels.
- **Desktop (`> 1024px`):** 12-column grid, permanent left sidebar, global search and active user/role profile in the top bar.

---

## 4. Roles, Personas & Navigation (RBAC)
Strictly enforce role-based access control; block unauthorized routes with a clear message and redirect option. Include a **Demo Role Switcher** on the Login screen:
- **Employee (`Sagun` — `AKB-0142`, Noida branch, balances: Casual `8`, Sick `6`, Earned `12`):**
  - Primary nav: `Home`, `Leave`, `Inbox`, `Profile`
  - Sub-screens reachable within 1–2 taps: `Attendance`, `Payslips`, `Performance Review`, `Onboarding Checklist`
- **HR Manager (`Rohit Sharma` — Noida branch, 40 employees):**
  - Nav: `Dashboard`, `Leave Approvals`, `Attendance`, `Employees`, `Performance`, `Announcements`, `Reports` (plus scoped branch `Settings` preferences)
- **Administrator (`Amit` — System & IT Admin):**
  - Nav: `Users`, `Roles`, `Audit Logs`, `Integration`, `Settings`

---

## 5. Required Screens & Functional Rules
### Employee Screens
1. **Login:** `"A"` circular Navy logo, Employee ID / work email, password with Show/Hide, Forgot password (simulated OTP reset), Sign in, Continue with Microsoft SSO (simulated), Register link, Demo role switcher. **Lock account after 3 wrong password attempts** (unlockable via OTP reset or Admin).
2. **Registration:** Full name, Employee ID (`AKB-0123` format helper), work email, mobile number, password (`min 8` characters), Privacy Policy consent checkbox, amber notice (`Admin approves accounts in about 1 working day`), `Request access` button.
3. **Home:** Navy greeting header (`Good morning, Sagun`, `Employee · Noida branch`), notification badge opening live notification panel, leave balance cards (`Casual 8`, `Sick 6`, `Earned 12`), 4 quick actions (`Leave`, `Attend.`, `Payslip`, `Ask HR`), `My Requests` list with status chips, latest announcement card.
4. **Leave:** Apply form (leave type, start/end date, half-day toggle, reason), live remaining balance check before submission, **block overlapping dates and insufficient balance** with plain-language inline errors, request history with statuses.
5. **Attendance:** Monthly calendar + summary stats (Stage 2).
6. **Payslips:** Month list, read-only detail view, download sample PDF (Stage 2). Never calculate payroll.
7. **Profile:** `Personal`, `Employment`, `Documents` tabs; edit icon only on permitted fields (`Mobile`, `Personal email`, `Address`, `Emergency contact`); `"HR only"` lock icon on Navision-owned fields; `"Synced from Navision (demo)"` chip (Stage 2).
8. **Performance Review:** Cycle `2026–27`, 3-step progress (`Self -> Manager -> Final`), goals with progress bars and 5-star self-rating, comments/evidence, `Save draft`, `Submit review` with confirmation dialog (Stage 3).
9. **Inbox:** `Announcements` & `My HR Queries` tabs, pinned item, unread dots, query threads (`Awaiting HR`, `Replied`, `Resolved`), `+ Ask HR` button.

### HR Manager Screens
- Summary cards: `Pending leave requests` (`7` initial), `Present today` (`34 / 40` initial), `Open HR queries` (`5` initial), `Reviews due` (`12` initial).
- Leave approvals table: `Approve`, `Reject` (**reason required**), and `Return` (note required).
- Weekly attendance bar chart (`Mon–Fri`), announcement composer, employee search & directory, reply to HR queries, manager & final performance review actions, reports with CSV export.

### Administrator Screens
- Approve or reject pending user registrations, assign roles (`Employee`, `HR Manager`, `Administrator`).
- Audit log of logins, lockouts, registrations, leave approvals/rejections, and role changes.
- Navision sync status (last sync, record counts, errors, simulated sync trigger) and system settings.

---

## 6. Connected End-to-End Flows
1. Employee applies for leave -> HR sees it in Approvals -> HR approves/rejects/returns -> Employee receives notification, and balance + request status update.
2. Employee asks a question via `Ask HR` -> HR sees & replies -> Employee sees reply and updated status (`Replied` / `Resolved`).
3. New user registers -> Account stays pending -> Admin approves & assigns role -> User can sign in.
4. HR publishes announcement -> Employees see it as unread (`NEW` / unread dot) on Home and Inbox.

---

## 7. Accessibility, UX Quality & Usability Targets
- **WCAG 2.2 AA:** `>= 4.5:1` text contrast, `>= 48px` touch targets (`min-h-[48px] min-w-[48px]`), visible keyboard focus rings, associated `<label>`s, `aria-label`s for icon actions, scalable text, `prefers-reduced-motion` respected.
- **UX polish:** Plain-language inline validation, loading skeletons, friendly empty states (e.g., `"No pending requests"`), toast/inline success feedback.
- **Usability targets:**
  - Apply for leave: **< 60s, <= 4 taps** from Home
  - Find latest payslip: **<= 3 taps** from Home
  - Ask HR & see status: **< 45s**
  - HR approves leave: **< 20s**
  - Admin approves user & assigns role: **< 60s**

---

## 8. Build Order & Verification Gate
- **Stage 1:** Design system, login, registration, roles, employee home, leave, approvals, notifications, inbox.
- **Stage 2:** Attendance, payslips, profile, HR dashboard, reports.
- **Stage 3:** Performance review, onboarding checklist, Admin audit log and sync screens.
- After every stage: run the app, test flows in browser at **`390px`**, **`768px`**, and **`1440px`**, fix all errors, and capture screenshots before advancing.
