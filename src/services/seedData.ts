import { AttendanceDay, HrQuery, HrStoreSnapshot, LeaveRequest, PayslipRecord, Role, UserAccount } from '../types/hr';

export const DEMO_OTP_CODE = '482910';

function generateSagunAttendance(): AttendanceDay[] {
  const days: AttendanceDay[] = [];
  const dowOf = (dt: string) => new Date(`${dt}T00:00:00Z`).getUTCDay();
  const pushMonth = (ym: string, maxDay: number, fn: (d: number, date: string, dow: number) => AttendanceDay | null) => {
    for (let d = 1; d <= maxDay; d++) {
      const date = `${ym}-${String(d).padStart(2, '0')}`;
      const row = fn(d, date, dowOf(date));
      if (row) days.push(row);
    }
  };
  pushMonth('2026-11', 30, (d, date, dow) => dow === 0 || dow === 6 ? { date, status: 'Weekend' } : d === 2 ? { date, status: 'Leave', note: 'Approved Sick leave' } : d === 13 || d === 27 ? { date, status: 'Remote', checkIn: '09:25 AM', checkOut: '06:20 PM', hours: '8h 55m', note: 'Client delivery WFH' } : { date, status: 'Present', checkIn: '09:18 AM', checkOut: '06:15 PM', hours: '8h 57m' });
  pushMonth('2026-12', 31, (d, date, dow) => dow === 0 || dow === 6 ? { date, status: 'Weekend' } : d === 25 ? { date, status: 'Holiday', note: 'Christmas Day (Noida Branch)' } : d > 15 ? null : d === 11 ? { date, status: 'Remote', checkIn: '09:20 AM', checkOut: '06:10 PM', hours: '8h 50m', note: 'Approved remote day' } : { date, status: 'Present', checkIn: d % 2 === 0 ? '09:14 AM' : '09:24 AM', checkOut: d === 15 ? 'In progress' : '06:18 PM', hours: d === 15 ? 'Active' : '8h 54m' });
  return days;
}

type UserRow = [string, string, string, string, string, Role, string, string, string, string, string, string, [number, number, number], string, Partial<UserAccount>?];
const mkUser = ([id, employeeId, fullName, workEmail, mobile, role, department, designation, dateOfJoining, personalEmail, address, emergencyContact, b, createdAt, opts]: UserRow): UserAccount => ({
  id, employeeId, fullName, workEmail, mobile, password: 'Password123', role, branch: 'Noida', department, designation, managerName: 'Rohit Sharma', employmentType: 'Full-time · Permanent', dateOfJoining, status: 'active', failedLoginAttempts: 0, personalEmail, address, emergencyContact, leaveBalances: { Casual: b[0], Sick: b[1], Earned: b[2] }, navisionLastSyncedAt: 'Today, 10:30 AM', createdAt, ...opts,
});

type LeaveRow = [string, string, string, string, LeaveRequest['type'], string, string, number, string, string, Partial<LeaveRequest>?];
const mkLeave = ([id, userId, employeeId, employeeName, type, startDate, endDate, days, reason, createdAt, extra]: LeaveRow): LeaveRequest => ({
  id, userId, employeeId, employeeName, branch: 'Noida', type, startDate, endDate, halfDay: days === 0.5, days, reason, status: 'Pending', createdAt, updatedAt: extra?.updatedAt ?? createdAt, ...extra,
});

type SlipRow = [string, string, string, string, string, string, string, string, string, string];
const mkSlip = ([id, monthLabel, monthCode, payDate, navisionDocNo, netPayFormatted, grossPayFormatted, spLbl, spAmt, remarks]: SlipRow): PayslipRecord => ({
  id, userId: 'usr-sagun', monthLabel, monthCode, payDate, navisionDocNo, netPayFormatted, grossPayFormatted, totalDeductionsFormatted: '₹5,550',
  earnings: [{ label: 'Basic Salary', amountFormatted: '₹28,000' }, { label: 'House Rent Allowance (HRA)', amountFormatted: '₹14,000' }, { label: spLbl, amountFormatted: spAmt }],
  deductions: [{ label: 'Provident Fund (EPF)', amountFormatted: '₹3,360' }, { label: 'TDS / Income Tax', amountFormatted: '₹1,990' }, { label: 'Professional Welfare', amountFormatted: '₹200' }],
  remarks,
});

