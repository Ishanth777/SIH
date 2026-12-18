'use client';

import React, { Suspense, useState, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  ShieldCheckIcon,
  LoaderIcon,
  BuildingIcon,
  UsersIcon,
  BriefcaseIcon,
  CheckCircleIcon,
  UserCheckIcon,
} from '../../components/icons';
import type { Role, ServiceCategoryCode } from '../../types/platform';
import { SERVICE_CATEGORIES, SOCIETIES_DATA } from '../../data/mock-data';
import { setSession } from '../../data/auth-store';

type RegisterRole = 'WORKER' | 'CUSTOMER' | 'SOCIETY';

function getRoleDestination(role: Role): string {
  switch (role) {
    case 'CUSTOMER':
      return '/customer';
    case 'WORKER':
      return '/worker';
    case 'SOCIETY_ADMIN':
      return '/society/dashboard';
    case 'FEDERATION_ADMIN':
      return '/federation';
    case 'SUPER_ADMIN':
      return '/admin';
  }
}

function formatIndianPhone(digits: string): string {
  if (digits.length !== 10) return digits;
  return `+91 ${digits.slice(0, 5)} ${digits.slice(5)}`;
}

function LoginContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [activeTab, setActiveTab] = useState<'LOGIN' | 'REGISTER'>('LOGIN');
  const [regRole, setRegRole] = useState<RegisterRole>('WORKER');

  // Login States
  const [selectedRole, setSelectedRole] = useState<Role>('CUSTOMER');
  const [phone, setPhone] = useState('9876543210');
  const [otp, setOtp] = useState('');
  const [step, setStep] = useState<'PHONE' | 'OTP'>('PHONE');
  const [resendCooldown, setResendCooldown] = useState(0);
  const [otpNotice, setOtpNotice] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Registration States
  const [regName, setRegName] = useState('');
  const [regPhone, setRegPhone] = useState('');
  const [regTrade, setRegTrade] = useState<ServiceCategoryCode>(SERVICE_CATEGORIES[0].code);
  const [regSocietyId, setRegSocietyId] = useState<string>(SOCIETIES_DATA[0].id);
  const [regNsqf, setRegNsqf] = useState('NSQF Level 5 (Master Certified)');
  const [regAddress, setRegAddress] = useState('');
  const [regCertNumber, setRegCertNumber] = useState('');
  const [regDpdpaConsent, setRegDpdpaConsent] = useState(false);
  const [regSuccess, setRegSuccess] = useState(false);

  // Sync URL query params (?tab=register&role=...)
  useEffect(() => {
    const tabParam = searchParams.get('tab')?.toUpperCase();
    const roleParam = searchParams.get('role')?.toUpperCase();

    if (tabParam === 'REGISTER') {
      setActiveTab('REGISTER');
      if (roleParam === 'WORKER') setRegRole('WORKER');
      else if (roleParam === 'CUSTOMER') setRegRole('CUSTOMER');
      else if (roleParam === 'SOCIETY' || roleParam === 'SOCIETY_ADMIN') setRegRole('SOCIETY');
    } else if (
      roleParam === 'CUSTOMER' ||
      roleParam === 'WORKER' ||
      roleParam === 'SOCIETY_ADMIN' ||
      roleParam === 'FEDERATION_ADMIN' ||
      roleParam === 'SUPER_ADMIN'
    ) {
      setSelectedRole(roleParam);
    }
  }, [searchParams]);

  // Resend OTP countdown timer
  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = setInterval(() => {
      setResendCooldown((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [resendCooldown]);

  const handleSendOtp = (e: React.FormEvent) => {
    e.preventDefault();
    const digits = phone.replace(/\D/g, '');
    if (!/^\d{10}$/.test(digits)) {
      setError('Please enter a valid 10-digit mobile number.');
      return;
    }
    setError('');
    setOtpNotice('');
    setLoading(true);
    setTimeout(() => {
      setLoading(false);
      setStep('OTP');
      setOtp('123456');
      setResendCooldown(30);
      setOtpNotice('Verification OTP sent via DLT SMS gateway (Demo OTP: 123456).');
    }, 500);
  };

  const handleResendOtp = () => {
    if (resendCooldown > 0 || loading) return;
    setError('');
    setOtp('123456');
    setResendCooldown(30);
    setOtpNotice('A new 6-digit OTP has been sent (Demo OTP: 123456).');
  };

  const handleVerifyOtp = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedOtp = otp.trim();
    if (!/^\d{6}$/.test(trimmedOtp)) {
      setError('Please enter a valid 6-digit numeric OTP.');
      return;
    }
    if (trimmedOtp !== '123456') {
      setError('Invalid OTP. Enter demo verification code 123456.');
      return;
    }
    setError('');
    setLoading(true);
    const digits = phone.replace(/\D/g, '');
    setSession({
      role: selectedRole,
      phone: formatIndianPhone(digits),
      dpdpaConsentAccepted: true,
    });
    setTimeout(() => {
      setLoading(false);
      router.push(getRoleDestination(selectedRole));
    }, 400);
  };

  const handleQuickDemo = (role: Role) => {
    setSelectedRole(role);
    setError('');
    setLoading(true);
    setSession({ role, dpdpaConsentAccepted: true });
    setTimeout(() => {
      router.push(getRoleDestination(role));
    }, 250);
  };

  const handleRegisterSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = regName.trim();
    const cleanPhone = regPhone.replace(/\D/g, '');

    if (cleanName.length < 2) {
      setError(
        regRole === 'SOCIETY'
          ? 'Please enter the cooperative society name.'
          : 'Please enter your full name.'
      );
      return;
    }
    if (!/^\d{10}$/.test(cleanPhone)) {
      setError('Please enter a valid 10-digit mobile number.');
      return;
    }
    if (regRole === 'CUSTOMER' && !regAddress.trim()) {
      setError('Please enter your household address or ward.');
      return;
    }
    if (regRole === 'SOCIETY' && !regCertNumber.trim()) {
      setError('Please enter your State Registration Certificate Number.');
      return;
    }
    if (!regDpdpaConsent) {
      setError('Affirmative DPDPA 2023 statutory consent is required to register.');
      return;
    }

    setError('');
    setLoading(true);

    const selectedSociety =
      SOCIETIES_DATA.find((s) => s.id === regSocietyId) || SOCIETIES_DATA[0];
    const selectedCategory =
      SERVICE_CATEGORIES.find((c) => c.code === regTrade) || SERVICE_CATEGORIES[0];
    const formattedPhone = formatIndianPhone(cleanPhone);

    setTimeout(() => {
      if (regRole === 'WORKER') {
        setSession({
          role: 'WORKER',
          name: cleanName,
          phone: formattedPhone,
          subtitle: `${selectedCategory.name} • ${selectedSociety.name}`,
          cooperativeId: selectedSociety.id,
          cooperativeName: selectedSociety.name,
          workerId: 'w-101',
          dpdpaConsentAccepted: true,
        });
      } else if (regRole === 'CUSTOMER') {
        setSession({
          role: 'CUSTOMER',
          name: cleanName,
          phone: formattedPhone,
          subtitle: regAddress.trim(),
          customerId: 'c-101',
          dpdpaConsentAccepted: true,
        });
      } else {
        setSession({
          role: 'SOCIETY_ADMIN',
          name: cleanName,
          phone: formattedPhone,
          subtitle: regCertNumber.trim(),
          cooperativeId: selectedSociety.id,
          cooperativeName: cleanName,
          dpdpaConsentAccepted: true,
        });
      }

      setLoading(false);
      setRegSuccess(true);

      setTimeout(() => {
        if (regRole === 'WORKER') router.push('/worker');
        else if (regRole === 'CUSTOMER') router.push('/customer');
        else router.push('/society/dashboard');
      }, 900);
    }, 500);
  };

  const roles: {
    role: Role;
    label: string;
    icon: React.ComponentType<React.SVGProps<SVGSVGElement>>;
    desc: string;
  }[] = [
    {
      role: 'CUSTOMER',
      label: 'Household',
      icon: UsersIcon,
      desc: 'Book verified artisans, track arrivals, and pay zero platform fee.',
    },
    {
      role: 'WORKER',
      label: 'Artisan',
      icon: BriefcaseIcon,
      desc: 'Receive nearby dispatches, earn 100% wages, and enroll in welfare.',
    },
    {
      role: 'SOCIETY_ADMIN',
      label: 'Society',
      icon: BuildingIcon,
      desc: 'Manage branch artisan rosters, disputes mediation, and forecasts.',
    },
    {
      role: 'FEDERATION_ADMIN',
      label: 'Federation',
      icon: ShieldCheckIcon,
      desc: 'Apex governance, KYC verification queue, and audit compliance.',
    },
    {
      role: 'SUPER_ADMIN',
      label: 'Admin',
      icon: UserCheckIcon,
      desc: 'Global platform supervision and PostgreSQL RLS monitoring.',
    },
  ];

  const activeRoleInfo = roles.find((r) => r.role === selectedRole) || roles[0];

  return (
    <div className="py-12 px-4 sm:px-6 lg:px-8 bg-[#F8FAFC]">
      <div className="sm:mx-auto sm:w-full sm:max-w-md space-y-2 text-center">
        <span className="text-xs font-bold uppercase tracking-wider text-[#047857]">
          Cooperative Access
        </span>
        <h1 className="text-2xl font-black font-heading text-[#0E2150] tracking-tight">
          Cooperative Role &amp; Access Portal
        </h1>
        <p className="text-xs text-slate-600">
          Sign in via DLT SMS OTP or register a new verified cooperative member.
        </p>
      </div>

      <div className="mt-6 sm:mx-auto sm:w-full sm:max-w-md">
        <div className="bg-white py-8 px-6 shadow-sm rounded-2xl border border-slate-200 space-y-6">
          {/* Main Mode Toggle: Sign In vs Register */}
          <div role="tablist" aria-label="Authentication mode" className="grid grid-cols-2 p-1 bg-slate-100 rounded-xl">
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'LOGIN'}
              onClick={() => {
                setActiveTab('LOGIN');
                setError('');
              }}
              className={`py-2 text-xs font-bold rounded-lg transition ${
                activeTab === 'LOGIN'
                  ? 'bg-white text-[#0E2150] shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Sign In &amp; Demo Access
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'REGISTER'}
              onClick={() => {
                setActiveTab('REGISTER');
                setError('');
              }}
              className={`py-2 text-xs font-bold rounded-lg transition ${
                activeTab === 'REGISTER'
                  ? 'bg-white text-[#0E2150] shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              New Registration
            </button>
          </div>

          {activeTab === 'LOGIN' ? (
            <>
              {/* Role Selector Tabs */}
              <div className="space-y-2.5">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-600 font-heading block">
                  Select Your Role
                </span>
                <div className="grid grid-cols-3 gap-2">
                  {roles.slice(0, 3).map((item) => {
                    const Icon = item.icon;
                    const isSel = selectedRole === item.role;
                    return (
                      <button
                        key={item.role}
                        type="button"
                        aria-pressed={isSel}
                        onClick={() => setSelectedRole(item.role)}
                        className={`p-2.5 rounded-xl border text-center transition flex flex-col items-center gap-1.5 ${
                          isSel
                            ? 'border-[#0E2150] bg-slate-50 text-[#0E2150] font-bold shadow-sm'
                            : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                        }`}
                      >
                        <Icon className={`w-4 h-4 ${isSel ? 'text-[#0E2150]' : 'text-slate-500'}`} />
                        <span className="text-xs">{item.label}</span>
                      </button>
                    );
                  })}
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {roles.slice(3).map((item) => {
                    const Icon = item.icon;
                    const isSel = selectedRole === item.role;
                    return (
                      <button
                        key={item.role}
                        type="button"
                        aria-pressed={isSel}
                        onClick={() => setSelectedRole(item.role)}
                        className={`p-2.5 rounded-xl border text-center transition flex items-center justify-center gap-2 ${
                          isSel
                            ? 'border-[#0E2150] bg-slate-50 text-[#0E2150] font-bold shadow-sm'
                            : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                        }`}
                      >
                        <Icon className={`w-4 h-4 ${isSel ? 'text-[#0E2150]' : 'text-slate-500'}`} />
                        <span className="text-xs">{item.label}</span>
                      </button>
                    );
                  })}
                </div>
                <p className="text-[11px] text-slate-600 bg-slate-50 border border-slate-200/70 rounded-lg px-3 py-2">
                  <strong className="text-[#0E2150]">{activeRoleInfo.label}:</strong>{' '}
                  {activeRoleInfo.desc}
                </p>
              </div>

              {/* OTP Authentication Form */}
              {step === 'PHONE' ? (
                <form onSubmit={handleSendOtp} className="space-y-4 pt-2 border-t border-slate-100">
                  <div>
                    <label
                      htmlFor="login-phone"
                      className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5 font-heading"
                    >
                      Mobile Number
                    </label>
                    <div className="relative">
                      <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-600">
                        +91
                      </span>
                      <input
                        id="login-phone"
                        type="tel"
                        inputMode="numeric"
                        maxLength={10}
                        value={phone}
                        onChange={(e) => setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                        placeholder="9876543210"
                        className="w-full pl-12 pr-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:outline-none focus:ring-1 focus:ring-[#0E2150] font-semibold text-slate-900 placeholder:text-slate-500"
                      />
                    </div>
                  </div>

                  {error && (
                    <p role="alert" className="text-xs text-rose-700 font-medium">
                      {error}
                    </p>
                  )}

                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full py-2.5 rounded-lg bg-[#0E2150] hover:bg-[#1A3470] disabled:opacity-60 disabled:cursor-not-allowed text-white text-xs font-bold shadow-sm transition flex items-center justify-center gap-2"
                  >
                    {loading ? <LoaderIcon className="w-4 h-4 animate-spin" /> : <span>Send Verification OTP</span>}
                  </button>
                </form>
              ) : (
                <form onSubmit={handleVerifyOtp} className="space-y-4 pt-2 border-t border-slate-100">
                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label
                        htmlFor="login-otp"
                        className="text-xs font-bold text-slate-700 uppercase tracking-wider font-heading"
                      >
                        Enter 6-Digit OTP
                      </label>
                      <button
                        type="button"
                        onClick={() => {
                          setStep('PHONE');
                          setError('');
                          setOtpNotice('');
                        }}
                        className="text-[11px] text-[#047857] font-bold hover:underline"
                      >
                        Change Phone
                      </button>
                    </div>
                    <input
                      id="login-otp"
                      type="text"
                      inputMode="numeric"
                      maxLength={6}
                      value={otp}
                      onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                      placeholder="123456"
                      className="w-full px-3 py-2 text-center text-base tracking-widest font-mono font-bold bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:outline-none focus:ring-1 focus:ring-[#0E2150] text-slate-900 placeholder:text-slate-500"
                    />
                    <div className="mt-2 flex items-center justify-between text-[11px] text-slate-600">
                      <span>{otpNotice || 'Demo OTP: 123456'}</span>
                      <button
                        type="button"
                        disabled={resendCooldown > 0 || loading}
                        onClick={handleResendOtp}
                        className="font-bold text-[#0E2150] disabled:text-slate-400 hover:underline disabled:no-underline disabled:cursor-not-allowed shrink-0 ml-2"
                      >
                        {resendCooldown > 0 ? `Resend in ${resendCooldown}s` : 'Resend OTP'}
                      </button>
                    </div>
                  </div>

                  {error && (
                    <p role="alert" className="text-xs text-rose-700 font-medium">
                      {error}
                    </p>
                  )}

                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full py-2.5 rounded-lg bg-[#059669] hover:bg-[#047857] disabled:opacity-60 disabled:cursor-not-allowed text-white text-xs font-bold shadow-sm transition flex items-center justify-center gap-2"
                  >
                    {loading ? <LoaderIcon className="w-4 h-4 animate-spin" /> : <span>Verify OTP &amp; Enter Portal</span>}
                  </button>
                </form>
              )}
            </>
          ) : (
            /* New Registration Form with Affirmative DPDPA 2023 Compliance */
            <div className="space-y-4">
              <div
                role="tablist"
                aria-label="Registration role"
                className="flex items-center justify-between gap-1 p-1 bg-slate-100 rounded-xl text-xs font-bold"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={regRole === 'WORKER'}
                  onClick={() => {
                    setRegRole('WORKER');
                    setError('');
                  }}
                  className={`flex-1 py-1.5 rounded-lg transition ${
                    regRole === 'WORKER' ? 'bg-white text-[#0E2150] shadow-sm' : 'text-slate-600'
                  }`}
                >
                  Artisan / Worker
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={regRole === 'CUSTOMER'}
                  onClick={() => {
                    setRegRole('CUSTOMER');
                    setError('');
                  }}
                  className={`flex-1 py-1.5 rounded-lg transition ${
                    regRole === 'CUSTOMER' ? 'bg-white text-[#0E2150] shadow-sm' : 'text-slate-600'
                  }`}
                >
                  Household
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={regRole === 'SOCIETY'}
                  onClick={() => {
                    setRegRole('SOCIETY');
                    setError('');
                  }}
                  className={`flex-1 py-1.5 rounded-lg transition ${
                    regRole === 'SOCIETY' ? 'bg-white text-[#0E2150] shadow-sm' : 'text-slate-600'
                  }`}
                >
                  Society
                </button>
              </div>

              {regSuccess ? (
                <div className="p-4 bg-emerald-50 border border-emerald-300 rounded-xl text-center space-y-2 text-emerald-900 animate-in fade-in duration-200">
                  <CheckCircleIcon className="w-8 h-8 text-[#047857] mx-auto" />
                  <h4 className="font-heading font-bold text-sm">Registration Successful!</h4>
                  <p className="text-xs text-[#047857]">
                    Your cooperative record has been provisioned. Redirecting to your dashboard...
                  </p>
                </div>
              ) : (
                <form onSubmit={handleRegisterSubmit} className="space-y-3 pt-1">
                  <div>
                    <label
                      htmlFor="reg-name"
                      className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1 font-heading"
                    >
                      {regRole === 'SOCIETY' ? 'Society Name' : 'Full Name'}
                    </label>
                    <input
                      id="reg-name"
                      type="text"
                      required
                      value={regName}
                      onChange={(e) => setRegName(e.target.value)}
                      placeholder={
                        regRole === 'SOCIETY'
                          ? 'Koramangala Labour Cooperative Society'
                          : 'e.g. Anand Kumar'
                      }
                      className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:outline-none focus:ring-1 focus:ring-[#0E2150] font-semibold text-slate-900 placeholder:text-slate-500"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="reg-phone"
                      className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1 font-heading"
                    >
                      Mobile Number
                    </label>
                    <div className="relative">
                      <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-600">
                        +91
                      </span>
                      <input
                        id="reg-phone"
                        type="tel"
                        inputMode="numeric"
                        maxLength={10}
                        required
                        value={regPhone}
                        onChange={(e) => setRegPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                        placeholder="9876500000"
                        className="w-full pl-12 pr-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:outline-none focus:ring-1 focus:ring-[#0E2150] font-semibold text-slate-900 placeholder:text-slate-500"
                      />
                    </div>
                  </div>

                  {regRole === 'WORKER' && (
                    <>
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label
                            htmlFor="reg-trade"
                            className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1 font-heading"
                          >
                            Trade Skill
                          </label>
                          <select
                            id="reg-trade"
                            value={regTrade}
                            onChange={(e) => setRegTrade(e.target.value as ServiceCategoryCode)}
                            className="w-full px-2.5 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg font-semibold text-slate-900"
                          >
                            {SERVICE_CATEGORIES.map((cat) => (
                              <option key={cat.id} value={cat.code}>
                                {cat.name}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <label
                            htmlFor="reg-nsqf"
                            className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1 font-heading"
                          >
                            NSQF Skill Level
                          </label>
                          <select
                            id="reg-nsqf"
                            value={regNsqf}
                            onChange={(e) => setRegNsqf(e.target.value)}
                            className="w-full px-2.5 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg font-semibold text-slate-900"
                          >
                            <option>NSQF Level 5 (Master Certified)</option>
                            <option>NSQF Level 4 (Guild Verified)</option>
                            <option>Apprentice (Guild Training)</option>
                          </select>
                        </div>
                      </div>

                      <div>
                        <label
                          htmlFor="reg-society"
                          className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1 font-heading"
                        >
                          Affiliated Cooperative Society
                        </label>
                        <select
                          id="reg-society"
                          value={regSocietyId}
                          onChange={(e) => setRegSocietyId(e.target.value)}
                          className="w-full px-2.5 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg font-semibold text-slate-900"
                        >
                          {SOCIETIES_DATA.map((society) => (
                            <option key={society.id} value={society.id}>
                              {society.name} ({society.district})
                            </option>
                          ))}
                        </select>
                      </div>
                    </>
                  )}

                  {regRole === 'CUSTOMER' && (
                    <div>
                      <label
                        htmlFor="reg-address"
                        className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1 font-heading"
                      >
                        Household Address / Ward
                      </label>
                      <input
                        id="reg-address"
                        type="text"
                        required
                        value={regAddress}
                        onChange={(e) => setRegAddress(e.target.value)}
                        placeholder="House / Flat No, Sector, Bengaluru"
                        className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg font-semibold text-slate-900 placeholder:text-slate-500"
                      />
                    </div>
                  )}

                  {regRole === 'SOCIETY' && (
                    <div>
                      <label
                        htmlFor="reg-cert"
                        className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1 font-heading"
                      >
                        State Registration Certificate Number
                      </label>
                      <input
                        id="reg-cert"
                        type="text"
                        required
                        value={regCertNumber}
                        onChange={(e) => setRegCertNumber(e.target.value)}
                        placeholder="COOP/BLR/2024/774"
                        className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg font-semibold text-slate-900 placeholder:text-slate-500"
                      />
                    </div>
                  )}

                  {/* DPDPA 2023 Affirmative Consent Checkbox */}
                  <div className="pt-2">
                    <label
                      htmlFor="reg-dpdpa-consent"
                      className="flex items-start gap-2 text-[11px] text-slate-600 leading-snug cursor-pointer"
                    >
                      <input
                        id="reg-dpdpa-consent"
                        type="checkbox"
                        checked={regDpdpaConsent}
                        onChange={(e) => setRegDpdpaConsent(e.target.checked)}
                        className="mt-0.5 rounded border-slate-300 text-[#0E2150] focus:ring-[#0E2150]"
                      />
                      <span>
                        I consent to cooperative trade verification &amp; statutory record keeping under the{' '}
                        <strong className="text-slate-900">
                          Digital Personal Data Protection Act (DPDPA) 2023
                        </strong>
                        .
                      </span>
                    </label>
                  </div>

                  {error && (
                    <p role="alert" className="text-xs text-rose-700 font-medium">
                      {error}
                    </p>
                  )}

                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full py-2.5 rounded-lg bg-[#059669] hover:bg-[#047857] disabled:opacity-60 disabled:cursor-not-allowed text-white text-xs font-bold shadow-sm transition flex items-center justify-center gap-2"
                  >
                    {loading ? (
                      <LoaderIcon className="w-4 h-4 animate-spin" />
                    ) : (
                      <span>Complete Registration &amp; Enter</span>
                    )}
                  </button>
                </form>
              )}
            </div>
          )}

          {/* Quick Demo Shortcuts */}
          <div className="pt-4 border-t border-slate-100 space-y-2">
            <span className="text-[10px] uppercase font-bold text-slate-600 block text-center">
              Direct Role Entry (Quick Demo Access)
            </span>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                disabled={loading}
                onClick={() => handleQuickDemo('CUSTOMER')}
                className="p-2 rounded-lg bg-slate-50 hover:bg-slate-100 border border-slate-200 text-left text-xs font-semibold text-slate-700 transition disabled:opacity-60"
              >
                Customer Hub →
              </button>
              <button
                type="button"
                disabled={loading}
                onClick={() => handleQuickDemo('WORKER')}
                className="p-2 rounded-lg bg-slate-50 hover:bg-slate-100 border border-slate-200 text-left text-xs font-semibold text-slate-700 transition disabled:opacity-60"
              >
                Worker Desk →
              </button>
              <button
                type="button"
                disabled={loading}
                onClick={() => handleQuickDemo('SOCIETY_ADMIN')}
                className="p-2 rounded-lg bg-slate-50 hover:bg-slate-100 border border-slate-200 text-left text-xs font-semibold text-slate-700 transition disabled:opacity-60"
              >
                Society Admin →
              </button>
              <button
                type="button"
                disabled={loading}
                onClick={() => handleQuickDemo('FEDERATION_ADMIN')}
                className="p-2 rounded-lg bg-slate-50 hover:bg-slate-100 border border-slate-200 text-left text-xs font-semibold text-slate-700 transition disabled:opacity-60"
              >
                Federation Apex →
              </button>
            </div>
            <button
              type="button"
              disabled={loading}
              onClick={() => handleQuickDemo('SUPER_ADMIN')}
              className="w-full py-1.5 rounded-lg bg-slate-50 hover:bg-slate-100 border border-slate-200 text-center text-xs font-semibold text-slate-700 transition disabled:opacity-60"
            >
              Super Admin Matrix →
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="py-16 flex items-center justify-center text-xs font-semibold text-slate-600">
          Loading Cooperative Portal...
        </div>
      }
    >
      <LoginContent />
    </Suspense>
  );
}
