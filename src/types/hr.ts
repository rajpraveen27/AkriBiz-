export type Role = 'employee' | 'hr' | 'admin';
export type AccountStatus = 'active' | 'pending' | 'rejected' | 'locked';
export type LeaveType = 'Casual' | 'Sick' | 'Earned';
export type LeaveStatus = 'Pending' | 'Approved' | 'Rejected' | 'Returned';
export type QueryStatus = 'Awaiting HR' | 'Replied' | 'Resolved';
export type AttendanceStatus = 'Present' | 'Leave' | 'Remote' | 'Holiday' | 'Weekend';
export type PerformanceStep = 'Self' | 'Manager' | 'Final' | 'Completed';
export interface LeaveBalances { Casual: number; Sick: number; Earned: number }

export interface UserAccount {
  id: string; employeeId: string; fullName: string; workEmail: string; mobile: string; password: string;
  role: Role; branch: string; department: string; designation: string; managerName: string; employmentType: string;
  dateOfJoining: string; status: AccountStatus; failedLoginAttempts: number; personalEmail: string;
  address: string; emergencyContact: string; leaveBalances: LeaveBalances; navisionLastSyncedAt: string; createdAt: string;
}

export interface LeaveRequest {
  id: string; userId: string; employeeId: string; employeeName: string; branch: string; type: LeaveType;
  startDate: string; endDate: string; halfDay: boolean; halfDaySession?: 'First half' | 'Second half';
  days: number; reason: string; status: LeaveStatus; reviewerNote?: string; reviewedBy?: string; createdAt: string; updatedAt: string;
}

export interface Announcement { id: string; title: string; body: string; authorName: string; branch: string; pinned: boolean; createdAt: string; readBy: string[] }
export interface QueryMessage { id: string; senderId: string; senderName: string; senderRole: Role; body: string; createdAt: string }
export interface HrQuery {
  id: string; userId: string; employeeId: string; employeeName: string; subject: string;
  category: 'Leave' | 'Payslip & Tax' | 'Attendance' | 'Benefits' | 'General'; status: QueryStatus;
  messages: QueryMessage[]; createdAt: string; updatedAt: string;
}

export interface AppNotification { id: string; userId: string; title: string; message: string; linkTo: string; read: boolean; type: 'leave' | 'query' | 'announcement' | 'account' | 'performance'; createdAt: string }
export interface AuditEntry { id: string; actorId: string; actorName: string; actorRole: Role | 'system'; action: string; target: string; details: string; timestamp: string }
export interface AttendanceDay { date: string; status: AttendanceStatus; checkIn?: string; checkOut?: string; hours?: string; note?: string }
export interface TeamAttendanceBar { day: 'Mon' | 'Tue' | 'Wed' | 'Thu' | 'Fri'; present: number; total: number }
export interface TeamRosterEntry { id: string; employeeId: string; employeeName: string; department: string; status: 'Present' | 'On Leave' | 'Remote'; checkIn: string; location: string }
export interface PayslipLineItem { label: string; amountFormatted: string }
export interface PayslipRecord {
  id: string; userId: string; monthLabel: string; monthCode: string; payDate: string; navisionDocNo: string;
  netPayFormatted: string; grossPayFormatted: string; totalDeductionsFormatted: string;
  earnings: PayslipLineItem[]; deductions: PayslipLineItem[]; remarks: string;
}
export interface EmployeeDocument { id: string; title: string; category: string; updatedAt: string; source: string }
export interface PerformanceGoal { id: string; title: string; progress: number; selfRating: number; managerRating?: number; targetSummary: string }
export interface PerformanceReview {
  id: string; userId: string; employeeId: string; employeeName: string; cycle: string; dueDate: string; step: PerformanceStep;
  goals: PerformanceGoal[]; employeeComment: string; evidenceNote: string; managerComment: string;
  finalRating?: number; finalNotes?: string; acknowledged: boolean; updatedAt: string;
}
export interface OnboardingItem { id: string; userId: string; title: string; description: string; phase: 'Day 1' | 'Week 1' | 'Month 1'; completed: boolean; completedAt?: string }
export interface NavisionSyncInfo {
  lastSync: string; status: 'Healthy' | 'Warning';
  recordsSynced: { employees: number; leaveBalances: number; payslips: number; attendanceLogs: number };
  errors: { id: string; timestamp: string; code: string; message: string; resolved: boolean }[];
}
export interface SystemSettings { maxFailedAttempts: number; approvalSlaDays: number; branchName: string; dpdpConsentRequired: boolean; hrLeaveReminders: boolean; hrQuerySlaHours: number }

export interface HrStoreSnapshot {
  users: UserAccount[]; leaveRequests: LeaveRequest[]; announcements: Announcement[]; queries: HrQuery[];
  notifications: AppNotification[]; auditLogs: AuditEntry[]; attendanceByUser: Record<string, AttendanceDay[]>;
  weeklyTeamAttendance: TeamAttendanceBar[]; teamRoster: TeamRosterEntry[]; payslips: PayslipRecord[];
  employeeDocuments: Record<string, EmployeeDocument[]>; performanceReviews: PerformanceReview[];
  onboardingItems: OnboardingItem[]; navisionSync: NavisionSyncInfo; settings: SystemSettings;
  lastNavisionSync: string; activeUserId: string | null;
}

export interface RegisterPayload { fullName: string; employeeId: string; workEmail: string; mobile: string; password: string }
export interface LeaveApplyPayload { type: LeaveType; startDate: string; endDate: string; halfDay: boolean; halfDaySession?: 'First half' | 'Second half'; reason: string }
export interface CreateQueryPayload { subject: string; category: HrQuery['category']; message: string }
export interface CreateAnnouncementPayload { title: string; body: string; pinned: boolean; branch: string }
export interface PermittedProfileUpdate { mobile: string; personalEmail: string; address: string; emergencyContact: string }
