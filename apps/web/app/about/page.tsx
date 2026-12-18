import React from 'react';
import Link from 'next/link';
import {
  ShieldCheckIcon,
  BuildingIcon,
  RupeeIcon,
  HeartPulseIcon,
  ArrowRightIcon,
} from '../../components/icons';

export default function AboutPage() {
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-16">
      {/* Header */}
      <div className="max-w-3xl space-y-3">
        <span className="text-xs font-bold uppercase tracking-wider text-[#047857]">
          About BharatGig &amp; Cooperative Bylaws
        </span>
        <h1 className="text-3xl sm:text-4xl font-black font-heading text-[#0E2150] tracking-tight">
          Cooperative Public Digital Infrastructure for Livelihoods
        </h1>
        <p className="text-sm text-slate-600 leading-relaxed">
          BharatGig was established to solve the systemic vulnerabilities in commercial gig work: excessive commission deductions, lack of social security, unfair algorithmic deactivation, and opaque pricing.
        </p>
      </div>

      {/* Principles */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        <div className="bg-white rounded-xl border border-slate-200 p-6 space-y-3">
          <div className="w-10 h-10 rounded-lg bg-emerald-50 text-[#047857] flex items-center justify-center font-bold">
            <ShieldCheckIcon className="w-5 h-5" />
          </div>
          <h3 className="font-heading font-bold text-base text-[#0E2150]">Cooperative Ownership</h3>
          <p className="text-xs text-slate-600 leading-relaxed">
            Unlike corporate gig platforms, BharatGig is non-extractive. Surplus margins are not siphoned as investor dividends; they are reinvested into worker healthcare, retirement funds, and apprenticeship training programs.
          </p>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-6 space-y-3">
          <div className="w-10 h-10 rounded-lg bg-navy-50 text-[#0E2150] flex items-center justify-center font-bold">
            <RupeeIcon className="w-5 h-5" />
          </div>
          <h3 className="font-heading font-bold text-base text-[#0E2150]">
            Standardized Fair Wage Bands
          </h3>
          <p className="text-xs text-slate-600 leading-relaxed">
            Rates are established through collective bargaining and guild consensus, protecting workers from hyper-deflation while assuring consumers of reasonable, predictable rates.
          </p>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-6 space-y-3">
          <div className="w-10 h-10 rounded-lg bg-amber-50 text-amber-800 flex items-center justify-center font-bold">
            <BuildingIcon className="w-5 h-5" />
          </div>
          <h3 className="font-heading font-bold text-base text-[#0E2150]">Multi-Tier Governance</h3>
          <p className="text-xs text-slate-600 leading-relaxed">
            The platform reflects the federal cooperative structure: State Apex Federations oversee policy and audit compliance, while registered Cooperative Societies administer local district operations.
          </p>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-6 space-y-3">
          <div className="w-10 h-10 rounded-lg bg-rose-50 text-rose-700 flex items-center justify-center font-bold">
            <HeartPulseIcon className="w-5 h-5" />
          </div>
          <h3 className="font-heading font-bold text-base text-[#0E2150]">
            Institutional Social Security
          </h3>
          <p className="text-xs text-slate-600 leading-relaxed">
            Every transaction automatically routes statutory welfare contributions into registered government schemes, including PMSBY, PMJJBY, and the State Unorganized Workers Welfare Board.
          </p>
        </div>
      </div>

      {/* Cooperative Bylaws Charter */}
      <section
        id="bylaws"
        className="bg-slate-50 rounded-2xl border border-slate-200 p-8 space-y-6 scroll-mt-24"
      >
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-[#047857]">
            Statutory Charter
          </span>
          <h2 className="text-2xl font-bold font-heading text-[#0E2150] mt-1">
            Cooperative Bylaws &amp; Member Protections
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-xs text-slate-700 leading-relaxed">
          <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-2">
            <h3 className="font-heading font-bold text-sm text-[#0E2150]">
              Article I — Wage &amp; Reserve Split
            </h3>
            <p>
              Customers pay 0% platform commission. 100% of the standardized labour fee is credited to the performing artisan, while cooperative societies allocate 1% from society reserves to worker medical and accident cover.
            </p>
          </div>
          <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-2">
            <h3 className="font-heading font-bold text-sm text-[#0E2150]">
              Article II — Tenant Isolation &amp; Privacy
            </h3>
            <p>
              Each cooperative society operates under database-enforced Row-Level Security (RLS). Aadhaar KYC records are processed strictly under DPDPA 2023 affirmative consent and stored in encrypted object storage.
            </p>
          </div>
          <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-2">
            <h3 className="font-heading font-bold text-sm text-[#0E2150]">
              Article III — Fair Dispatch &amp; Redressal
            </h3>
            <p>
              Job dispatch relies on transparent deterministic geo-matching (PostGIS ST_DWithin), never opaque AI gatekeeping. Every billing or service dispute receives human cooperative ombudsman review.
            </p>
          </div>
        </div>
      </section>

      {/* Bottom CTA */}
      <div className="bg-[#0E2150] rounded-2xl p-8 text-white flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
        <div className="space-y-2">
          <h3 className="font-heading font-bold text-xl text-white">
            Participate in the Cooperative Ecosystem
          </h3>
          <p className="text-xs text-slate-300">
            Book a verified artisan, enroll as a guild worker, or onboard your local cooperative society.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <Link
            href="/services"
            className="px-5 py-3 rounded-xl bg-[#059669] hover:bg-[#047857] text-white text-xs font-bold flex items-center gap-1.5 transition"
          >
            <span>Explore Services</span>
            <ArrowRightIcon className="w-3.5 h-3.5" />
          </Link>
          <Link
            href="/login?tab=register&role=SOCIETY_ADMIN"
            className="px-5 py-3 rounded-xl bg-white/10 hover:bg-white/15 border border-white/20 text-white text-xs font-bold transition"
          >
            Register Cooperative
          </Link>
        </div>
      </div>
    </div>
  );
}
