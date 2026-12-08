import React, { useState } from 'react';
import { ArrowLeft, CheckCircle2, Eye, EyeOff, KeyRound, Lock, ShieldCheck, UserCheck } from 'lucide-react';
import { usePlatform } from '../context/PlatformContext';
import { UserRole } from '../types/pharmacy';

interface PortalAuthScreenProps {
  portal: UserRole;
  isMobile?: boolean;
}

type AuthView = 'login' | 'signup' | 'forgot';

export function PortalAuthScreen({ portal, isMobile = false }: PortalAuthScreenProps) {
  const {
    customers,
    storeStaff,
    distributorStaff,
    adminPassword,
    loginCustomer,
    registerCustomer,
    resetCustomerPassword,
    loginStoreStaff,
    resetStoreStaffPassword,
    loginDistributorStaff,
    resetDistributorStaffPassword,
    loginAdmin,
    resetAdminPassword,
    pushToast,
  } = usePlatform();

  const [view, setView] = useState<AuthView>('login');
  const [identifier, setIdentifier] = useState(
    portal === 'customer'
      ? 'karthik.s@example.in'
      : portal === 'store'
        ? 'senthil@arogyaplus.in'
        : portal === 'distributor'
          ? 'ramesh@apexpharmadist.in'
          : 'admin@medbridge.in'
  );
  const [password, setPassword] = useState(
    portal === 'customer'
      ? 'user123'
      : portal === 'store'
        ? 'store123'
        : portal === 'distributor'
          ? 'dist123'
          : adminPassword
  );
  const [showPw, setShowPw] = useState(false);
  const [error, setError] = useState('');

  // Customer Sign Up fields
  const [regName, setRegName] = useState('');
  const [regPhone, setRegPhone] = useState('+91 ');
  const [regEmail, setRegEmail] = useState('');
  const [regCity, setRegCity] = useState('Chennai');
  const [regPassword, setRegPassword] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [otpCode, setOtpCode] = useState('');

  // Forgot Password fields
  const [fpStep, setFpStep] = useState<1 | 2 | 3>(1);
  const [fpIdentifier, setFpIdentifier] = useState(identifier);
  const [fpOtp, setFpOtp] = useState('');
  const [fpNewPw, setFpNewPw] = useState('');

  const meta: Record<UserRole, { title: string; subtitle: string; policy: string }> = {
    customer: {
      title: 'Customer Portal',
      subtitle: 'Order genuine medicines with Online Payment or Cash on Delivery',
      policy: 'New customers can self-register with Mobile OTP verification.',
    },
    store: {
      title: 'Medical Store Login',
      subtitle: 'Sign in with your individual Store Owner or Staff credentials',
      policy:
        'Public sign-up is disabled. Super Admin issues the primary store login; Store Owner creates individual logins for each staff member so every bill & order tracks who handled it.',
    },
    distributor: {
      title: 'Distributor Login',
      subtitle: 'Manage wholesale purchase orders, dispatch & POD collections',
      policy:
        'Public sign-up is disabled. Distributor login credentials are created and issued exclusively by Super Admin.',
    },
    admin: {
      title: 'Super Admin Console',
      subtitle: 'Centralized platform governance, store & distributor login provisioning',
      policy: 'Authorized platform administrators only.',
    },
  };

  const quickAccounts =
    portal === 'customer'
      ? customers
          .filter((c) => c.status === 'Active')
          .slice(0, 3)
          .map((c) => ({
            label: c.name,
            sub: 'Customer',
            email: c.email,
            pw: c.password,
          }))
      : portal === 'store'
        ? storeStaff
            .filter((s) => s.status === 'Active')
            .map((s) => ({
              label: s.name,
              sub: `${s.role} · ${s.storeName}`,
              email: s.email,
              pw: s.password,
            }))
        : portal === 'distributor'
          ? distributorStaff
              .filter((d) => d.status === 'Active')
              .map((d) => ({
                label: d.name,
                sub: `${d.role} · ${d.distributorName}`,
                email: d.email,
                pw: d.password,
              }))
          : [{ label: 'Super Admin', sub: 'Central Admin', email: 'admin@medbridge.in', pw: adminPassword }];

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const res =
      portal === 'customer'
        ? loginCustomer(identifier, password)
        : portal === 'store'
          ? loginStoreStaff(identifier, password)
          : portal === 'distributor'
            ? loginDistributorStaff(identifier, password)
            : loginAdmin(identifier, password);
    if (!res.ok) setError(res.error || 'Unable to sign in.');
  };

  const handleSignup = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!otpSent) {
      if (!regName.trim() || !regPhone.trim() || !regEmail.trim() || !regPassword.trim()) {
        setError('Please complete all fields before requesting OTP.');
        return;
      }
      setOtpSent(true);
      setOtpCode('482910');
      pushToast('Demo OTP sent to mobile: 482910', 'info');
      return;
    }
    if (otpCode.trim().length < 4) {
      setError('Enter the 6-digit OTP sent to your mobile.');
      return;
    }
    const res = registerCustomer({
      name: regName,
      phone: regPhone,
      email: regEmail,
      password: regPassword,
      city: regCity,
    });
    if (!res.ok) setError(res.error || 'Could not register account.');
  };

  const handleForgotSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (fpStep === 1) {
      if (!fpIdentifier.trim()) {
        setError('Enter your registered email or mobile number.');
        return;
      }
      setFpStep(2);
      setFpOtp('739204');
      pushToast('Password reset OTP sent: 739204', 'info');
      return;
    }
    if (fpStep === 2) {
      if (fpNewPw.trim().length < 4) {
        setError('New password must be at least 4 characters.');
        return;
      }
      if (portal === 'admin') {
        resetAdminPassword(fpNewPw.trim());
        setPassword(fpNewPw.trim());
        setFpStep(3);
        return;
      }
      const res =
        portal === 'customer'
          ? resetCustomerPassword(fpIdentifier, fpNewPw.trim())
          : portal === 'store'
            ? resetStoreStaffPassword(fpIdentifier, fpNewPw.trim())
            : resetDistributorStaffPassword(fpIdentifier, fpNewPw.trim());
      if (!res.ok) {
        setError(res.error || 'Could not reset password.');
        return;
      }
      setIdentifier(fpIdentifier);
      setPassword(fpNewPw.trim());
      setFpStep(3);
    }
  };

  const headingByView: Record<AuthView, string> = {
    login:
      portal === 'customer'
        ? 'Sign in to your account'
        : portal === 'store'
          ? 'Store Owner & Staff Sign In'
          : portal === 'distributor'
            ? 'Distributor Staff Sign In'
            : 'Administrator Sign In',
    signup: 'Create your customer account',
    forgot: 'Reset your password',
  };

  return (
    <div
      className={`flex-1 min-h-0 w-full overflow-y-auto frame-scroll bg-[#F3F5F8] flex flex-col ${
        isMobile ? 'p-3.5' : 'p-6 sm:p-8'
      }`}
    >
      <div
        className={`w-full shrink-0 my-auto mx-auto ${
          isMobile
            ? 'max-w-md'
            : 'max-w-[920px] grid grid-cols-1 md:grid-cols-5 bg-white border border-slate-200 rounded-2xl shadow-sm'
        }`}
      >
        {/* Left Brand Panel on Desktop Website */}
        {!isMobile && (
          <div className="md:col-span-2 bg-brand-deep text-white p-6 lg:p-7 rounded-t-2xl md:rounded-t-none md:rounded-l-2xl flex flex-col justify-between gap-6">
            <div>
              <div className="flex items-center justify-between">
                <p className="text-lg font-display font-bold tracking-tight">MedBridge</p>
                <span className="text-[11px] font-medium text-white/70">Web Portal</span>
              </div>
              <h1 className="text-2xl font-display font-bold leading-snug mt-6 text-balance">
                {meta[portal].title}
              </h1>
              <p className="text-xs text-white/80 leading-relaxed mt-2">{meta[portal].subtitle}</p>
            </div>

            <div className="space-y-3 pt-5 border-t border-white/15 text-xs text-white/85">
              <div className="flex items-start gap-2.5">
                <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5 text-white" />
                <p className="leading-relaxed">{meta[portal].policy}</p>
              </div>
              {portal === 'store' && (
                <div className="flex items-start gap-2.5">
                  <UserCheck className="w-4 h-4 shrink-0 mt-0.5 text-white" />
                  <p className="leading-relaxed">
                    Every Rx verification, accepted order, GST bill, and COD collection stamps the logged-in staff member&apos;s name automatically.
                  </p>
                </div>
              )}
              {portal === 'distributor' && (
                <div className="flex items-start gap-2.5">
                  <UserCheck className="w-4 h-4 shrink-0 mt-0.5 text-white" />
                  <p className="leading-relaxed">
                    Every purchase order approval, dispatch note, and Pay on Delivery collection records the assigned staff member.
                  </p>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Right Form Card */}
        <div
          className={`${
            isMobile
              ? 'bg-white border border-slate-200 rounded-2xl p-4 space-y-3.5 shadow-xs'
              : 'md:col-span-3 p-6 lg:p-7 rounded-b-2xl md:rounded-b-none md:rounded-r-2xl bg-white space-y-4'
          }`}
        >
          {isMobile ? (
            <div>
              <p className="text-xs font-display font-bold text-brand">MedBridge</p>
              <h1 className="text-lg font-display font-bold text-slate-900 mt-0.5">
                {meta[portal].title}
              </h1>
              <p className="text-[11px] text-slate-500 leading-relaxed mt-0.5">
                {meta[portal].subtitle}
              </p>
            </div>
          ) : (
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-display font-bold text-slate-900">
                {headingByView[view]}
              </h2>
              {portal !== 'customer' && view === 'login' && (
                <span className="text-[11px] text-slate-500 shrink-0">Admin-issued login</span>
              )}
            </div>
          )}

          {/* Customer-only Sign In / Sign Up Switch */}
          {portal === 'customer' && view !== 'forgot' && (
            <div className="grid grid-cols-2 p-1 bg-slate-100 rounded-lg text-xs font-medium">
              <button
                type="button"
                onClick={() => {
                  setView('login');
                  setError('');
                }}
                className={`py-2 rounded-md transition-colors cursor-pointer ${
                  view === 'login' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => {
                  setView('signup');
                  setError('');
                }}
                className={`py-2 rounded-md transition-colors cursor-pointer ${
                  view === 'signup' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Sign Up (Register)
              </button>
            </div>
          )}

          {/* Non-customer provisioning notice on mobile */}
          {isMobile && portal !== 'customer' && view === 'login' && (
            <div className="p-2.5 rounded-lg bg-brand-soft border border-brand-border text-[11px] text-brand-text leading-relaxed">
              {meta[portal].policy}
            </div>
          )}

          {error && (
            <div className="px-3 py-2 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
              {error}
            </div>
          )}

          {/* LOGIN FORM */}
          {view === 'login' && (
            <form onSubmit={handleLogin} className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  {portal === 'admin' ? 'Admin Email' : 'Email or Mobile Number'}
                </label>
                <input
                  type="text"
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  className="w-full h-10 px-3 text-xs font-mono text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-brand"
                  placeholder="name@pharmacy.in"
                  required
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-medium text-slate-700">Password</label>
                  <button
                    type="button"
                    onClick={() => {
                      setFpIdentifier(identifier);
                      setFpStep(1);
                      setFpNewPw('');
                      setError('');
                      setView('forgot');
                    }}
                    className="text-[11px] font-medium text-brand hover:underline cursor-pointer"
                  >
                    Forgot Password?
                  </button>
                </div>
                <div className="relative">
                  <input
                    type={showPw ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full h-10 pl-3 pr-10 text-xs font-mono text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-brand"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPw((v) => !v)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                    aria-label="Toggle password visibility"
                  >
                    {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                className="w-full h-11 rounded-xl bg-brand hover:bg-brand-dark text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors shadow-xs cursor-pointer shrink-0"
              >
                <Lock className="w-4 h-4 shrink-0" />
                <span>Sign In</span>
              </button>

              {/* Quick Demo Account Selector */}
              <div className="pt-3 border-t border-slate-100 space-y-2">
                <p className="text-[11px] font-medium text-slate-500">
                  Demo Accounts · tap to auto-fill, then click Sign In
                </p>
                <div
                  className={`grid gap-1.5 ${
                    isMobile ? 'grid-cols-1' : 'grid-cols-1 sm:grid-cols-2'
                  } max-h-36 overflow-y-auto frame-scroll pr-0.5`}
                >
                  {quickAccounts.map((acc) => {
                    const selected = identifier.toLowerCase() === acc.email.toLowerCase();
                    return (
                      <button
                        key={acc.email}
                        type="button"
                        onClick={() => {
                          setIdentifier(acc.email);
                          setPassword(acc.pw);
                          setError('');
                        }}
                        className={`w-full px-2.5 py-2 rounded-lg border text-left transition-colors cursor-pointer ${
                          selected
                            ? 'border-brand bg-brand-soft'
                            : 'border-slate-200 bg-white hover:bg-slate-50'
                        }`}
                      >
                        <p className="text-xs font-semibold text-slate-900 truncate">{acc.label}</p>
                        <p className="text-[10px] text-slate-500 truncate">{acc.sub}</p>
                        <p className="text-[10px] font-mono text-slate-400 truncate mt-0.5">
                          {acc.email}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>
            </form>
          )}

          {/* CUSTOMER SELF SIGN-UP FORM */}
          {view === 'signup' && portal === 'customer' && (
            <form onSubmit={handleSignup} className="space-y-3">
              <div className={`grid gap-2.5 ${isMobile ? 'grid-cols-1' : 'grid-cols-2'}`}>
                <div>
                  <label className="block text-[11px] font-medium text-slate-700 mb-1">Full Name</label>
                  <input
                    type="text"
                    value={regName}
                    onChange={(e) => setRegName(e.target.value)}
                    placeholder="e.g. Suresh Babu"
                    className="w-full h-9 px-3 text-xs text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-brand"
                    required
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-slate-700 mb-1">Mobile Number</label>
                  <input
                    type="text"
                    value={regPhone}
                    onChange={(e) => setRegPhone(e.target.value)}
                    placeholder="+91 98400 12345"
                    className="w-full h-9 px-3 text-xs font-mono text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-brand"
                    required
                  />
                </div>
              </div>
              <div className={`grid gap-2.5 ${isMobile ? 'grid-cols-1' : 'grid-cols-2'}`}>
                <div>
                  <label className="block text-[11px] font-medium text-slate-700 mb-1">Email</label>
                  <input
                    type="email"
                    value={regEmail}
                    onChange={(e) => setRegEmail(e.target.value)}
                    placeholder="suresh@example.in"
                    className="w-full h-9 px-3 text-xs font-mono text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-brand"
                    required
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-slate-700 mb-1">City</label>
                  <input
                    type="text"
                    value={regCity}
                    onChange={(e) => setRegCity(e.target.value)}
                    className="w-full h-9 px-3 text-xs text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-brand"
                  />
                </div>
              </div>
              <div>
                <label className="block text-[11px] font-medium text-slate-700 mb-1">Create Password</label>
                <input
                  type="password"
                  value={regPassword}
                  onChange={(e) => setRegPassword(e.target.value)}
                  placeholder="Min 4 characters"
                  className="w-full h-9 px-3 text-xs font-mono text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-brand"
                  required
                />
              </div>

              {otpSent && (
                <div>
                  <label className="block text-[11px] font-medium text-emerald-700 mb-1">
                    Enter 6-digit Mobile OTP (Demo OTP: 482910)
                  </label>
                  <input
                    type="text"
                    value={otpCode}
                    onChange={(e) => setOtpCode(e.target.value)}
                    className="w-full h-9 px-3 text-xs font-mono text-slate-900 border border-brand rounded-lg bg-brand-soft focus:outline-none"
                  />
                </div>
              )}

              <button
                type="submit"
                className="w-full h-11 rounded-xl bg-brand hover:bg-brand-dark text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors shadow-xs cursor-pointer shrink-0"
              >
                {otpSent ? 'Verify OTP & Sign Up' : 'Send Mobile OTP & Sign Up'}
              </button>

              <p className="text-[11px] text-slate-500 text-center">
                Already have an account?{' '}
                <button
                  type="button"
                  onClick={() => {
                    setView('login');
                    setError('');
                  }}
                  className="text-brand font-medium hover:underline cursor-pointer"
                >
                  Sign In
                </button>
              </p>
            </form>
          )}

          {/* FORGOT PASSWORD FLOW */}
          {view === 'forgot' && (
            <form onSubmit={handleForgotSubmit} className="space-y-3.5">
              <button
                type="button"
                onClick={() => {
                  setView('login');
                  setError('');
                }}
                className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                Back to Sign In
              </button>

              <div>
                <h3 className="text-sm font-display font-bold text-slate-900 flex items-center gap-1.5">
                  <KeyRound className="w-4 h-4 text-brand" />
                  Forgot Password
                </h3>
                <p className="text-[11px] text-slate-500 mt-0.5 leading-relaxed">
                  Reset your password via OTP verification sent to your registered mobile or email.
                </p>
              </div>

              {fpStep === 1 && (
                <>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Registered Email or Mobile
                    </label>
                    <input
                      type="text"
                      value={fpIdentifier}
                      onChange={(e) => setFpIdentifier(e.target.value)}
                      className="w-full h-10 px-3 text-xs font-mono text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-brand"
                      required
                    />
                  </div>
                  <button
                    type="submit"
                    className="w-full h-11 rounded-xl bg-brand hover:bg-brand-dark text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors shadow-xs cursor-pointer shrink-0"
                  >
                    Submit & Send Reset OTP
                  </button>
                </>
              )}

              {fpStep === 2 && (
                <>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Verification OTP (Demo: 739204)
                    </label>
                    <input
                      type="text"
                      value={fpOtp}
                      onChange={(e) => setFpOtp(e.target.value)}
                      className="w-full h-10 px-3 text-xs font-mono text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-brand"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      New Password
                    </label>
                    <input
                      type="password"
                      value={fpNewPw}
                      onChange={(e) => setFpNewPw(e.target.value)}
                      placeholder="Enter new password"
                      className="w-full h-10 px-3 text-xs font-mono text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-brand"
                      required
                    />
                  </div>
                  <button
                    type="submit"
                    className="w-full h-11 rounded-xl bg-brand hover:bg-brand-dark text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors shadow-xs cursor-pointer shrink-0"
                  >
                    Submit & Update Password
                  </button>
                </>
              )}

              {fpStep === 3 && (
                <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-center space-y-2.5">
                  <CheckCircle2 className="w-6 h-6 text-emerald-700 mx-auto" />
                  <p className="text-xs font-semibold text-emerald-900">
                    Password updated successfully
                  </p>
                  <button
                    type="button"
                    onClick={() => setView('login')}
                    className="w-full h-10 rounded-xl bg-brand hover:bg-brand-dark text-white text-xs font-semibold transition-colors cursor-pointer"
                  >
                    Proceed to Sign In
                  </button>
                </div>
              )}
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
