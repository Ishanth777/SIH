import React from 'react';
import Link from 'next/link';
import { BuildingIcon, ShieldCheckIcon, SparklesIcon } from '../../components/icons';

export default function ForCooperativesPage() {
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-16">
      {/* Header */}
      <div className="max-w-3xl space-y-3">
        <span className="text-xs font-bold uppercase tracking-wider text-[#047857]">
          For Registered Cooperative Societies
        </span>
        <h1 className="text-3xl sm:text-4xl font-black font-heading text-[#0E2150] tracking-tight">
          Digital Public Infrastructure for Cooperative Societies
        </h1>
        <p className="text-sm text-slate-600 leading-relaxed">
          Transform your local labour or artisan cooperative into a high-technology digital enterprise. BharatGig gives societies complete administrative autonomy with PostGIS geospatial dispatch, advisory AI demand forecasting, and real-time ledger auditing.
        </p>
      </div>

      {/* Society Capabilities */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        <div className="bg-white rounded-xl border border-slate-200 p-6 space-y-3">
          <BuildingIcon className="w-8 h-8 text-[#0E2150]" />
          <h3 className="font-heading font-bold text-base text-[#0E2150]">
            Multi-Tenant RLS Autonomy
          </h3>
          <p className="text-xs text-slate-600 leading-relaxed">
            Database-level Row-Level Security (RLS) ensures that your cooperative society&apos;s data, member records, and financial ledgers remain completely isolated and strictly confidential.
          </p>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-6 space-y-3">
          <SparklesIcon className="w-8 h-8 text-[#047857]" />
          <h3 className="font-heading font-bold text-base text-[#0E2150]">
            AI Demand Forecasting
          </h3>
          <p className="text-xs text-slate-600 leading-relaxed">
            Anticipate household service surges up to 5 days in advance across your district. Advisory projections help staff shifts optimally while deterministic matching stays independent.
          </p>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-6 space-y-3">
          <ShieldCheckIcon className="w-8 h-8 text-[#0E2150]" />
          <h3 className="font-heading font-bold text-base text-[#0E2150]">
            Digital Ombudsman Desk
          </h3>
          <p className="text-xs text-slate-600 leading-relaxed">
            Resolve billing or service disputes transparently with immutable dispatch GPS logs, customer feedback history, and cooperative arbitration tools.
          </p>
        </div>
      </div>

      {/* CTA */}
      <div className="bg-slate-900 rounded-2xl p-8 text-white flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
        <div className="space-y-2">
          <h3 className="font-heading font-bold text-xl text-white">
            Access Cooperative Administration
          </h3>
          <p className="text-xs text-slate-300">
            Register a new society with the state federation or open your branch &amp; apex governance portals.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <Link
            href="/login?tab=register&role=SOCIETY_ADMIN"
            className="px-5 py-3 rounded-xl bg-[#059669] hover:bg-[#047857] text-white text-xs font-bold whitespace-nowrap shadow-sm transition"
          >
            Register Cooperative Society
          </Link>
          <Link
            href="/society/dashboard"
            className="px-5 py-3 rounded-xl bg-white/10 hover:bg-white/15 border border-white/20 text-white text-xs font-bold whitespace-nowrap transition"
          >
            Society Operations
          </Link>
          <Link
            href="/federation"
            className="px-5 py-3 rounded-xl bg-white/10 hover:bg-white/15 border border-white/20 text-white text-xs font-bold whitespace-nowrap transition"
          >
            Apex Federation
          </Link>
        </div>
      </div>
    </div>
  );
}
