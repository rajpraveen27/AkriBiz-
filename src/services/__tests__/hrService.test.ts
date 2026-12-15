import { beforeEach, describe, expect, it } from 'vitest';
import { calculateLeaveDays, hrService } from '../hrService';
import { DEMO_OTP_CODE } from '../seedData';
import { buildCsvContent, buildPayslipPdfBytes } from '../../utils/pdfGenerator';

describe('hrService & utility functions', () => {
  beforeEach(() => {
    localStorage.clear();
    hrService.resetDemoData();
  });

  it('locks account after 3 wrong passwords and unlocks via simulated OTP reset', () => {
    expect(hrService.login('sagun@akribiz.com', 'wrong1').ok).toBe(false);
    expect(hrService.login('AKB-0142', 'wrong2').ok).toBe(false);
    const third = hrService.login('sagun@akribiz.com', 'wrong3');
    expect(third.ok).toBe(false);
    expect(third.error).toMatch(/locked/i);

    // Subsequent correct password attempt stays locked
    const blocked = hrService.login('sagun@akribiz.com', 'Password123');
    expect(blocked.ok).toBe(false);
    expect(blocked.error).toMatch(/locked/i);

    // OTP reset unlocks and updates password
    const otpReq = hrService.requestPasswordResetOtp('AKB-0142');
    expect(otpReq.ok).toBe(true);
    expect(otpReq.data?.demoOtp).toBe(DEMO_OTP_CODE);

    const reset = hrService.resetPasswordWithOtp('AKB-0142', DEMO_OTP_CODE, 'NewPass123');
    expect(reset.ok).toBe(true);

    const unlockedLogin = hrService.login('AKB-0142', 'NewPass123');
    expect(unlockedLogin.ok).toBe(true);
    expect(unlockedLogin.data?.fullName).toBe('Sagun');
  });

  it('enforces registration validation and connected Admin approval -> Login flow', () => {
    const badId = hrService.register({
      fullName: 'Rohan Das',
      employeeId: 'BADID',
      workEmail: 'rohan@akribiz.com',
      mobile: '+91 98111 22334',
      password: 'Password123',
    });
    expect(badId.ok).toBe(false);

    const reg = hrService.register({
      fullName: 'Rohan Das',
      employeeId: 'AKB-0299',
      workEmail: 'rohan@akribiz.com',
      mobile: '+91 98111 22334',
      password: 'Password123',
    });
    expect(reg.ok).toBe(true);
    expect(reg.data?.status).toBe('pending');

    // Pending user cannot sign in yet
    const earlyLogin = hrService.login('rohan@akribiz.com', 'Password123');
    expect(earlyLogin.ok).toBe(false);
    expect(earlyLogin.error).toMatch(/Administrator approval/i);

    // Admin approves & assigns role
    const admin = hrService.switchDemoRole('admin').data!;
    const approved = hrService.adminReviewRegistration(admin.id, reg.data!.id, true, 'hr');
    expect(approved.ok).toBe(true);
    expect(approved.data?.status).toBe('active');
    expect(approved.data?.role).toBe('hr');

    const finalLogin = hrService.login('rohan@akribiz.com', 'Password123');
    expect(finalLogin.ok).toBe(true);
    expect(finalLogin.data?.role).toBe('hr');
  });

  it('validates leave dates, overlap, balance, and HR approve/reject/return connected flow', () => {
    expect(calculateLeaveDays('2026-12-20', '2026-12-22', false)).toBe(3);
    expect(calculateLeaveDays('2026-12-20', '2026-12-20', true)).toBe(0.5);

    const sagun = hrService.switchDemoRole('employee').data!;

    // Overlapping existing pending leave (2026-12-22..23)
    const overlap = hrService.applyLeave(sagun.id, {
      type: 'Casual',
      startDate: '2026-12-23',
      endDate: '2026-12-24',
      halfDay: false,
      reason: 'Overlap test request',
    });
    expect(overlap.ok).toBe(false);
    expect(overlap.error).toMatch(/overlap/i);

    // Insufficient balance (Casual = 8, 2 pending => 6 uncommitted)
    const insufficient = hrService.applyLeave(sagun.id, {
      type: 'Casual',
      startDate: '2027-01-04',
      endDate: '2027-01-10',
      halfDay: false,
      reason: '7 day trip exceeds available',
    });
    expect(insufficient.ok).toBe(false);
    expect(insufficient.error).toMatch(/Insufficient/i);

    // Valid half-day Casual leave
    const applied = hrService.applyLeave(sagun.id, {
      type: 'Casual',
      startDate: '2026-12-29',
      endDate: '2026-12-29',
      halfDay: true,
      halfDaySession: 'First half',
      reason: 'Bank verification visit',
    });
    expect(applied.ok).toBe(true);
    expect(applied.data?.days).toBe(0.5);

    const hr = hrService.switchDemoRole('hr').data!;

    // Reject requires reason
    const badReject = hrService.decideLeave(hr.id, applied.data!.id, 'Rejected', '   ');
    expect(badReject.ok).toBe(false);

    // Approve deducts Casual balance (8 -> 7.5) and notifies Sagun
    const okApprove = hrService.decideLeave(hr.id, applied.data!.id, 'Approved');
    expect(okApprove.ok).toBe(true);

    const snap = hrService.getSnapshot();
    const updatedSagun = snap.users.find((u) => u.id === sagun.id)!;
    expect(updatedSagun.leaveBalances.Casual).toBe(7.5);
    expect(
      snap.notifications.some((n) => n.userId === sagun.id && n.title.includes('approved'))
    ).toBe(true);
  });

  it('connects Ask HR -> HR reply and HR announcement -> Employee unread dot', () => {
    const sagun = hrService.switchDemoRole('employee').data!;
    const q = hrService.createQuery(sagun.id, {
      subject: 'PF UAN link check',
      category: 'Benefits',
      message: 'Please confirm my UAN status in Navision.',
    });
    expect(q.ok).toBe(true);
    expect(q.data?.status).toBe('Awaiting HR');

    const hr = hrService.switchDemoRole('hr').data!;
    const reply = hrService.replyToQuery(hr.id, q.data!.id, 'UAN is active and verified.');
    expect(reply.ok).toBe(true);
    expect(reply.data?.status).toBe('Replied');

    const ann = hrService.publishAnnouncement(hr.id, {
      title: 'Republic Day Holiday Notice',
      body: 'Noida office will remain closed on 26 January.',
      pinned: true,
      branch: 'Noida',
    });
    expect(ann.ok).toBe(true);
    expect(ann.data?.readBy).not.toContain(sagun.id);

    hrService.markAnnouncementRead(sagun.id, ann.data!.id);
    const updatedAnn = hrService.getSnapshot().announcements.find((a) => a.id === ann.data!.id)!;
    expect(updatedAnn.readBy).toContain(sagun.id);
  });

  it('generates valid PDF 1.4 payslip bytes and RFC-4180 CSV content', () => {
    const snap = hrService.getSnapshot();
    const sagun = snap.users.find((u) => u.id === 'usr-sagun')!;
    const slip = snap.payslips[0];
    const pdfBytes = buildPayslipPdfBytes(slip, sagun);
    const header = String.fromCharCode(...pdfBytes.slice(0, 8));
    const tail = String.fromCharCode(...pdfBytes.slice(pdfBytes.length - 6));
    expect(header).toBe('%PDF-1.4');
    expect(tail.trim()).toBe('%%EOF');

    const csv = buildCsvContent(['Name', 'Note'], [['Sagun', 'Approved, "ok"']]);
    expect(csv).toBe('Name,Note\r\nSagun,"Approved, ""ok"""');
  });

  it('runs Stage 2 profile edit, Stage 3 performance cycle, onboarding, and Admin NAV sync', () => {
    const sagun = hrService.switchDemoRole('employee').data!;
    const profRes = hrService.updatePermittedProfile(sagun.id, {
      mobile: '+91 98104 99999',
      personalEmail: 'sagun.new@email.com',
      address: 'Sector 63, Noida',
      emergencyContact: 'Meera · Mother · +91 98104 11009',
    });
    expect(profRes.ok).toBe(true);
    expect(profRes.data?.mobile).toBe('+91 98104 99999');
    expect(profRes.data?.employeeId).toBe('AKB-0142'); // Navision field preserved

    const review = hrService.getSnapshot().performanceReviews.find((r) => r.userId === sagun.id)!;
    const subRes = hrService.submitPerformanceSelfReview(
      sagun.id,
      review.id,
      review.goals,
      'Completed all Q1–Q3 leave process improvements.',
      'Process checklist doc'
    );
    expect(subRes.ok).toBe(true);
    expect(subRes.data?.step).toBe('Manager');

    const hr = hrService.switchDemoRole('hr').data!;
    const hrRes = hrService.hrSubmitPerformanceReview(
      hr.id,
      review.id,
      'Strong delivery discipline across the pilot.',
      5,
      'Exceeds expectations',
      true
    );
    expect(hrRes.ok).toBe(true);
    expect(hrRes.data?.step).toBe('Final');

    const ackRes = hrService.acknowledgePerformanceReview(sagun.id, review.id);
    expect(ackRes.ok).toBe(true);
    expect(ackRes.data?.step).toBe('Completed');

    const firstOnb = hrService.getSnapshot().onboardingItems.find((i) => !i.completed)!;
    expect(hrService.toggleOnboardingItem(sagun.id, firstOnb.id).ok).toBe(true);
    expect(
      hrService.getSnapshot().onboardingItems.find((i) => i.id === firstOnb.id)?.completed
    ).toBe(true);

    const admin = hrService.switchDemoRole('admin').data!;
    const syncRes = hrService.adminTriggerNavisionSync(admin.id);
    expect(syncRes.ok).toBe(true);
    expect(hrService.getSnapshot().auditLogs[0].action).toBe('NAVISION_SYNC');
  });
});
