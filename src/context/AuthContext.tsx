import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { hrService } from '../services/hrService';
import { HrStoreSnapshot, Role, UserAccount } from '../types/hr';

interface AuthContextValue {
  store: HrStoreSnapshot;
  currentUser: UserAccount | null;
  unreadNotificationsCount: number;
  unreadAnnouncementsCount: number;
  refresh: () => void;
  logout: () => void;
  switchDemoRole: (role: Role) => { ok: boolean; error?: string };
  resetDemoData: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [store, setStore] = useState<HrStoreSnapshot>(() => hrService.getSnapshot());

  useEffect(() => {
    return hrService.subscribe(() => {
      setStore(hrService.getSnapshot());
    });
  }, []);

  const currentUser = useMemo(() => {
    if (!store.activeUserId) return null;
    return store.users.find((u) => u.id === store.activeUserId) ?? null;
  }, [store]);

  const unreadNotificationsCount = useMemo(() => {
    if (!currentUser) return 0;
    return store.notifications.filter((n) => n.userId === currentUser.id && !n.read).length;
  }, [store.notifications, currentUser]);

  const unreadAnnouncementsCount = useMemo(() => {
    if (!currentUser) return 0;
    return store.announcements.filter((a) => !a.readBy.includes(currentUser.id)).length;
  }, [store.announcements, currentUser]);

  const value = useMemo<AuthContextValue>(
    () => ({
      store,
      currentUser,
      unreadNotificationsCount,
      unreadAnnouncementsCount,
      refresh: () => setStore(hrService.getSnapshot()),
      logout: () => hrService.logout(),
      switchDemoRole: (role: Role) => hrService.switchDemoRole(role),
      resetDemoData: () => hrService.resetDemoData(),
    }),
    [store, currentUser, unreadNotificationsCount, unreadAnnouncementsCount]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
