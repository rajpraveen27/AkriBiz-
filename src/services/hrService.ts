import {
  Announcement, AppNotification, CreateAnnouncementPayload, CreateQueryPayload,
  HrQuery, HrStoreSnapshot, LeaveApplyPayload, LeaveRequest, PerformanceGoal,
  PerformanceReview, PermittedProfileUpdate, RegisterPayload, Role, SystemSettings, UserAccount,
} from '../types/hr';
import { createInitialSeedData, DEMO_OTP_CODE } from './seedData';

const STORAGE_KEY = 'akribiz_hr_connect_v2';
type Listener = () => void;
const gid = (p: string) => `${p}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;

export function calculateLeaveDays(sDate: string, eDate: string, half: boolean): number {
  if (!sDate || !eDate) return 0;
  const s = new Date(`${sDate}T00:00:00Z`), e = new Date(`${eDate}T00:00:00Z`);
  if (Number.isNaN(s.getTime()) || Number.isNaN(e.getTime()) || e < s) return 0;
  return half ? (sDate === eDate ? 0.5 : 0) : Math.floor((e.getTime() - s.getTime()) / 86400000) + 1;
}

export const datesOverlap = (a1: string, a2: string, b1: string, b2: string) => a1 <= b2 && b1 <= a2;
export interface ServiceResult<T = void> { ok: boolean; data?: T; error?: string }
export type HrDataAdapter = LocalStorageHrService;

const DEMO_ID: Record<Role, string> = { employee: 'usr-sagun', hr: 'usr-rohit', admin: 'usr-amit' };
const fail = <T = void>(error: string): ServiceResult<T> => ({ ok: false, error });
const ok = <T = void>(data?: T): ServiceResult<T> => (data === undefined ? { ok: true } : { ok: true, data });

/** Decoupled HR Data Adapter persisted in localStorage; swappable for Dynamics NAV / Business Central. */
class LocalStorageHrService {
  private listeners = new Set<Listener>();

  private load(): HrStoreSnapshot {
    try { const raw = localStorage.getItem(STORAGE_KEY); if (raw) return JSON.parse(raw) as HrStoreSnapshot; } catch {}
    const seed = createInitialSeedData();
    this.save(seed, false);
    return seed;
  }

  private save(s: HrStoreSnapshot, notify = true) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(s));
    if (notify) this.listeners.forEach((l) => l());
  }

  private mutate<T>(fn: (s: HrStoreSnapshot) => ServiceResult<T>): ServiceResult<T> {
    const s = this.load(), res = fn(s);
    if (res.ok) this.save(s);
    return res;
  }

  private withActor<T>(id: string, role: Role | Role[] | undefined, err: string, fn: (s: HrStoreSnapshot, a: UserAccount, now: string) => ServiceResult<T>): ServiceResult<T> {
    return this.mutate((s) => {
      const a = s.users.find((u) => u.id === id && (!role || (Array.isArray(role) ? role.includes(u.role) : u.role === role)));
      return a ? fn(s, a, new Date().toISOString()) : fail(err);
    });
  }

  private audit(s: HrStoreSnapshot, a: Pick<UserAccount, 'id' | 'fullName' | 'role'>, action: string, target: string, details: string) {
    s.auditLogs.unshift({ id: gid('aud'), actorId: a.id, actorName: a.fullName, actorRole: a.role, action, target, details, timestamp: new Date().toISOString() });
  }

  private notify(s: HrStoreSnapshot, userId: string, title: string, message: string, linkTo: string, type: AppNotification['type']) {
    s.notifications.unshift({ id: gid('notif'), userId, title, message, linkTo, read: false, type, createdAt: new Date().toISOString() });
  }

  private notifyRole(s: HrStoreSnapshot, role: Role, title: string, message: string, linkTo: string, type: AppNotification['type']) {
    s.users.filter((u) => u.role === role && u.status === 'active').forEach((u) => this.notify(s, u.id, title, message, linkTo, type));
  }

  private byKey(s: HrStoreSnapshot, id: string) {
    const k = id.trim().toLowerCase();
    return s.users.find((u) => u.workEmail.toLowerCase() === k || u.employeeId.toLowerCase() === k);
  }

  subscribe(listener: Listener) { this.listeners.add(listener); return () => { this.listeners.delete(listener); }; }
  getSnapshot = () => this.load();
  resetDemoData() { this.save(createInitialSeedData(), true); }
  getCurrentUser() { const s = this.load(); return s.activeUserId ? s.users.find((u) => u.id === s.activeUserId) ?? null : null; }

  login(identifier: string, password: string): ServiceResult<UserAccount> {
    const s = this.load();
    if (!identifier.trim() || !password) return fail('Enter both your Employee ID / work email and password.');
    const u = this.byKey(s, identifier);
    if (!u) return fail('We could not find an account matching that Employee ID or work email.');
    if (u.status === 'pending') return fail('Your registration is awaiting Administrator approval (usually within 1 working day).');
    if (u.status === 'rejected') return fail('This registration request was not approved. Please contact IT Administration.');
    if (u.status === 'locked') return fail(`Account locked after ${s.settings.maxFailedAttempts} wrong password attempts. Reset your password via OTP or ask an Admin to unlock.`);
    if (u.password !== password) {
      u.failedLoginAttempts += 1;
      const limit = s.settings.maxFailedAttempts || 3;
      if (u.failedLoginAttempts >= limit) {
        u.status = 'locked';
        this.audit(s, u, 'ACCOUNT_LOCKED', u.employeeId, `Account automatically locked after ${limit} failed password attempts.`);
        this.save(s);
        return fail(`Account locked after ${limit} incorrect passwords. Use Forgot password (OTP) to unlock and reset.`);
      }
      const rem = limit - u.failedLoginAttempts;
      this.save(s);
      return fail(`Incorrect password. ${rem} attempt${rem === 1 ? '' : 's'} remaining before account lock.`);
    }
    u.failedLoginAttempts = 0; s.activeUserId = u.id;
    this.audit(s, u, 'LOGIN_SUCCESS', u.employeeId, 'Signed in via password.');
    this.save(s);
    return ok(u);
  }

  loginWithSso(roleOrEmail: Role | string): ServiceResult<UserAccount> {
    return this.mutate((s) => {
      const pid = roleOrEmail === 'employee' || roleOrEmail === 'hr' || roleOrEmail === 'admin' ? DEMO_ID[roleOrEmail] : null;
      const u = pid ? s.users.find((x) => x.id === pid) : s.users.find((x) => x.workEmail.toLowerCase() === roleOrEmail.toLowerCase());
      if (!u) return fail('No Microsoft SSO account matched that profile.');
      if (u.status !== 'active') return fail(`${u.fullName}'s account is currently ${u.status}. Unlock or approve it before signing in.`);
      u.failedLoginAttempts = 0; s.activeUserId = u.id;
      this.audit(s, u, 'SSO_LOGIN', u.employeeId, 'Signed in via simulated Microsoft SSO.');
      return ok(u);
    });
  }

  switchDemoRole(role: Role): ServiceResult<UserAccount> {
    return this.mutate((s) => {
      const u = s.users.find((x) => x.id === DEMO_ID[role]) ?? s.users.find((x) => x.role === role && x.status === 'active');
      if (!u) return fail('Demo account is unavailable. Click Reset to restore demo data.');
      if (u.status === 'locked') return fail(`${u.fullName}'s demo account is currently locked. Use Forgot password (OTP), Admin unlock, or click Reset.`);
      if (u.status !== 'active') return fail(`${u.fullName}'s account is ${u.status}.`);
      u.failedLoginAttempts = 0; s.activeUserId = u.id;
      this.audit(s, u, 'DEMO_ROLE_SWITCH', u.employeeId, `Switched demo role to ${role}.`);
      return ok(u);
    });
  }

  logout() {
    this.mutate((s) => {
      const a = s.users.find((u) => u.id === s.activeUserId);
      if (a) this.audit(s, a, 'LOGOUT', a.employeeId, 'Signed out.');
      s.activeUserId = null;
      return ok();
    });
  }

  requestPasswordResetOtp(identifier: string) {
    const u = this.byKey(this.load(), identifier);
    return u ? ok({ demoOtp: DEMO_OTP_CODE, maskedTarget: `${u.workEmail} / ****${u.mobile.slice(-4)}` }) : fail<{ demoOtp: string; maskedTarget: string }>('No account found with that Employee ID or work email.');
  }

  resetPasswordWithOtp(identifier: string, otp: string, newPassword: string): ServiceResult {
    return this.mutate((s) => {
      const u = this.byKey(s, identifier);
      if (!u) return fail('Account could not be found.');
      if (otp.trim() !== DEMO_OTP_CODE) return fail(`Invalid OTP. Enter the simulated code ${DEMO_OTP_CODE}.`);
      if (newPassword.length < 8) return fail('New password must be at least 8 characters long.');
      u.password = newPassword; u.failedLoginAttempts = 0;
      if (u.status === 'locked') u.status = 'active';
      this.audit(s, u, 'OTP_PASSWORD_RESET', u.employeeId, 'Reset password via simulated OTP verification and cleared any lock.');
      return ok();
    });
  }

  register(p: RegisterPayload): ServiceResult<UserAccount> {
    return this.mutate((s) => {
      const fullName = p.fullName.trim(), employeeId = p.employeeId.trim().toUpperCase(), workEmail = p.workEmail.trim().toLowerCase(), mobile = p.mobile.trim();
      if (!fullName) return fail('Full name is required.');
      if (!/^AKB-\d{3,6}$/.test(employeeId)) return fail('Enter a valid Employee ID in the format AKB-0123.');
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(workEmail)) return fail('Enter a valid work email address.');
      if (mobile.replace(/\D/g, '').length < 10) return fail('Enter a valid 10-digit mobile number.');
      if (p.password.length < 8) return fail('Password must be at least 8 characters.');
      if (s.users.some((u) => u.employeeId.toUpperCase() === employeeId || u.workEmail.toLowerCase() === workEmail)) return fail('An account with this Employee ID or work email already exists.');
      const user: UserAccount = {
        id: gid('usr'), employeeId, fullName, workEmail, mobile, password: p.password, role: 'employee', branch: 'Noida',
        department: 'Operations & Client Delivery', designation: 'Team Member', managerName: 'Rohit Sharma', employmentType: 'Full-time · Probation',
        dateOfJoining: new Date().toLocaleDateString('en-GB'), status: 'pending', failedLoginAttempts: 0, personalEmail: '',
        address: 'Noida, Uttar Pradesh', emergencyContact: 'Update after activation', leaveBalances: { Casual: 8, Sick: 6, Earned: 12 },
        navisionLastSyncedAt: 'Pending first NAV sync (demo)', createdAt: new Date().toISOString(),
      };
      s.users.unshift(user);
      this.notifyRole(s, 'admin', 'New account request', `${user.fullName} (${user.employeeId}) requested access.`, '/admin/users', 'account');
      this.audit(s, user, 'USER_REGISTERED', user.employeeId, 'Submitted registration for Admin approval.');
      return ok(user);
    });
  }

  applyLeave(userId: string, p: LeaveApplyPayload): ServiceResult<LeaveRequest> {
    return this.withActor(userId, undefined, 'Employee account not found.', (s, u, now) => {
      const end = p.halfDay ? p.startDate : p.endDate;
      if (!p.startDate || !end) return fail('Select both start and end dates.');
      if (end < p.startDate) return fail('End date cannot be earlier than the start date.');
      const days = calculateLeaveDays(p.startDate, end, p.halfDay);
      if (days <= 0) return fail('Invalid date range selected.');
      if (p.reason.trim().length < 5) return fail('Please add a short reason (at least 5 characters) for your manager.');
      const active = s.leaveRequests.filter((r) => r.userId === u.id && (r.status === 'Pending' || r.status === 'Approved'));
      const ov = active.find((r) => datesOverlap(p.startDate, end, r.startDate, r.endDate));
      if (ov) return fail(`These dates overlap with your existing ${ov.status.toLowerCase()} ${ov.type} leave (${ov.startDate} to ${ov.endDate}).`);
      const avail = u.leaveBalances[p.type] - active.filter((r) => r.status === 'Pending' && r.type === p.type).reduce((a, r) => a + r.days, 0);
      if (days > avail) return fail(`Insufficient ${p.type} leave balance. You need ${days} day(s), and ${avail} day(s) remain after pending requests.`);
      const created: LeaveRequest = {
        id: gid('lv'), userId: u.id, employeeId: u.employeeId, employeeName: u.fullName, branch: u.branch, type: p.type,
        startDate: p.startDate, endDate: end, halfDay: p.halfDay, halfDaySession: p.halfDay ? p.halfDaySession ?? 'First half' : undefined,
        days, reason: p.reason.trim(), status: 'Pending', createdAt: now, updatedAt: now,
      };
      s.leaveRequests.unshift(created);
      this.notifyRole(s, 'hr', `New ${created.type} leave request`, `${u.fullName} requested ${created.days} day(s) (${created.startDate}).`, '/hr/approvals', 'leave');
      this.audit(s, u, 'LEAVE_APPLIED', created.employeeId, `Applied for ${created.days} day(s) ${created.type} leave (${created.startDate} to ${created.endDate}).`);
      return ok(created);
    });
  }

  decideLeave(hrUserId: string, leaveId: string, decision: 'Approved' | 'Rejected' | 'Returned', note?: string): ServiceResult<LeaveRequest> {
    return this.withActor(hrUserId, 'hr', 'Only an active HR Manager can process leave requests.', (s, hr, now) => {
      const lv = s.leaveRequests.find((r) => r.id === leaveId);
      if (!lv) return fail('Leave request not found.');
      if (lv.status !== 'Pending') return fail(`This request has already been marked ${lv.status}.`);
      const tNote = note?.trim() ?? '';
      if (decision !== 'Approved' && !tNote) return fail(decision === 'Rejected' ? 'Please enter a reason before rejecting this request.' : 'Please enter a note explaining what the employee should revise.');
      const emp = s.users.find((u) => u.id === lv.userId);
      if (decision === 'Approved' && emp) {
        if (emp.leaveBalances[lv.type] < lv.days) return fail(`${emp.fullName} no longer has sufficient ${lv.type} leave balance.`);
        emp.leaveBalances[lv.type] = Math.max(0, Number((emp.leaveBalances[lv.type] - lv.days).toFixed(1)));
      }
      Object.assign(lv, { status: decision, reviewerNote: tNote || (decision === 'Approved' ? 'Approved by HR.' : undefined), reviewedBy: hr.fullName, updatedAt: now });
      if (emp) {
        const verb = decision === 'Approved' ? 'approved' : decision === 'Rejected' ? 'rejected' : 'returned for changes';
        this.notify(s, emp.id, `Leave request ${verb}`, `${lv.type} leave (${lv.startDate}) was ${verb} by ${hr.fullName}.${tNote ? ` Note: ${tNote}` : ''}`, '/employee/leave', 'leave');
      }
      this.audit(s, hr, `LEAVE_${decision.toUpperCase()}`, `${lv.employeeName} (${lv.employeeId})`, `${decision} ${lv.days} day(s) ${lv.type} leave.${tNote ? ` Note: ${tNote}` : ''}`);
      return ok(lv);
    });
  }

  createQuery(userId: string, p: CreateQueryPayload): ServiceResult<HrQuery> {
    return this.withActor(userId, undefined, 'User not found.', (s, u, now) => {
      if (p.subject.trim().length < 3) return fail('Enter a clear subject (at least 3 characters).');
      if (p.message.trim().length < 5) return fail('Describe your question so HR can help quickly.');
      const q: HrQuery = {
        id: gid('qry'), userId: u.id, employeeId: u.employeeId, employeeName: u.fullName, subject: p.subject.trim(),
        category: p.category, status: 'Awaiting HR', createdAt: now, updatedAt: now,
        messages: [{ id: gid('msg'), senderId: u.id, senderName: u.fullName, senderRole: u.role, body: p.message.trim(), createdAt: now }],
      };
      s.queries.unshift(q);
      this.notifyRole(s, 'hr', 'New HR query', `${u.fullName}: ${q.subject}`, '/hr/announcements', 'query');
      this.audit(s, u, 'HR_QUERY_CREATED', q.subject, `Opened HR query in ${q.category}.`);
      return ok(q);
    });
  }

  replyToQuery(actorId: string, queryId: string, message: string, markResolved = false): ServiceResult<HrQuery> {
    return this.withActor(actorId, undefined, 'User not found.', (s, a, now) => {
      const q = s.queries.find((x) => x.id === queryId);
      if (!q) return fail('Query thread not found.');
      if (!message.trim()) return fail('Reply message cannot be empty.');
      q.messages.push({ id: gid('msg'), senderId: a.id, senderName: a.fullName, senderRole: a.role, body: message.trim(), createdAt: now });
      q.updatedAt = now;
      if (a.role === 'hr') {
        q.status = markResolved ? 'Resolved' : 'Replied';
        this.notify(s, q.userId, `HR replied to "${q.subject}"`, message.trim().slice(0, 90), '/employee/inbox', 'query');
        this.audit(s, a, 'HR_QUERY_REPLIED', q.subject, `Replied to ${q.employeeName}.`);
      } else {
        q.status = 'Awaiting HR';
        this.notifyRole(s, 'hr', `Follow-up on "${q.subject}"`, `${a.fullName} replied in HR query thread.`, '/hr/announcements', 'query');
      }
      return ok(q);
    });
  }

  resolveQuery(actorId: string, queryId: string): ServiceResult<HrQuery> {
    return this.withActor(actorId, undefined, 'Query not found.', (s, a, now) => {
      const q = s.queries.find((x) => x.id === queryId);
      if (!q) return fail('Query not found.');
      q.status = 'Resolved'; q.updatedAt = now;
      if (a.role === 'hr') this.notify(s, q.userId, `Query resolved: "${q.subject}"`, `${a.fullName} marked your HR query as resolved.`, '/employee/inbox', 'query');
      this.audit(s, a, 'HR_QUERY_RESOLVED', q.subject, 'Marked HR query resolved.');
      return ok(q);
    });
  }

  publishAnnouncement(hrUserId: string, p: CreateAnnouncementPayload): ServiceResult<Announcement> {
    return this.withActor(hrUserId, 'hr', 'Only HR Managers can publish announcements.', (s, hr, now) => {
      if (p.title.trim().length < 4) return fail('Announcement title must be at least 4 characters.');
      if (p.body.trim().length < 10) return fail('Add a short announcement message (at least 10 characters).');
      const a: Announcement = { id: gid('ann'), title: p.title.trim(), body: p.body.trim(), authorName: hr.fullName, branch: p.branch || 'Noida', pinned: p.pinned, createdAt: now, readBy: [hr.id] };
      s.announcements.unshift(a);
      this.notifyRole(s, 'employee', `New announcement: ${a.title}`, a.body.slice(0, 90), '/employee/inbox', 'announcement');
      this.audit(s, hr, 'ANNOUNCEMENT_PUBLISHED', a.title, `Published to ${a.branch} branch.`);
      return ok(a);
    });
  }

  markAnnouncementRead(userId: string, announcementId: string) {
    this.mutate((s) => {
      const ann = s.announcements.find((a) => a.id === announcementId);
      if (!ann) return fail('');
      let changed = !ann.readBy.includes(userId);
      if (changed) ann.readBy.push(userId);
      s.notifications.forEach((n) => { if (n.userId === userId && n.type === 'announcement' && !n.read && n.title.includes(ann.title)) { n.read = true; changed = true; } });
      return changed ? ok() : fail('');
    });
  }

  markNotificationRead(userId: string, notificationId: string) {
    this.mutate((s) => {
      const n = s.notifications.find((i) => i.id === notificationId && i.userId === userId);
      if (!n || n.read) return fail('');
      n.read = true;
      return ok();
    });
  }

  markAllNotificationsRead(userId: string) {
    this.mutate((s) => {
      let changed = false;
      s.notifications.forEach((n) => { if (n.userId === userId && !n.read) { n.read = true; changed = true; } });
      return changed ? ok() : fail('');
    });
  }

  updatePermittedProfile(userId: string, u: PermittedProfileUpdate): ServiceResult<UserAccount> {
    return this.withActor(userId, undefined, 'User profile not found.', (s, user) => {
      const mobile = u.mobile.trim(), personalEmail = u.personalEmail.trim(), address = u.address.trim(), emergencyContact = u.emergencyContact.trim();
      if (mobile.replace(/\D/g, '').length < 10) return fail('Enter a valid 10-digit mobile number.');
      if (personalEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(personalEmail)) return fail('Enter a valid personal email address.');
      if (address.length < 5) return fail('Enter your current residential address.');
      if (emergencyContact.length < 5) return fail('Enter an emergency contact (Name · Relation · Phone).');
      Object.assign(user, { mobile, personalEmail, address, emergencyContact });
      this.audit(s, user, 'PROFILE_UPDATED', user.employeeId, 'Updated permitted personal contact fields (NAV master employment fields unchanged).');
      return ok(user);
    });
  }

  private withReview(userId: string, reviewId: string, fn: (s: HrStoreSnapshot, u: UserAccount, r: PerformanceReview, now: string) => ServiceResult<PerformanceReview>): ServiceResult<PerformanceReview> {
    return this.withActor<PerformanceReview>(userId, undefined, 'Performance review not found.', (s, u, now) => {
      const r = s.performanceReviews.find((x) => x.id === reviewId && x.userId === userId);
      return r ? fn(s, u, r, now) : fail<PerformanceReview>('Performance review not found.');
    });
  }

  savePerformanceDraft(userId: string, reviewId: string, goals: PerformanceGoal[], employeeComment: string, evidenceNote: string): ServiceResult<PerformanceReview> {
    return this.withReview(userId, reviewId, (_s, _u, r, now) => { Object.assign(r, { goals, employeeComment, evidenceNote, updatedAt: now }); return ok(r); });
  }

  submitPerformanceSelfReview(userId: string, reviewId: string, goals: PerformanceGoal[], employeeComment: string, evidenceNote: string): ServiceResult<PerformanceReview> {
    return this.withReview(userId, reviewId, (s, u, r, now) => {
      if (goals.some((g) => g.selfRating < 1 || g.selfRating > 5)) return fail('Rate every goal from 1 to 5 stars before submitting.');
      if (employeeComment.trim().length < 5) return fail('Add self-assessment comments or evidence before submitting.');
      Object.assign(r, { goals, employeeComment: employeeComment.trim(), evidenceNote: evidenceNote.trim(), step: 'Manager', updatedAt: now });
      this.notifyRole(s, 'hr', `Self-review submitted: ${u.fullName}`, `${r.cycle} self-assessment is ready for Manager review.`, '/hr/performance', 'performance');
      this.audit(s, u, 'PERF_SELF_SUBMITTED', `${r.cycle} (${u.employeeId})`, 'Submitted self-assessment for Manager review.');
      return ok(r);
    });
  }

  hrSubmitPerformanceReview(hrUserId: string, reviewId: string, managerComment: string, finalRating: number, finalNotes: string, finalizeNow: boolean): ServiceResult<PerformanceReview> {
    return this.withActor(hrUserId, 'hr', 'Review record not found.', (s, hr, now) => {
      const r = s.performanceReviews.find((x) => x.id === reviewId);
      if (!r) return fail('Review record not found.');
      if (managerComment.trim().length < 5) return fail('Enter manager review comments before saving.');
      if (finalizeNow && (finalRating < 1 || finalRating > 5)) return fail('Select a final rating between 1 and 5.');
      Object.assign(r, { managerComment: managerComment.trim(), finalRating, finalNotes: finalNotes.trim(), step: finalizeNow ? 'Final' : 'Manager', updatedAt: now });
      this.notify(s, r.userId, finalizeNow ? `Final review published (${r.cycle})` : `Manager feedback added (${r.cycle})`, finalizeNow ? `Rohit Sharma published your final rating (${finalRating}/5). Please acknowledge.` : 'Rohit Sharma updated your manager review.', '/employee/performance', 'performance');
      this.audit(s, hr, finalizeNow ? 'PERF_FINALIZED' : 'PERF_MANAGER_REVIEWED', `${r.employeeName} (${r.employeeId})`, finalizeNow ? `Published final rating ${finalRating}/5.` : 'Saved manager review notes.');
      return ok(r);
    });
  }

  acknowledgePerformanceReview(userId: string, reviewId: string): ServiceResult<PerformanceReview> {
    return this.withReview(userId, reviewId, (s, u, r, now) => {
      Object.assign(r, { acknowledged: true, step: 'Completed', updatedAt: now });
      this.audit(s, u, 'PERF_ACKNOWLEDGED', `${r.cycle} (${u.employeeId})`, 'Employee acknowledged final performance rating.');
      return ok(r);
    });
  }

  toggleOnboardingItem(userId: string, itemId: string): ServiceResult {
    return this.withActor(userId, undefined, 'Checklist item not found.', (s, u) => {
      const it = s.onboardingItems.find((i) => i.id === itemId && i.userId === userId);
      if (!it) return fail('Checklist item not found.');
      it.completed = !it.completed;
      it.completedAt = it.completed ? new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : undefined;
      this.audit(s, u, 'ONBOARDING_UPDATED', it.title, it.completed ? 'Marked checklist task complete.' : 'Reopened checklist task.');
      return ok();
    });
  }

  private withAdminTarget(adminId: string, targetUserId: string, permErr: string, fn: (s: HrStoreSnapshot, admin: UserAccount, t: UserAccount) => ServiceResult<UserAccount>): ServiceResult<UserAccount> {
    return this.withActor<UserAccount>(adminId, 'admin', permErr, (s, admin) => {
      const t = s.users.find((u) => u.id === targetUserId);
      return t ? fn(s, admin, t) : fail<UserAccount>('User record not found.');
    });
  }

  adminReviewRegistration(adminId: string, targetUserId: string, approve: boolean, assignedRole?: Role): ServiceResult<UserAccount> {
    return this.withAdminTarget(adminId, targetUserId, 'Only Administrators can review registrations.', (s, admin, t) => {
      t.status = approve ? 'active' : 'rejected';
      if (approve && assignedRole) t.role = assignedRole;
      t.failedLoginAttempts = 0;
      this.audit(s, admin, approve ? 'USER_APPROVED' : 'USER_REJECTED', `${t.fullName} (${t.employeeId})`, approve ? `Approved registration with role "${t.role}".` : 'Rejected registration request.');
      return ok(t);
    });
  }

  adminUpdateUserRole(adminId: string, targetUserId: string, role: Role): ServiceResult<UserAccount> {
    return this.withAdminTarget(adminId, targetUserId, 'Only Administrators can assign roles.', (s, admin, t) => {
      if (t.id === admin.id && role !== 'admin') return fail('You cannot remove your own Administrator role while signed in.');
      const prev = t.role; t.role = role;
      this.audit(s, admin, 'ROLE_CHANGED', `${t.fullName} (${t.employeeId})`, `Changed role from ${prev} to ${role}.`);
      return ok(t);
    });
  }

  adminToggleLock(adminId: string, targetUserId: string): ServiceResult<UserAccount> {
    return this.withAdminTarget(adminId, targetUserId, 'Only Administrators can lock or unlock accounts.', (s, admin, t) => {
      if (t.id === admin.id) return fail('You cannot lock your own Administrator account.');
      if (t.status === 'locked') { t.status = 'active'; t.failedLoginAttempts = 0; this.audit(s, admin, 'ACCOUNT_UNLOCKED', t.employeeId, 'Unlocked account.'); }
      else if (t.status === 'active') { t.status = 'locked'; this.audit(s, admin, 'ACCOUNT_LOCKED', t.employeeId, 'Locked account via Admin console.'); }
      return ok(t);
    });
  }

  adminTriggerNavisionSync(adminId: string): ServiceResult<string> {
    return this.withActor(adminId, 'admin', 'Only Administrators can trigger a NAV sync.', (s, admin) => {
      const label = `Today, ${new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })} (Demo)`;
      s.lastNavisionSync = label; s.navisionSync.lastSync = label; s.navisionSync.status = 'Healthy';
      const cnt = s.users.filter((u) => u.status === 'active').length + 35;
      s.navisionSync.recordsSynced.employees = cnt; s.navisionSync.recordsSynced.leaveBalances = cnt;
      s.users.forEach((u) => { if (u.status === 'active') u.navisionLastSyncedAt = label; });
      this.audit(s, admin, 'NAVISION_SYNC', 'Noida branch', `Manual simulated Dynamics NAV sync completed (${cnt} records).`);
      return ok(label);
    });
  }

  updateSettings(actorId: string, patch: Partial<SystemSettings>): ServiceResult<SystemSettings> {
    return this.withActor(actorId, ['admin', 'hr'], 'Unauthorized settings update.', (s, a) => {
      s.settings = { ...s.settings, ...patch };
      this.audit(s, a, 'SETTINGS_UPDATED', 'System preferences', 'Updated workspace settings.');
      return ok(s.settings);
    });
  }
}

export const hrService: HrDataAdapter = new LocalStorageHrService();
