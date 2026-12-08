/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Lock, Monitor, RotateCcw, Smartphone, X } from 'lucide-react';
import { PlatformProvider, usePlatform } from './context/PlatformContext';
import { MobileFrame, MonitorFrame } from './components/DeviceFrames';
import { CustomerPortal } from './portals/CustomerPortal';
import { MedicalStorePortal } from './portals/MedicalStorePortal';
import { DistributorPortal } from './portals/DistributorPortal';
import { SuperAdminPortal } from './portals/SuperAdminPortal';
import { ThemeKey, UserRole } from './types/pharmacy';

const ROLES: { id: UserRole; label: string; url: string; mobileSupported: boolean }[] = [
  { id: 'customer', label: 'Customer', url: 'https://medbridge.in/shop', mobileSupported: true },
  { id: 'store', label: 'Medical Store', url: 'https://store.medbridge.in/dashboard', mobileSupported: true },
  { id: 'distributor', label: 'Distributor', url: 'https://distributor.medbridge.in/orders', mobileSupported: true },
  { id: 'admin', label: 'Super Admin', url: 'https://admin.medbridge.in/overview', mobileSupported: false },
];

const THEMES: { id: ThemeKey; label: string; swatch: string }[] = [
  { id: 'green', label: 'Green', swatch: '#059669' },
  { id: 'teal', label: 'Teal', swatch: '#0D9488' },
  { id: 'blue', label: 'Blue', swatch: '#2563EB' },
  { id: 'indigo', label: 'Indigo', swatch: '#4F46E5' },
  { id: 'purple', label: 'Purple', swatch: '#7C3AED' },
  { id: 'red', label: 'Red', swatch: '#DC2626' },
  { id: 'orange', label: 'Orange', swatch: '#EA580C' },
  { id: 'slate', label: 'Slate', swatch: '#1E293B' },
];

