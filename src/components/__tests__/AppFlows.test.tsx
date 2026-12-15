import { beforeEach, describe, expect, it } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { App } from '../../App';
import { hrService } from '../../services/hrService';

describe('Akribiz HR Connect UI & RBAC flows', () => {
  beforeEach(() => {
    localStorage.clear();
    hrService.resetDemoData();
    window.history.pushState({}, '', '/');
  });

  it('renders Login, signs in via Demo Role Switcher, and displays Employee Home balances', () => {
    render(<App />);
    expect(screen.getByText('Akribiz HR Connect')).toBeInTheDocument();
    expect(screen.getByText(/Demo data/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Sagun · Emp/i }));

    expect(screen.getAllByText(/Good morning, Sagun/i).length).toBeGreaterThan(0);
    expect(screen.getByText('8')).toBeInTheDocument();
    expect(screen.getByText('6')).toBeInTheDocument();
    expect(screen.getByText('12')).toBeInTheDocument();
  });

  it('blocks unauthorized role routes cleanly with RBAC guard', () => {
    hrService.switchDemoRole('employee');
    window.history.pushState({}, '', '/admin/users');
    render(<App />);
    expect(screen.getByText('Page restricted')).toBeInTheDocument();
  });

  it('validates Employee Leave form overlap and submits valid leave request', () => {
    hrService.switchDemoRole('employee');
    window.history.pushState({}, '', '/employee/leave?apply=1');
    render(<App />);

    // Default startDate 2026-12-29 is fine, let's test overlap with 2026-12-22..23 first
    fireEvent.change(screen.getByLabelText(/Start date/i), { target: { value: '2026-12-22' } });
    fireEvent.change(screen.getByLabelText(/End date/i), { target: { value: '2026-12-23' } });
    fireEvent.change(screen.getByLabelText(/Reason/i), { target: { value: 'Overlap test' } });
    fireEvent.click(screen.getByRole('button', { name: /Submit leave request/i }));
    expect(screen.getByText(/These dates overlap with your existing/i)).toBeInTheDocument();

    // Now submit valid dates
    fireEvent.change(screen.getByLabelText(/Start date/i), { target: { value: '2026-12-29' } });
    fireEvent.change(screen.getByLabelText(/End date/i), { target: { value: '2026-12-29' } });
    fireEvent.change(screen.getByLabelText(/Reason/i), { target: { value: 'Family errand' } });
    fireEvent.click(screen.getByRole('button', { name: /Submit leave request/i }));
    expect(screen.getByText(/Submitted 1 day\(s\) of Casual leave/i)).toBeInTheDocument();
  });

  it('allows Employee to ask HR in Inbox and edit permitted Profile fields', () => {
    hrService.switchDemoRole('employee');
    window.history.pushState({}, '', '/employee/inbox');
    render(<App />);

    fireEvent.click(screen.getByRole('button', { name: /\+ Ask HR/i }));
    fireEvent.change(screen.getByLabelText(/Subject/i), { target: { value: 'PF UAN check' } });
    fireEvent.change(screen.getByLabelText(/Question for HR/i), {
      target: { value: 'Please confirm my UAN status.' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Send to HR/i }));
    expect(screen.getByText(/Your question was sent to HR Manager/i)).toBeInTheDocument();

    // Navigate to Profile and edit permitted mobile number
    fireEvent.click(screen.getAllByRole('link', { name: /Profile/i })[0]);
    expect(screen.getByText(/Synced from Navision \(demo\)/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Edit permitted details/i }));
    fireEvent.change(screen.getByLabelText(/Mobile number/i), {
      target: { value: '+91 98104 88888' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Save permitted details/i }));
    expect(screen.getByText(/Updated permitted personal details/i)).toBeInTheDocument();
    expect(screen.getByText('+91 98104 88888')).toBeInTheDocument();
  });

  it('supports Employee Attendance, Payslips, Performance review submission, and Onboarding toggle', () => {
    hrService.switchDemoRole('employee');
    window.history.pushState({}, '', '/employee/home');
    render(<App />);

    // Payslips
    fireEvent.click(screen.getByRole('button', { name: /Payslip/i }));
    expect(screen.getByText(/Navision remains master payroll record/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Download sample PDF/i })).toBeInTheDocument();

    // Attendance
    fireEvent.click(screen.getByRole('link', { name: /Attendance/i }));
    expect(screen.getByRole('heading', { name: /December 2026/i })).toBeInTheDocument();

    // Performance review -> Save draft -> Submit with confirmation
    fireEvent.click(screen.getByRole('link', { name: /Performance/i }));
    expect(screen.getByText(/Annual review 2026–27/i)).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText(/Self-assessment comments/i), {
      target: { value: 'Reduced leave-processing turnaround across Noida team.' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Save draft/i }));
    expect(screen.getByText(/Draft saved locally/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Submit review/i }));
    fireEvent.click(screen.getByRole('button', { name: /Confirm submit/i }));
    expect(screen.getByText(/Self-assessment submitted to Rohit Sharma/i)).toBeInTheDocument();

    // Onboarding checklist toggle
    fireEvent.click(screen.getByRole('link', { name: /Onboarding/i }));
    expect(screen.getByText(/3 of 5 tasks completed/i)).toBeInTheDocument();
    fireEvent.click(screen.getByText(/Review leave & holiday policy/i));
    expect(screen.getByText(/4 of 5 tasks completed/i)).toBeInTheDocument();
  });

  it('allows HR Manager to approve leave, require reject reason, and view Reports', () => {
    hrService.switchDemoRole('hr');
    window.history.pushState({}, '', '/hr/dashboard');
    render(<App />);

    expect(screen.getByText('HR Dashboard')).toBeInTheDocument();
    expect(screen.getByText('34 / 40')).toBeInTheDocument();

    // Reject modal enforces required reason
    const rejectButtons = screen.getAllByRole('button', { name: /^Reject$/i });
    fireEvent.click(rejectButtons[0]);
    fireEvent.click(screen.getByRole('button', { name: /Confirm reject/i }));
    expect(screen.getByText(/Please enter a reason before rejecting/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Cancel/i }));

    // Approve first request
    const approveButtons = screen.getAllByRole('button', { name: /^Approve$/i });
    fireEvent.click(approveButtons[0]);
    expect(screen.getByText(/Approved .* leave/i)).toBeInTheDocument();

    // Reports screen
    fireEvent.click(screen.getAllByRole('link', { name: /Reports/i })[0]);
    expect(screen.getByText('Reports & CSV Export')).toBeInTheDocument();
    expect(screen.getAllByRole('button', { name: /Export CSV/i }).length).toBe(3);
  });

  it('allows Administrator to approve pending user registration, inspect Audit Logs, and trigger NAV sync', () => {
    hrService.switchDemoRole('admin');
    window.history.pushState({}, '', '/admin/users');
    render(<App />);

    expect(screen.getAllByText(/Neha Verma/i).length).toBeGreaterThan(0);
    fireEvent.click(screen.getByRole('button', { name: /^Approve$/i }));
    expect(screen.getByText(/Approved Neha Verma \(AKB-0194\)/i)).toBeInTheDocument();

    fireEvent.click(screen.getAllByRole('link', { name: /Audit Logs/i })[0]);
    expect(screen.getByText('USER_APPROVED')).toBeInTheDocument();

    fireEvent.click(screen.getAllByRole('link', { name: /Integration/i })[0]);
    fireEvent.click(screen.getByRole('button', { name: /Run simulated NAV sync/i }));
    expect(screen.getByText(/Simulated Dynamics NAV sync completed/i)).toBeInTheDocument();
  });
});