type QueryRow = [string, string, string, string, string, HrQuery['category'], string, string];
const mkQuery = ([id, userId, employeeId, employeeName, subject, category, body, createdAt]: QueryRow): HrQuery => ({
  id, userId, employeeId, employeeName, subject, category, status: 'Awaiting HR', createdAt, updatedAt: createdAt,
  messages: [{ id: `msg-${id}`, senderId: userId, senderName: employeeName, senderRole: 'employee', body, createdAt }],
});

export const createInitialSeedData = (): HrStoreSnapshot => ({
  users: ([
    ['usr-sagun', 'AKB-0142', 'Sagun', 'sagun@akribiz.com', '+91 98104 55210', 'employee', 'Operations & Client Delivery', 'Associate Consultant', '14/03/2024', 'sagun.personal@email.com', 'House 24, Sector 62, Noida, UP 201309', 'Meera · Mother · +91 98104 11009', [8, 6, 12], '2024-03-14T09:00:00.000Z'],
    ['usr-rohit', 'AKB-0018', 'Rohit Sharma', 'rohit.sharma@akribiz.com', '+91 98111 40200', 'hr', 'Human Resources', 'HR Manager', '05/06/2021', 'rohit.s@email.com', 'Sector 50, Noida, UP 201301', 'Ananya Sharma · Spouse · +91 98111 40201', [9, 7, 15], '2021-06-05T09:00:00.000Z', { managerName: 'Noida Branch Head' }],
    ['usr-amit', 'AKB-0005', 'Amit', 'amit.admin@akribiz.com', '+91 98180 77880', 'admin', 'IT & ERP Administration', 'System Administrator', '12/01/2020', 'amit.tech@email.com', 'Sector 18, Noida, UP 201301', 'Rajesh · Father · +91 98180 77881', [10, 8, 18], '2020-01-12T09:00:00.000Z', { managerName: 'Operations Director' }],
    ['usr-priya', 'AKB-0149', 'Priya Nair', 'priya.nair@akribiz.com', '+91 98712 33041', 'employee', 'Finance & Compliance', 'Senior Analyst', '18/08/2023', 'priya.n@email.com', 'Sector 76, Noida, UP 201304', 'Suresh Nair · Father · +91 98712 33040', [7, 5, 14], '2023-08-18T09:00:00.000Z'],
    ['usr-karan', 'AKB-0156', 'Karan Mehta', 'karan.mehta@akribiz.com', '+91 99102 66451', 'employee', 'Business Advisory', 'Consultant', '03/02/2025', 'karan.m@email.com', 'Sector 137, Noida, UP 201305', 'Ritu Mehta · Mother · +91 99102 66450', [6, 6, 10], '2025-02-03T09:00:00.000Z'],
    ['usr-neha-pending', 'AKB-0194', 'Neha Verma', 'neha.verma@akribiz.com', '+91 98201 44522', 'employee', 'Operations & Client Delivery', 'New Hire (Pending Approval)', '15/12/2026', 'neha.verma@email.com', 'Sector 44, Noida, UP 201301', 'Pending onboarding update', [8, 6, 12], '2026-12-15T08:15:00.000Z', { employmentType: 'Full-time · Probation', status: 'pending', navisionLastSyncedAt: 'Pending first NAV sync' }],
  ] as UserRow[]).map(mkUser),
  leaveRequests: ([
    ['lv-sagun-pending', 'usr-sagun', 'AKB-0142', 'Sagun', 'Casual', '2026-12-22', '2026-12-23', 2, 'Family travel to hometown before year-end', '2026-12-14T10:15:00.000Z'],
    ['lv-sagun-approved', 'usr-sagun', 'AKB-0142', 'Sagun', 'Sick', '2026-11-02', '2026-11-02', 1, 'Seasonal viral fever and rest', '2026-11-01T18:30:00.000Z', { status: 'Approved', reviewerNote: 'Approved. Take care and rest well.', reviewedBy: 'Rohit Sharma', updatedAt: '2026-11-02T07:10:00.000Z' }],
    ['lv-priya-1', 'usr-priya', 'AKB-0149', 'Priya Nair', 'Sick', '2026-12-17', '2026-12-17', 1, 'Dental appointment and recovery', '2026-12-14T12:00:00.000Z'],
    ['lv-karan-1', 'usr-karan', 'AKB-0156', 'Karan Mehta', 'Earned', '2026-12-20', '2026-12-24', 5, 'Annual winter family trip', '2026-12-13T09:20:00.000Z'],
    ['lv-ananya-1', 'usr-emp-4', 'AKB-0161', 'Ananya Gupta', 'Casual', '2026-12-26', '2026-12-26', 1, 'Personal bank and documentation work', '2026-12-14T15:00:00.000Z'],
    ['lv-vikram-1', 'usr-emp-5', 'AKB-0168', 'Vikram Joshi', 'Casual', '2026-12-18', '2026-12-18', 0.5, 'Parent-teacher conference at school', '2026-12-14T16:10:00.000Z', { halfDaySession: 'Second half' }],
    ['lv-ritika-1', 'usr-emp-6', 'AKB-0174', 'Ritika Sen', 'Earned', '2026-12-28', '2026-12-30', 3, 'Outstation family wedding', '2026-12-14T17:25:00.000Z'],
    ['lv-deepak-1', 'usr-emp-7', 'AKB-0181', 'Deepak Rao', 'Sick', '2026-12-16', '2026-12-16', 1, 'Migraine and doctor consultation', '2026-12-15T07:45:00.000Z'],
  ] as LeaveRow[]).map(mkLeave),
  announcements: [
    ['ann-holiday-2026', 'Year-end holiday list 2026', 'Akribiz Noida branch offices will observe the year-end holiday schedule from 25 December 2026 through 1 January 2027 (optional restricted holiday on 31 Dec). Please submit pending leave requests by 18 Dec so project handovers stay synced in Navision.', true, '2026-12-10T09:00:00.000Z', ['usr-rohit', 'usr-amit']],
    ['ann-leave-policy', 'Leave policy update', 'Updated Earned Leave carry-forward rules for FY 2026–27 are live: up to 15 Earned Leave days carry forward automatically after Navision year-end reconciliation. Half-day Casual Leave requests can now be submitted directly from Akribiz HR Connect.', false, '2026-12-05T11:30:00.000Z', ['usr-rohit']],
  ].map(([id, title, body, pinned, createdAt, readBy]) => ({ id: id as string, title: title as string, body: body as string, authorName: 'Rohit Sharma', branch: 'Noida', pinned: pinned as boolean, createdAt: createdAt as string, readBy: readBy as string[] })),
  queries: [
    mkQuery(['qry-carry-forward', 'usr-sagun', 'AKB-0142', 'Sagun', 'Leave carry-forward', 'Leave', 'Hi HR team, I currently have 12 Earned Leave days. Will all 12 carry forward to next year automatically in Navision?', '2026-12-11T14:20:00.000Z']),
    {
      id: 'qry-payslip', userId: 'usr-sagun', employeeId: 'AKB-0142', employeeName: 'Sagun', subject: 'Payslip query', category: 'Payslip & Tax', status: 'Resolved', createdAt: '2026-12-08T10:15:00.000Z', updatedAt: '2026-12-09T15:40:00.000Z',
      messages: [
        { id: 'msg-ps-1', senderId: 'usr-sagun', senderName: 'Sagun', senderRole: 'employee', body: 'Could you confirm whether my November conveyance allowance was included in the Navision payroll export?', createdAt: '2026-12-08T10:15:00.000Z' },
        { id: 'msg-ps-2', senderId: 'usr-rohit', senderName: 'Rohit Sharma', senderRole: 'hr', body: 'Yes, Sagun — your ₹2,400 conveyance allowance was synced from Navision into the November statement under Special Allowances.', createdAt: '2026-12-09T15:40:00.000Z' },
      ],
    },
    mkQuery(['qry-priya-tax', 'usr-priya', 'AKB-0149', 'Priya Nair', '80C investment proof deadline', 'Payslip & Tax', 'What is the final date to upload FY 2026–27 Section 80C investment proofs?', '2026-12-13T11:00:00.000Z']),
    mkQuery(['qry-karan-shift', 'usr-karan', 'AKB-0156', 'Karan Mehta', 'Client site biometric exemption', 'Attendance', 'I am visiting a Noida client office on Friday morning. How should I log my morning check-in?', '2026-12-14T09:10:00.000Z']),
    mkQuery(['qry-ananya-reimburse', 'usr-emp-4', 'AKB-0161', 'Ananya Gupta', 'Medical reimbursement claim status', 'Benefits', 'I submitted my outpatient receipt on 10 Dec. When will it reflect in Navision?', '2026-12-14T11:45:00.000Z']),
    mkQuery(['qry-vikram-form16', 'usr-emp-5', 'AKB-0168', 'Vikram Joshi', 'Updated Form 16 Part B copy', 'Payslip & Tax', 'Could HR share the revised Part B tax certificate synced from Navision?', '2026-12-15T06:50:00.000Z']),
  ],
  notifications: ([
    ['notif-sagun-1', 'usr-sagun', 'Year-end holiday list 2026', 'Pinned announcement from HR · Noida branch.', '/employee/inbox', 'announcement', '2026-12-10T09:05:00.000Z'],
    ['notif-sagun-2', 'usr-sagun', 'Leave policy update', 'Earned Leave carry-forward rules updated for FY 2026–27.', '/employee/inbox', 'announcement', '2026-12-05T11:35:00.000Z'],
    ['notif-sagun-3', 'usr-sagun', 'Leave request submitted (22–23 Dec)', 'Your 2-day Casual leave request is awaiting HR approval.', '/employee/leave', 'leave', '2026-12-14T10:16:00.000Z'],
    ['notif-rohit-1', 'usr-rohit', '7 pending leave requests', 'Includes Sagun (22–23 Dec) and 6 team requests awaiting review.', '/hr/approvals', 'leave', '2026-12-15T08:00:00.000Z'],
    ['notif-amit-1', 'usr-amit', 'New registration awaiting approval', 'Neha Verma (AKB-0194) requested access for Noida branch.', '/admin/users', 'account', '2026-12-15T08:16:00.000Z'],
  ] as const).map(([id, userId, title, message, linkTo, type, createdAt]) => ({ id, userId, title, message, linkTo, read: false, type, createdAt })),
  auditLogs: ([
    ['aud-1', 'usr-amit', 'Amit', 'admin', 'NAVISION_SYNC', 'Noida branch (40 records)', 'Scheduled read-only sync completed from Dynamics NAV (demo).', '2026-12-15T05:00:00.000Z'],
    ['aud-2', 'usr-rohit', 'Rohit Sharma', 'hr', 'LEAVE_APPROVED', 'Sagun (AKB-0142)', 'Approved 1 day Sick leave for 02 Nov 2026.', '2026-11-02T07:10:00.000Z'],
    ['aud-3', 'usr-neha-pending', 'Neha Verma', 'employee', 'USER_REGISTERED', 'AKB-0194', 'Submitted account registration with privacy consent.', '2026-12-15T08:15:00.000Z'],
  ] as const).map(([id, actorId, actorName, actorRole, action, target, details, timestamp]) => ({ id, actorId, actorName, actorRole, action, target, details, timestamp })),
  attendanceByUser: { 'usr-sagun': generateSagunAttendance() },
  weeklyTeamAttendance: ([['Mon', 36], ['Tue', 34], ['Wed', 37], ['Thu', 35], ['Fri', 34]] as const).map(([day, present]) => ({ day, present, total: 40 })),
  teamRoster: ([
    ['att-1', 'AKB-0142', 'Sagun', 'Operations & Client Delivery', 'Present', '09:14 AM', 'Noida Sector 62'],
    ['att-2', 'AKB-0149', 'Priya Nair', 'Finance & Compliance', 'Present', '09:05 AM', 'Noida Sector 62'],
    ['att-3', 'AKB-0156', 'Karan Mehta', 'Business Advisory', 'Remote', '09:22 AM', 'Client Site (Noida)'],
    ['att-4', 'AKB-0161', 'Ananya Gupta', 'Operations & Client Delivery', 'Present', '09:30 AM', 'Noida Sector 62'],
    ['att-5', 'AKB-0174', 'Ritika Sen', 'HR & Talent', 'On Leave', '—', 'Approved Casual Leave'],
    ['att-6', 'AKB-0181', 'Deepak Rao', 'Client Support', 'On Leave', '—', 'Sick Leave Request'],
  ] as const).map(([id, employeeId, employeeName, department, status, checkIn, location]) => ({ id, employeeId, employeeName, department, status, checkIn, location })),
  payslips: ([
    ['pay-2026-11', 'November 2026', '2026-11', '30 Nov 2026', 'NAV-PAY-2026-11-0142', '₹49,850', '₹55,400', 'Conveyance & Special Allowance', '₹13,400', 'Read-only statement synced from Dynamics NAV (demo). Payroll is never calculated in HR Connect.'],
    ['pay-2026-10', 'October 2026', '2026-10', '31 Oct 2026', 'NAV-PAY-2026-10-0142', '₹47,450', '₹53,000', 'Special Allowance', '₹11,000', 'Read-only statement synced from Dynamics NAV (demo).'],
    ['pay-2026-09', 'September 2026', '2026-09', '30 Sep 2026', 'NAV-PAY-2026-09-0142', '₹47,450', '₹53,000', 'Special Allowance', '₹11,000', 'Read-only statement synced from Dynamics NAV (demo).'],
  ] as SlipRow[]).map(mkSlip),
  employeeDocuments: {
    'usr-sagun': [
      { id: 'doc-1', title: 'Appointment Letter — Noida Branch', category: 'Employment Record', updatedAt: '14 Mar 2024', source: 'Synced from Navision (demo)' },
      { id: 'doc-2', title: 'PAN & Aadhaar KYC Verification', category: 'Compliance', updatedAt: '20 Mar 2024', source: 'HR Verified (Navision demo)' },
      { id: 'doc-3', title: 'FY 2025–26 Form 16 Certificate', category: 'Tax Statement', updatedAt: '15 Jun 2026', source: 'Synced from Navision (demo)' },
    ],
  },
  performanceReviews: [
    {
      id: 'perf-sagun-2026', userId: 'usr-sagun', employeeId: 'AKB-0142', employeeName: 'Sagun', cycle: '2026–27', dueDate: '31 Mar', step: 'Self',
      goals: [
        { id: 'goal-1', title: 'Reduce leave-processing time', progress: 70, selfRating: 4, targetSummary: 'Ensure client-handoff checklists are submitted 48 hours before planned leave.' },
        { id: 'goal-2', title: 'Complete HR system training', progress: 100, selfRating: 5, targetSummary: 'Finish self-service onboarding & DPDP compliance walkthrough.' },
        { id: 'goal-3', title: 'Improve query resolution', progress: 40, selfRating: 3, targetSummary: 'Track operational queries cleanly inside Inbox with zero email follow-up.' },
      ],
      employeeComment: '', evidenceNote: '', managerComment: '', acknowledged: false, updatedAt: '2026-12-10T10:00:00.000Z',
    },
    {
      id: 'perf-priya-2026', userId: 'usr-priya', employeeId: 'AKB-0149', employeeName: 'Priya Nair', cycle: '2026–27', dueDate: '31 Mar', step: 'Manager',
      goals: [
        { id: 'goal-p1', title: 'Month-end Navision payroll reconciliation', progress: 90, selfRating: 5, targetSummary: 'Zero variance between attendance register and NAV export.' },
        { id: 'goal-p2', title: 'TDS & compliance audit readiness', progress: 85, selfRating: 4, targetSummary: 'Complete quarterly Form 24Q verification ahead of deadline.' },
      ],
      employeeComment: 'Completed Q1–Q3 reconciliations without adjustments.', evidenceNote: 'NAV batch log #2026-Q3 signed off by Finance Lead.', managerComment: '', acknowledged: false, updatedAt: '2026-12-12T12:00:00.000Z',
    },
  ],
  onboardingItems: ([
    ['onb-1', 'Verify Dynamics NAV employee profile details', 'Confirm emergency contact, personal email, and Noida residential address.', 'Day 1', true, '14 Mar 2024'],
    ['onb-2', 'Sign Digital Personal Data Protection (DPDP) consent', 'Acknowledge Akribiz privacy terms for HR self-service records.', 'Day 1', true, '14 Mar 2024'],
    ['onb-3', 'Set up Microsoft SSO & Noida biometric badge', 'Link @akribiz.com work login and test Sector 62 attendance terminal.', 'Week 1', true, '18 Mar 2024'],
    ['onb-4', 'Review leave & holiday policy in HR Connect Inbox', 'Read pinned holiday calendar and confirm Casual/Sick/Earned balances.', 'Week 1', false, undefined],
    ['onb-5', 'Complete 2026–27 goal alignment with Rohit Sharma', 'Confirm annual review targets and self-assessment timeline.', 'Month 1', false, undefined],
  ] as const).map(([id, title, description, phase, completed, completedAt]) => ({ id, userId: 'usr-sagun', title, description, phase, completed, completedAt })),
  navisionSync: {
    lastSync: 'Today, 10:30 AM (Demo)', status: 'Healthy', recordsSynced: { employees: 40, leaveBalances: 40, payslips: 120, attendanceLogs: 840 },
    errors: [{ id: 'sync-err-1', timestamp: '2026-12-14 06:00 AM', code: 'NAV-WARN-04', message: '1 pending registration (AKB-0194) queued awaiting Admin approval before NAV sync.', resolved: false }],
  },
  settings: { maxFailedAttempts: 3, approvalSlaDays: 1, branchName: 'Noida', dpdpConsentRequired: true, hrLeaveReminders: true, hrQuerySlaHours: 48 },
  lastNavisionSync: 'Today, 10:30 AM (Demo)',
  activeUserId: null,
});