function DemoShowcase() {
  const {
    theme,
    setTheme,
    role,
    setRole,
    device,
    setDevice,
    notifications,
    toasts,
    dismissToast,
    resetDemo,
    activeCustomer,
    activeStoreStaff,
    activeDistributorStaff,
    isAdminLoggedIn,
    logoutCustomer,
    logoutStoreStaff,
    logoutDistributorStaff,
    logoutAdmin,
  } = usePlatform();

  const [monitorExpanded, setMonitorExpanded] = useState(false);

  const activeRoleMeta = ROLES.find((r) => r.id === role) || ROLES[0];
  const effectiveDevice = activeRoleMeta.mobileSupported ? device : 'desktop';

  const isCurrentLoggedIn =
    role === 'customer'
      ? Boolean(activeCustomer)
      : role === 'store'
        ? Boolean(activeStoreStaff)
        : role === 'distributor'
          ? Boolean(activeDistributorStaff)
          : isAdminLoggedIn;

  const triggerCurrentLogout = () => {
    if (role === 'customer') logoutCustomer();
    else if (role === 'store') logoutStoreStaff();
    else if (role === 'distributor') logoutDistributorStaff();
    else logoutAdmin();
  };

  const renderPortal = (isMobile: boolean) => {
    switch (role) {
      case 'customer':
        return <CustomerPortal isMobile={isMobile} />;
      case 'store':
        return <MedicalStorePortal isMobile={isMobile} />;
      case 'distributor':
        return <DistributorPortal isMobile={isMobile} />;
      case 'admin':
        return <SuperAdminPortal />;
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#ECEFF4] text-slate-900">
      {/* Top Bar: Clean 3-Zone Contract */}
      <header className="shrink-0 h-14 px-4 sm:px-6 bg-white border-b border-slate-200/90 flex items-center justify-between gap-4 sm:gap-8">
        <span className="text-lg font-display font-bold tracking-tight text-brand whitespace-nowrap shrink-0">
          MedBridge
        </span>

        <nav
          className="flex items-center gap-1 sm:gap-6 overflow-x-auto no-scrollbar"
          aria-label="Platform roles"
        >
          {ROLES.map((r) => {
            const active = role === r.id;
            const unread = notifications.filter((n) => n.role === r.id && !n.read).length;
            return (
              <button
                key={r.id}
                type="button"
                onClick={() => {
                  setRole(r.id);
                  if (!r.mobileSupported) setMonitorExpanded(false);
                }}
                className={`relative px-2 sm:px-0 py-1.5 text-xs sm:text-sm font-medium whitespace-nowrap shrink-0 border-b-2 transition-colors ${
                  active
                    ? 'text-slate-900 border-brand'
                    : 'text-slate-500 border-transparent hover:text-slate-900'
                }`}
              >
                {r.label}
                {unread > 0 && !active && (
                  <span className="ml-1 text-[10px] font-mono tabular-nums text-brand font-semibold">
                    ({unread})
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <button
          type="button"
          onClick={resetDemo}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-xs font-medium text-slate-700 transition-colors whitespace-nowrap shrink-0"
          title="Reset demo state"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Reset Demo</span>
        </button>
      </header>

      {/* Compact Showcase Toolbar: Device Frame + Login Screen Preview + 3 App Themes (Green / Blue / Red) */}
      <div className="shrink-0 px-4 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-3 border-b border-slate-200/70 bg-[#F5F7FA]">
        {/* Left: Device Frame Selector + Quick Login Screen Trigger */}
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="inline-flex p-0.5 rounded-lg bg-slate-200/80" role="group" aria-label="Device frame">
            <button
              type="button"
              disabled={!activeRoleMeta.mobileSupported}
              onClick={() => {
                setMonitorExpanded(false);
                setDevice('mobile');
              }}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                effectiveDevice === 'mobile'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              } disabled:opacity-40 disabled:cursor-not-allowed`}
            >
              <Smartphone className="w-3.5 h-3.5" />
              <span>Mobile App</span>
            </button>
            <button
              type="button"
              onClick={() => setDevice('desktop')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                effectiveDevice === 'desktop'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Monitor className="w-3.5 h-3.5" />
              <span>Website</span>
            </button>
          </div>
          {isCurrentLoggedIn && (
            <button
              type="button"
              onClick={triggerCurrentLogout}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700 transition-colors whitespace-nowrap shrink-0"
            >
              <Lock className="w-3.5 h-3.5 text-brand" />
              <span>Login Screen</span>
            </button>
          )}
          {!activeRoleMeta.mobileSupported && (
            <span className="text-xs text-slate-500 whitespace-nowrap">
              Super Admin is Website Only
            </span>
          )}
        </div>

        {/* Right: 8 Selectable Pharmacy App Themes */}
        <div className="flex items-center gap-2 max-w-full">
          <span className="text-xs text-slate-500 whitespace-nowrap shrink-0">App Theme</span>
          <div
            className="inline-flex p-0.5 rounded-lg bg-slate-200/80 overflow-x-auto no-scrollbar max-w-full"
            role="group"
            aria-label="App theme"
          >
            {THEMES.map((t) => {
              const active = theme === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTheme(t.id)}
                  aria-pressed={active}
                  title={`${t.label} theme`}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <span
                    className="w-3 h-3 rounded-full shrink-0 ring-1 ring-black/15"
                    style={{ backgroundColor: t.swatch }}
                    aria-hidden="true"
                  />
                  <span className={active ? 'inline' : 'hidden xl:inline'}>{t.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Interactive Device Frame Stage */}
      <div className="flex-1 flex flex-col items-center justify-center px-3 sm:px-6 py-3">
        {effectiveDevice === 'mobile' ? (
          <MobileFrame appLabel={activeRoleMeta.label}>
            {renderPortal(true)}
          </MobileFrame>
        ) : (
          <MonitorFrame
            url={
              isCurrentLoggedIn
                ? activeRoleMeta.url
                : `${new URL(activeRoleMeta.url).origin}/login`
            }
            portalLabel={activeRoleMeta.label}
            expanded={monitorExpanded}
            onToggleExpand={() => setMonitorExpanded((v) => !v)}
          >
            {renderPortal(false)}
          </MonitorFrame>
        )}
      </div>

      {/* Live Toast Feedback */}
      {toasts.length > 0 && (
        <div
          className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 max-w-sm pointer-events-none"
          aria-live="polite"
        >
          {toasts.map((t) => (
            <div
              key={t.id}
              className="pointer-events-auto bg-slate-900 text-white text-xs px-3.5 py-2.5 rounded-xl shadow-lg flex items-center justify-between gap-3"
            >
              <span className="leading-snug">{t.text}</span>
              <button
                type="button"
                onClick={() => dismissToast(t.id)}
                className="text-slate-400 hover:text-white shrink-0"
                aria-label="Dismiss notification"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <PlatformProvider>
      <DemoShowcase />
    </PlatformProvider>
  );
}
