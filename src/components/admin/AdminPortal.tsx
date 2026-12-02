import {
  BarChart3,
  Bell,
  Cloud,
  ExternalLink,
  Layers,
  LogOut,
  Menu,
  Package,
  Palette,
  Settings,
  Shield,
  ShoppingBag,
  Users,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  adminFetch,
  setInMemoryAdminToken,
  tryRestoreGoogleAdminSession,
} from '../../lib/adminFetch';
import {
  formatFirebaseErrorArabic,
  getPendingSyncCount,
  logoutGoogleWorkspace,
  signInWithGoogleCloud,
  subscribeAuthenticatedAnalytics,
  subscribeAuthenticatedOrders,
  subscribeFirebaseAuthUser,
  syncStorefrontSnapshotToFirestore,
} from '../../lib/firebase';
import { useStore } from '../../lib/storeContext';
import type { AdminRole } from '../../types/store';
import { AdminLogin } from './AdminLogin';
import { ADMIN_TABS, type AdminDashboardState, type AdminTabId } from './adminTypes';
import { TabCustomers } from './TabCustomers';
import { TabDashboard } from './TabDashboard';
import { TabNotificationsSheets } from './TabNotificationsSheets';
import { TabOrders } from './TabOrders';
import { TabPageBuilder } from './TabPageBuilder';
import { TabProducts } from './TabProducts';
import { TabSecurityBackup } from './TabSecurityBackup';
import { TabStoreSettings } from './TabStoreSettings';
import { TabThemeFonts } from './TabThemeFonts';

interface AuthStatus {
  authenticated: boolean;
  actor: string | null;
  email: string | null;
  role: AdminRole | null;
  setupRequired: boolean;
  envManaged: boolean;
}

const TAB_ICONS: Record<AdminTabId, typeof BarChart3> = {
  dashboard: BarChart3,
  orders: ShoppingBag,
  products: Package,
  customers: Users,
  theme: Palette,
  builder: Layers,
  notifications: Bell,
  settings: Settings,
  security: Shield,
};

