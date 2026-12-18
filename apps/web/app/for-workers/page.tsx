import React from 'react';
import Link from 'next/link';
import { RupeeIcon, HeartPulseIcon, UserCheckIcon } from '../../components/icons';
import { WELFARE_SCHEMES } from '../../data/mock-data';
import { formatIndianNumber } from '../../lib/format';

export default function ForWorkersPage() {
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-16">
      {/* Header */}
      <div className="max-w-3xl space-y-3">
        <span className="text-xs font-bold uppercase tracking-wider text-[#047857]">
          For Skilled Artisans &amp; Workers
        </span>
        <h1 className="text-3xl sm:text-4xl font-black font-heading text-[#0E2150] tracking-tight">
          Keep 100% of Your Hard-Earned Wages.
        </h1>
        <p className="text-sm text-slate-600 leading-relaxed">
          Commercial gig platforms deduct 20% to 35% of every job you complete. BharatGig is owned by your local cooperative society—meaning zero commission deducted from your labour wage, guaranteed social security, and democratic governance.
        </p>
      </div>

      {/* 3 Core Worker Pillars */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        <div className="bg-white rounded-xl border border-slate-200 p-6 space-y-3">
          <RupeeIcon className="w-8 h-8 text-[#047857]" />
          <h3 className="font-heading font-bold text-base text-[#0E2150]">Zero Commission Cut</h3>
          <p className="text-xs text-slate-600 leading-relaxed">
            100% of the customer&apos;s labour payment is disbursed directly to your bank account via UPI. Cooperatives fund welfare via a 1% Society Reserve allocation—never deducted from your wage.
          </p>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-6 space-y-3">
          <HeartPulseIcon className="w-8 h-8 text-rose-600" />
          <h3 className="font-heading font-bold text-base text-[#0E2150]">
            Cooperative Social Security
          </h3>
          <p className="text-xs text-slate-600 leading-relaxed">
            Automatic enrollment into Pradhan Mantri Suraksha Bima Yojana (PMSBY), family medical emergency aid, and state labour welfare funds.
          </p>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-6 space-y-3">
          <UserCheckIcon className="w-8 h-8 text-[#0E2150]" />
          <h3 className="font-heading font-bold text-base text-[#0E2150]">
            Cooperative Guild Membership
          </h3>
          <p className="text-xs text-slate-600 leading-relaxed">
            You are a voting shareholder in your Cooperative Society. Decisions regarding minimum fair wage bands and welfare allocations are made democratically.
          </p>
        </div>
      </div>

      {/* Welfare Schemes Showcase */}
      <div className="bg-slate-50 rounded-2xl border border-slate-200 p-8 space-y-6">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-[#047857]">
            Government &amp; Guild Backed
          </span>
          <h2 className="text-2xl font-bold font-heading text-[#0E2150] mt-1">
            Active Worker Welfare Schemes
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {WELFARE_SCHEMES.map((scheme) => (
            <div key={scheme.id} className="bg-white p-6 rounded-xl border border-slate-200 space-y-3">
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-[#047857] uppercase tracking-wider border border-emerald-200">
                {scheme.category}
              </span>
              <h4 className="font-heading font-bold text-sm text-[#0E2150]">{scheme.name}</h4>
              <p className="text-xs text-slate-600 leading-relaxed">{scheme.coverage}</p>
              <div className="pt-3 border-t border-slate-100 text-[11px] text-slate-600 space-y-1">
                <p>
                  <span className="font-semibold text-slate-800">Funding:</span> {scheme.premium}
                </p>
                <p>
                  <span className="font-semibold text-slate-800">Enrolled:</span>{' '}
                  {formatIndianNumber(scheme.enrolledWorkers)} Artisans
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* CTA */}
      <div className="bg-[#0E2150] rounded-2xl p-8 text-white flex flex-col sm:flex-row items-center justify-between gap-6">
        <div className="space-y-2">
          <h3 className="font-heading font-bold text-xl text-white">
            Join your local Cooperative Society
          </h3>
          <p className="text-xs text-slate-300">
            Submit your Aadhaar KYC and trade skills to get verified and start receiving service dispatches.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <Link
            href="/login?tab=register&role=WORKER"
            className="px-6 py-3 rounded-xl bg-[#059669] hover:bg-[#047857] text-white text-xs font-bold whitespace-nowrap shadow-sm transition"
          >
            Register as Artisan
          </Link>
          <Link
            href="/worker"
            className="px-5 py-3 rounded-xl bg-white/10 hover:bg-white/15 border border-white/20 text-white text-xs font-bold whitespace-nowrap transition"
          >
            Open Worker Desk
          </Link>
        </div>
      </div>
    </div>
  );
}
