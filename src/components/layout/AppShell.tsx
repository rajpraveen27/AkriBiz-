import React, { useEffect, useMemo, useState } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import type { LucideIcon } from 'lucide-react';
import { BarChart3, Bell, CalendarCheck2, ChevronLeft, ChevronRight, ClipboardCheck, Clock, FileText, Home, LayoutDashboard, LogOut, Mail, Megaphone, Menu, RefreshCw, ScrollText, Search, Settings, ShieldCheck, TrendingUp, User, Users, X } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { Role } from '../../types/hr';
import { DemoDataBadge, Ic } from '../ui/Feedback';
import { NotificationsDrawer } from './NotificationsDrawer';

type NavSpec = [string, string | undefined, string, LucideIcon, number?];

const SELF_LINKS: NavSpec[] = [
  ['Attendance', undefined, '/employee/attendance', Clock],
  ['Payslips', undefined, '/employee/payslips', FileText],
  ['Performance', undefined, '/employee/performance', TrendingUp],
  ['Onboarding', undefined, '/employee/onboarding', ClipboardCheck],
];

const ROLE_META: Record<Role, { title: string; home: string; switcherLabel: string; searchPh: string; searchDest: string }> = {
  employee: { title: 'Employee', home: '/employee/home', switcherLabel: 'Sagun (Employee)', searchPh: 'Search announcements, HR queries...', searchDest: '/employee/inbox' },
  hr: { title: 'HR Manager', home: '/hr/dashboard', switcherLabel: 'Rohit Sharma (HR)', searchPh: 'Search employees, requests...', searchDest: '/hr/approvals' },
  admin: { title: 'Administrator', home: '/admin/users', switcherLabel: 'Amit (Admin)', searchPh: 'Search users, Employee IDs...', searchDest: '/admin/users' },
};