export function AdminPortal() {
  const { navigate, setSettings, setProducts, setCustomPages } = useStore();
  const [authStatus, setAuthStatus] = useState<AuthStatus | null>(null);
  const [dashboard, setDashboard] = useState<AdminDashboardState | null>(null);
  const [activeTab, setActiveTab] = useState<AdminTabId>('dashboard');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [pendingSyncCount, setPendingSyncCount] = useState<number>(0);
  const [cloudEmail, setCloudEmail] = useState<string | null>(null);
  const [cloudSyncing, setCloudSyncing] = useState(false);
  const [cloudNotice, setCloudNotice] = useState<string | null>(null);
  const [dashboardLoadError, setDashboardLoadError] = useState<string | null>(null);
  const [loginNotice, setLoginNotice] = useState<string | null>(null);
  const inflightLoadRef = useRef<Promise<void> | null>(null);

  const loadAuthAndDashboard = useCallback(async () => {
    if (inflightLoadRef.current) {
      return inflightLoadRef.current;
    }

    const run = (async () => {
      try {
        setDashboardLoadError(null);
        setLoginNotice(null);

        let statusRes = await adminFetch('/api/admin/auth/status');
        let statusData = (await statusRes.json()) as AuthStatus;

        if (!statusData.authenticated) {
          const restored = await tryRestoreGoogleAdminSession();
          if (restored) {
            statusRes = await adminFetch('/api/admin/auth/status');
            statusData = (await statusRes.json()) as AuthStatus;
          }
        }

        if (statusData.authenticated) {
          const dashRes = await adminFetch('/api/admin/dashboard');
          if (dashRes.ok) {
            const dashData = (await dashRes.json()) as AdminDashboardState;
            setAuthStatus(statusData);
            setDashboard(dashData);
            setSettings(dashData.settings);
            setProducts(dashData.products);
            setCustomPages(dashData.customPages);
          } else if (dashRes.status === 401) {
            setInMemoryAdminToken(null);
            setAuthStatus({ ...statusData, authenticated: false });
            setDashboard(null);
            setLoginNotice('تعذر التحقق من جلسة الدخول الحالية. يرجى إعادة المحاولة.');
          } else {
            setAuthStatus(statusData);
            setDashboardLoadError('تعذر تحميل بيانات لوحة التحكم. يرجى المحاولة مجدداً.');
          }
        } else {
          setAuthStatus(statusData);
          setDashboard(null);
        }
      } catch {
        setAuthStatus((prev) =>
          prev ?? {
            authenticated: false,
            actor: null,
            email: null,
            role: null,
            setupRequired: false,
            envManaged: true,
          }
        );
        setDashboardLoadError('حدث انقطاع مؤقت في الاتصال بالخادم.');
      } finally {
        inflightLoadRef.current = null;
      }
    })();

    inflightLoadRef.current = run;
    return run;
  }, [setSettings, setProducts, setCustomPages]);

  useEffect(() => {
    void loadAuthAndDashboard();
  }, [loadAuthAndDashboard]);

  // Firestore real-time listeners when authenticated with Google Cloud
  useEffect(() => {
    if (!authStatus?.authenticated || !dashboard) return;
    const unsubOrders = subscribeAuthenticatedOrders((fsOrders) => {
      setDashboard((prev) => {
        if (!prev) return prev;
        const map = new Map(prev.orders.map((o) => [o.id, o]));
        for (const f of fsOrders) {
          const existing = map.get(f.id);
          const fTime = Date.parse(f.updatedAt || f.createdAt || '') || 0;
          const eTime = existing ? Date.parse(existing.updatedAt || existing.createdAt || '') || 0 : -1;
          if (!existing || fTime > eTime) {
            map.set(f.id, f);
          }
        }
        return {
          ...prev,
          orders: Array.from(map.values()).sort(
            (a, b) =>
              (Date.parse(b.createdAt || '') || 0) - (Date.parse(a.createdAt || '') || 0)
          ),
        };
      });
    });

    const unsubAnalytics = subscribeAuthenticatedAnalytics(
      (fsVisitors) => {
        setDashboard((prev) => {
          if (!prev) return prev;
          const map = new Map(prev.visitors.map((v) => [v.id, v]));
          for (const v of fsVisitors) {
            map.set(v.id, v);
          }
          return {
            ...prev,
            visitors: Array.from(map.values()).sort(
              (a, b) =>
                (Date.parse(b.createdAt || '') || 0) - (Date.parse(a.createdAt || '') || 0)
            ),
          };
        });
      },
      (fsLikes) => {
        setDashboard((prev) => {
          if (!prev) return prev;
          const map = new Map(prev.likes.map((l) => [l.id, l]));
          for (const l of fsLikes) {
            map.set(l.id, l);
          }
          return {
            ...prev,
            likes: Array.from(map.values()),
          };
        });
      }
    );

    return () => {
      unsubOrders?.();
      unsubAnalytics?.();
    };
  }, [authStatus?.authenticated, Boolean(dashboard), cloudEmail]);

  // Track Firebase Google Cloud Auth state
  useEffect(() => {
    return subscribeFirebaseAuthUser((user) => {
      setCloudEmail(user?.email || null);
    });
  }, []);

  // Pending sync queue counter refresh
  useEffect(() => {
    const id = window.setInterval(() => {
      setPendingSyncCount(getPendingSyncCount());
    }, 5000);
    return () => window.clearInterval(id);
  }, []);

  // Periodic Apps Script bidirectional sync every 25s when enabled
  useEffect(() => {
    const cfg = dashboard?.sheetsConfig;
    if (!authStatus?.authenticated || !cfg?.autoSyncEnabled || !cfg.appsScriptUrl) return;
    const ms = Math.max(15000, (cfg.syncIntervalSeconds || 25) * 1000);
    const id = window.setInterval(async () => {
      try {
        const res = await adminFetch('/api/admin/sheets/apps-script-sync', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ appsScriptUrl: cfg.appsScriptUrl }),
        });
        if (res.ok) {
          const data = (await res.json()) as {
            orders?: AdminDashboardState['orders'];
            sheetsConfig?: AdminDashboardState['sheetsConfig'];
          };
          setDashboard((prev) =>
            prev
              ? {
                  ...prev,
                  orders: data.orders || prev.orders,
                  sheetsConfig: data.sheetsConfig ?? prev.sheetsConfig,
                }
              : prev
          );
        }
      } catch {
        // Silent background interval failure
      }
    }, ms);
    return () => window.clearInterval(id);
  }, [authStatus?.authenticated, dashboard?.sheetsConfig?.autoSyncEnabled, dashboard?.sheetsConfig?.appsScriptUrl, dashboard?.sheetsConfig?.syncIntervalSeconds]);

  const handleLogout = async () => {
    await adminFetch('/api/admin/auth/logout', { method: 'POST' }).catch(() => undefined);
    setInMemoryAdminToken(null);
    await logoutGoogleWorkspace().catch(() => undefined);
    setDashboard(null);
    void loadAuthAndDashboard();
  };

  if (!authStatus) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#FAF6EE] text-sm text-[#6C645B]">
        جاري التحقق من جلسة الإدارة...
      </div>
    );
  }

  if (!authStatus.authenticated) {
    return (
      <AdminLogin
        status={authStatus}
        onAuthenticated={loadAuthAndDashboard}
        initialNotice={loginNotice}
      />
    );
  }

  if (!dashboard) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-[#FAF6EE] p-4 text-center text-sm text-[#6C645B]">
        <p>{dashboardLoadError || 'جاري تحميل بيانات لوحة التحكم...'}</p>
        {dashboardLoadError && (
          <button
            type="button"
            onClick={() => void loadAuthAndDashboard()}
            className="border border-[#8B6E43] bg-[#1E1C1A] px-5 py-2 text-xs font-semibold text-white"
          >
            إعادة المحاولة
          </button>
        )}
      </div>
    );
  }

  const allowedTabs = ADMIN_TABS.filter((t) => t.roles.includes(dashboard.role));
  const currentTabId = allowedTabs.some((t) => t.id === activeTab)
    ? activeTab
    : allowedTabs[0].id;

  const handleCloudConnectAndPublish = async (forceSwitch = false) => {
    if (!dashboard) return;
    setCloudSyncing(true);
    setCloudNotice(null);
    try {
      let currentEmail = cloudEmail;
      if (!currentEmail || forceSwitch) {
        if (forceSwitch) {
          await logoutGoogleWorkspace().catch(() => undefined);
        }
        const { user, idToken } = await signInWithGoogleCloud();
        const gsRes = await adminFetch('/api/admin/auth/google-session', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ idToken }),
        }).catch(() => null);
        if (gsRes?.ok) {
          const gsJson = (await gsRes.json().catch(() => ({}))) as { token?: string };
          if (gsJson.token) setInMemoryAdminToken(gsJson.token);
        }
        currentEmail = user.email || null;
        setCloudEmail(currentEmail);
      }

      const res = await syncStorefrontSnapshotToFirestore({
        settings: dashboard.settings,
        products: dashboard.products,
        customPages: dashboard.customPages,
      });
      setPendingSyncCount(getPendingSyncCount());
      setCloudNotice(
        res.synced
          ? `تم ربط Google Cloud وحفظ ونشر التحديثات (${res.productsCount} منتج، ${res.pagesCount} صفحة) عبر ${currentEmail || 'Google'}`
          : 'تعذر النشر السحابي.'
      );
    } catch (err) {
      setCloudNotice(formatFirebaseErrorArabic(err));
    } finally {
      setCloudSyncing(false);
    }
  };

  const updateDashboard = (patch: Partial<AdminDashboardState>) => {
    setDashboard((prev) => {
      if (!prev) return prev;
      const next = { ...prev, ...patch };
      if (patch.settings) setSettings(patch.settings);
      if (patch.products) setProducts(patch.products);
      if (patch.customPages) setCustomPages(patch.customPages);
      return next;
    });
  };

  return (
    <div className="flex min-h-screen bg-[#FAF6EE] text-[#1E1C1A]">
      {/* Mobile Sidebar Backdrop */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* RTL Sidebar */}
      <aside
        className={`fixed inset-y-0 right-0 z-50 flex w-64 flex-col border-l border-[#E5DDD0] bg-[#1E1C1A] text-white transition-transform lg:static lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : 'translate-x-full'
        }`}
      >
        <div className="flex items-center justify-between border-b border-neutral-800 px-5 py-4">
          <div>
            <p className="font-heading text-sm font-bold text-[#F4EBD9]">
              {dashboard.settings.storeName}
            </p>
            <p className="text-[11px] text-[#E6D5B8]">
              لوحة التحكم ({dashboard.role === 'super_admin' ? 'مدير عام' : dashboard.role === 'manager' ? 'مدير الطلبات' : 'محرر التصميم'})
            </p>
          </div>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="p-1 text-neutral-400 lg:hidden"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
          {allowedTabs.map((tab) => {
            const Icon = TAB_ICONS[tab.id];
            const active = currentTabId === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setActiveTab(tab.id);
                  setSidebarOpen(false);
                }}
                className={`flex w-full items-center gap-3 px-3.5 py-2.5 text-right text-xs font-semibold transition-colors ${
                  active
                    ? 'bg-[#8B6E43] text-white'
                    : 'text-neutral-300 hover:bg-neutral-800 hover:text-white'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="space-y-2 border-t border-neutral-800 p-3 text-xs">
          <button
            type="button"
            onClick={() => navigate('/')}
            className="flex w-full items-center justify-center gap-2 border border-neutral-700 py-2 text-neutral-200 hover:bg-neutral-800"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            <span>معاينة المتجر</span>
          </button>
          <button
            type="button"
            onClick={handleLogout}
            className="flex w-full items-center justify-center gap-2 border border-red-900/50 bg-red-950/30 py-2 text-red-300 hover:bg-red-950/60"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>تسجيل الخروج</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center justify-between border-b border-[#E5DDD0] bg-white px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="border border-[#E5DDD0] p-2 text-[#1E1C1A] lg:hidden"
              aria-label="فتح القائمة"
            >
              <Menu className="h-4 w-4" />
            </button>
            <h1 className="font-heading text-base font-bold sm:text-lg">
              {allowedTabs.find((t) => t.id === currentTabId)?.label}
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs text-[#6C645B]">
            <button
              type="button"
              disabled={cloudSyncing}
              onClick={() => void handleCloudConnectAndPublish(false)}
              className="inline-flex items-center gap-1.5 border border-[#D4BA90] bg-[#FAF6EE] px-3 py-1.5 font-semibold text-[#1E1C1A] transition-colors hover:bg-[#EDE4D5] disabled:opacity-50"
            >
              <Cloud className="h-3.5 w-3.5 text-[#8B6E43]" />
              <span>
                {cloudSyncing
                  ? 'جاري الحفظ السحابي...'
                  : cloudEmail
                  ? 'حفظ ونشر على Google Cloud'
                  : 'ربط Google Cloud وحفظ التحديثات'}
              </span>
            </button>
            {cloudEmail && (
              <button
                type="button"
                disabled={cloudSyncing}
                onClick={() => void handleCloudConnectAndPublish(true)}
                className="border border-[#E5DDD0] bg-white px-2.5 py-1.5 text-[11px] font-medium text-[#6C645B] hover:bg-[#FAF6EE]"
                title="تبديل حساب Google المتصل بالسحابة"
              >
                تبديل الحساب
              </button>
            )}
            {pendingSyncCount > 0 && (
              <span className="flex items-center gap-1 border border-amber-300 bg-amber-50 px-2 py-1 text-amber-800">
                طابور مزامنة ({pendingSyncCount})
              </span>
            )}
            <span className="hidden sm:inline">{cloudEmail || authStatus.actor || 'المشرف'}</span>
          </div>
        </header>

        {cloudNotice && (
          <div className="border-b border-[#D8C29E] bg-[#F4EBD9] px-4 py-2 text-xs font-semibold text-[#1E1C1A] sm:px-6">
            {cloudNotice}
          </div>
        )}

        <div className="flex-1 overflow-y-auto p-4 sm:p-6">
          {currentTabId === 'dashboard' && <TabDashboard data={dashboard} />}
          {currentTabId === 'orders' && (
            <TabOrders data={dashboard} onUpdate={updateDashboard} />
          )}
          {currentTabId === 'products' && (
            <TabProducts data={dashboard} onUpdate={updateDashboard} />
          )}
          {currentTabId === 'customers' && <TabCustomers data={dashboard} />}
          {currentTabId === 'theme' && (
            <TabThemeFonts data={dashboard} onUpdate={updateDashboard} />
          )}
          {currentTabId === 'builder' && (
            <TabPageBuilder data={dashboard} onUpdate={updateDashboard} />
          )}
          {currentTabId === 'notifications' && (
            <TabNotificationsSheets data={dashboard} onUpdate={updateDashboard} />
          )}
          {currentTabId === 'settings' && (
            <TabStoreSettings data={dashboard} onUpdate={updateDashboard} />
          )}
          {currentTabId === 'security' && (
            <TabSecurityBackup
              data={dashboard}
              onUpdate={updateDashboard}
              onReloadAll={loadAuthAndDashboard}
            />
          )}
        </div>
      </div>
    </div>
  );
}