export const AppShell: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { currentUser, unreadNotificationsCount, unreadAnnouncementsCount, store, logout, switchDemoRole } = useAuth();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [expanded, setExpanded] = useState(false);
  const [mobOpen, setMobOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [menuOpen, setMenuOpen] = useState(false);

  const pendingLeaves = useMemo(() => store.leaveRequests.filter((l) => l.status === 'Pending').length, [store.leaveRequests]);
  const pendingUsers = useMemo(() => store.users.filter((u) => u.status === 'pending').length, [store.users]);

  const navItems: NavSpec[] = useMemo(() => {
    if (!currentUser) return [];
    if (currentUser.role === 'employee') return [
      ['Home', undefined, '/employee/home', Home],
      ['Leave', undefined, '/employee/leave', CalendarCheck2],
      ['Inbox', undefined, '/employee/inbox', Mail, unreadAnnouncementsCount || undefined],
      ['Profile', undefined, '/employee/profile', User],
    ];
    if (currentUser.role === 'hr') return [
      ['Dashboard', 'Home', '/hr/dashboard', LayoutDashboard],
      ['Leave approvals', 'Approvals', '/hr/approvals', CalendarCheck2, pendingLeaves || undefined],
      ['Attendance', 'Attend.', '/hr/attendance', Clock],
      ['Employees', 'Staff', '/hr/employees', Users],
      ['Performance', 'Review', '/hr/performance', TrendingUp],
      ['Announcements', 'Comms', '/hr/announcements', Megaphone],
      ['Reports', 'Reports', '/hr/reports', BarChart3],
      ['Settings', 'Settings', '/hr/settings', Settings],
    ];
    return [
      ['Users', undefined, '/admin/users', Users, pendingUsers || undefined],
      ['Roles', undefined, '/admin/roles', ShieldCheck],
      ['Audit Logs', 'Audit', '/admin/audit-logs', ScrollText],
      ['Integration', 'NAV Sync', '/admin/integration', RefreshCw],
      ['Settings', undefined, '/admin/settings', Settings],
    ];
  }, [currentUser, unreadAnnouncementsCount, pendingLeaves, pendingUsers]);

  if (!currentUser) return null;

  const m = ROLE_META[currentUser.role];
  const isEmpMobHome = currentUser.role === 'employee' && pathname === '/employee/home';
  const railCls = (a: boolean) => `group relative flex min-h-[48px] items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${expanded ? 'justify-start' : 'flex-col justify-center gap-1 lg:flex-row lg:justify-start lg:gap-3'} ${a ? 'bg-[#E6F4F1] font-semibold text-teal' : 'text-slate hover:bg-cloud hover:text-ink'}`;

  const onSearch = (e: React.FormEvent) => { e.preventDefault(); if (search.trim()) navigate(`${m.searchDest}?q=${encodeURIComponent(search.trim())}`); };
  const onSwitch = (r: Role) => { setMenuOpen(false); if (switchDemoRole(r).ok) navigate(ROLE_META[r].home); };

  return (
    <div className="min-h-screen bg-cloud text-ink">
      <header className={`sticky top-0 z-30 border-b border-navy-dark bg-navy text-white ${isEmpMobHome ? 'hidden sm:block' : 'block'}`}>
        <div className="mx-auto flex min-h-[64px] w-full max-w-[1440px] items-center justify-between gap-3 px-4 lg:px-6">
          <div className="flex items-center gap-3">
            {currentUser.role !== 'employee' && (
              <button type="button" onClick={() => setMobOpen(true)} aria-label="Open navigation menu" className="hdr-btn sm:hidden"><Menu className="h-6 w-6" strokeWidth={2} /></button>
            )}
            <button type="button" onClick={() => navigate(m.home)} className="flex min-h-[48px] items-center gap-2.5 rounded-lg px-1 text-left hover:bg-white/5">
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-white font-heading text-base font-bold text-navy">A</span>
              <span className="font-heading text-base font-semibold tracking-tight sm:text-lg">Akribiz HR Connect</span>
            </button>
            <span className="hidden rounded-full border border-white/20 bg-white/10 px-2.5 py-0.5 text-xs font-medium text-white/95 md:inline-flex">Demo data</span>
          </div>

          <form onSubmit={onSearch} className="hidden max-w-md flex-1 sm:block">
            <label htmlFor="global-search" className="sr-only">Search employees, requests, or announcements</label>
            <div className="relative">
              <Ic i={Search} c="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate" />
              <input id="global-search" type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder={m.searchPh} className="min-h-[40px] w-full rounded-full bg-white pl-10 pr-4 text-sm text-ink placeholder:text-slate focus:outline-none focus:ring-2 focus:ring-teal" />
            </div>
          </form>

          <div className="relative flex items-center gap-2">
            <button type="button" onClick={() => setNotifOpen(true)} aria-label={`Open notifications (${unreadNotificationsCount} unread)`} className="relative hdr-btn">
              <Bell className="h-5 w-5" strokeWidth={2} />
              {unreadNotificationsCount > 0 && <span className="absolute right-1.5 top-1.5 flex h-5 min-w-[20px] items-center justify-center rounded-full bg-amber px-1 text-[11px] font-bold text-[#1B2430]">{unreadNotificationsCount}</span>}
            </button>
            <button type="button" onClick={() => setMenuOpen((p) => !p)} aria-expanded={menuOpen} aria-haspopup="menu" className="flex min-h-[48px] items-center gap-2.5 rounded-lg px-2 py-1 text-left hover:bg-white/10">
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-teal font-heading text-sm font-semibold text-white">{currentUser.fullName.charAt(0).toUpperCase()}</span>
              <span className="hidden text-xs leading-tight sm:block"><span className="block font-semibold text-white">{currentUser.fullName} · {m.title}</span><span className="block text-white/75">{currentUser.branch} branch</span></span>
            </button>
            {menuOpen && (
              <div role="menu" className="absolute right-0 top-14 z-50 w-64 rounded-card border border-[#DCE3EC] bg-white p-2 text-ink shadow-xl">
                <div className="row-b px-3 py-2"><p className="text-sm font-semibold text-ink">{currentUser.fullName}</p><p className="meta">{currentUser.employeeId} · {m.title}</p><div className="mt-2"><DemoDataBadge compact /></div></div>
                <div className="row-b py-1.5">
                  <p className="px-3 py-1 text-[11px] font-semibold uppercase tracking-wide text-slate">Demo Role Switcher</p>
                  {(['employee', 'hr', 'admin'] as Role[]).map((r) => (
                    <button key={r} type="button" role="menuitem" onClick={() => onSwitch(r)} className={`flex min-h-[44px] w-full items-center justify-between rounded-lg px-3 text-left text-sm ${currentUser.role === r ? 'bg-[#E6F4F1] font-semibold text-teal' : 'text-ink hover:bg-cloud'}`}>
                      <span>{ROLE_META[r].switcherLabel}</span>
                      {currentUser.role === r && <span className="text-xs">Active</span>}
                    </button>
                  ))}
                </div>
                <button type="button" role="menuitem" onClick={() => { setMenuOpen(false); logout(); navigate('/login'); }} className="mt-1 flex min-h-[48px] w-full items-center gap-2 rounded-lg px-3 text-left text-sm font-medium text-danger hover:bg-[#FDECEC]">
                  <Ic i={LogOut} /><span>Sign out</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      <div className="mx-auto flex max-w-[1440px]">
        <aside aria-label="Primary navigation" className={`hidden shrink-0 border-r border-[#DCE3EC] bg-white sm:flex sm:flex-col ${expanded ? 'w-60' : 'w-24'} lg:w-60 min-h-[calc(100vh-64px)] transition-all duration-150`}>
          <div className="fjb row-b px-3 py-2 lg:hidden">
            <span className="meta font-semibold">{expanded ? 'Navigation' : 'Menu'}</span>
            <button type="button" onClick={() => setExpanded((v) => !v)} aria-label={expanded ? 'Collapse navigation rail' : 'Expand navigation rail'} className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-slate hover:bg-cloud hover:text-ink">
              {expanded ? <ChevronLeft className="h-5 w-5" strokeWidth={2} /> : <ChevronRight className="h-5 w-5" strokeWidth={2} />}
            </button>
          </div>
          <nav className="flex flex-1 flex-col gap-1 p-3">
            {navItems.map(([label, short, to, Icon, badge]) => (
              <NavLink key={to} to={to} aria-label={label} title={label} className={({ isActive }) => railCls(isActive)}>
                <Ic i={Icon} c="h-5 w-5 shrink-0" />
                <span className={expanded ? 'truncate' : 'text-[11px] leading-tight lg:text-sm lg:leading-normal'}>{expanded ? label : short ?? label}</span>
                {badge !== undefined && <span className="ml-auto inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-teal px-1.5 text-[11px] font-semibold text-white">{badge}</span>}
              </NavLink>
            ))}
          </nav>
          {currentUser.role === 'employee' && (
            <div className="border-t border-[#EEF2F7] p-3">
              <p className={`mb-1 px-3 text-[11px] font-semibold uppercase tracking-wide text-slate ${expanded ? 'block' : 'hidden lg:block'}`}>Self-service</p>
              {SELF_LINKS.map(([label, , to, Icon]) => (
                <NavLink key={to} to={to} className={({ isActive }) => railCls(isActive)}>
                  <Ic i={Icon} c="h-5 w-5 shrink-0" />
                  <span className={expanded ? '' : 'text-[11px] lg:text-sm'}>{label}</span>
                </NavLink>
              ))}
            </div>
          )}
        </aside>

        <main className={`min-w-0 flex-1 ${currentUser.role === 'employee' ? 'pb-24 sm:pb-8' : 'pb-8'}`}>
          <div className={`mx-auto w-full max-w-7xl ${isEmpMobHome ? 'sm:p-6 lg:p-8' : 'p-4 sm:p-6 lg:p-8'}`}>{children}</div>
        </main>
      </div>

      {currentUser.role === 'employee' && (
        <nav aria-label="Employee bottom navigation" className="safe-bottom fixed inset-x-0 bottom-0 z-30 border-t border-[#DCE3EC] bg-white sm:hidden">
          <div className="grid grid-cols-4">
            {navItems.map(([label, , to, Icon, badge]) => (
              <NavLink key={to} to={to} aria-label={label} title={label} className={({ isActive }) => `bot-link ${isActive ? 'text-teal font-semibold' : 'text-slate'}`}>
                <Ic i={Icon} c="h-5 w-5" /><span>{label}</span>
                {badge !== undefined && <span className="absolute right-4 top-2 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-teal px-1 text-[10px] font-bold text-white">{badge}</span>}
              </NavLink>
            ))}
          </div>
        </nav>
      )}

      {mobOpen && currentUser.role !== 'employee' && (
        <div className="fixed inset-0 z-50 flex bg-ink/50 sm:hidden" role="dialog" aria-modal="true" aria-label="Mobile navigation drawer" onClick={() => setMobOpen(false)}>
          <div className="flex h-full w-72 flex-col bg-white p-4 shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="fjb row-b mb-4 pb-3">
              <div><p className="font-heading text-base font-semibold text-navy">Akribiz HR Connect</p><p className="meta">{currentUser.fullName} · {m.title}</p></div>
              <button type="button" onClick={() => setMobOpen(false)} aria-label="Close navigation menu" className="inline-flex h-12 w-12 items-center justify-center rounded-lg text-slate hover:bg-cloud"><X className="h-5 w-5" strokeWidth={2} /></button>
            </div>
            <nav className="flex flex-1 flex-col gap-1 overflow-y-auto">
              {navItems.map(([label, , to, Icon, badge]) => (
                <NavLink key={to} to={to} onClick={() => setMobOpen(false)} className={({ isActive }) => `mob-link ${isActive ? 'bg-[#E6F4F1] font-semibold text-teal' : 'text-ink hover:bg-cloud'}`}>
                  <span className="flex items-center gap-3"><Ic i={Icon} c="h-5 w-5" /><span>{label}</span></span>
                  {badge !== undefined && <span className="rounded-full bg-teal px-2 py-0.5 text-xs font-semibold text-white">{badge}</span>}
                </NavLink>
              ))}
            </nav>
          </div>
        </div>
      )}

      <NotificationsDrawer open={notifOpen} onClose={() => setNotifOpen(false)} />
      <NotificationListener onOpen={() => setNotifOpen(true)} />
    </div>
  );
};

const NotificationListener: React.FC<{ onOpen: () => void }> = ({ onOpen }) => {
  useEffect(() => { const h = () => onOpen(); window.addEventListener('akribiz:open-notifications', h); return () => window.removeEventListener('akribiz:open-notifications', h); }, [onOpen]);
  return null;
};

export const openNotificationsPanel = () => { window.dispatchEvent(new Event('akribiz:open-notifications')); };
