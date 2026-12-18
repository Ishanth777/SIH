'use client';

import React from 'react';
import { ServiceCatalogItem, ServiceCategoryCode } from '../../types/matching.types';
import { formatINR, formatRateUnit } from '../../lib/format';
import { EmptyState } from '../common/EmptyState';
import {
  ZapIcon,
  WrenchIcon,
  SparklesIcon,
  HeartPulseIcon,
  BriefcaseIcon,
} from '../icons';

interface ServiceCatalogGridProps {
  catalog: ServiceCatalogItem[];
  selectedId: string;
  onSelect: (id: string) => void;
  loading?: boolean;
}

function renderCategoryIcon(category: ServiceCategoryCode) {
  switch (category) {
    case 'ELECTRICIAN':
      return <ZapIcon className="w-5 h-5 text-[#0E2150]" />;
    case 'PLUMBER':
      return <WrenchIcon className="w-5 h-5 text-[#0E2150]" />;
    case 'CLEANER':
      return <SparklesIcon className="w-5 h-5 text-[#0E2150]" />;
    case 'CAREGIVER':
      return <HeartPulseIcon className="w-5 h-5 text-[#0E2150]" />;
    default:
      return <BriefcaseIcon className="w-5 h-5 text-[#0E2150]" />;
  }
}

export const ServiceCatalogGrid: React.FC<ServiceCatalogGridProps> = ({
  catalog,
  selectedId,
  onSelect,
  loading = false,
}) => {
  if (loading) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="h-32 bg-[#F1F5F9] rounded-[16px] animate-pulse" />
        ))}
      </div>
    );
  }

  if (catalog.length === 0) {
    return (
      <EmptyState
        title="No Service Categories Available"
        description="Cooperative service catalog entries could not be loaded right now. Please try again shortly."
      />
    );
  }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
      {catalog.map((item) => {
        const isSelected = selectedId === item.id;

        return (
          <button
            key={item.id}
            type="button"
            aria-pressed={isSelected}
            onClick={() => onSelect(item.id)}
            className={`p-4 text-left rounded-[16px] border transition-all duration-200 relative flex flex-col justify-between ${
              isSelected
                ? 'border-[#0E2150] bg-white ring-2 ring-[#0E2150]/20 shadow-md -translate-y-0.5'
                : 'border-[#E2E8F0] hover:border-[#CBD5E1] bg-white hover:-translate-y-0.5 hover:shadow-card-hover'
            }`}
          >
            <div>
              <div className="flex items-start justify-between mb-2.5">
                <span className="w-10 h-10 rounded-[10px] bg-[#F8FAFC] border border-[#E2E8F0] flex items-center justify-center shadow-sm">
                  {renderCategoryIcon(item.category)}
                </span>
                {isSelected ? (
                  <span className="badge-pill bg-[#D1FAE5] text-[#047857]">Selected</span>
                ) : (
                  <span className="badge-pill bg-[#F1F5F9] text-[#475569]">Verified Guild</span>
                )}
              </div>

              <div className="font-heading font-bold text-sm text-[#0D1829] leading-tight">
                {item.name}
              </div>
              {item.description && (
                <p className="font-sans text-xs text-[#475569] mt-1 line-clamp-2 leading-relaxed">
                  {item.description}
                </p>
              )}
            </div>

            <div className="font-sans text-xs text-[#475569] mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-between w-full">
              <span className="font-bold text-[#047857]">
                {formatINR(item.baseRateMin)} – {formatINR(item.baseRateMax)}
              </span>
              <span className="text-slate-600 text-[10px] uppercase font-bold">
                /{formatRateUnit(item.unit)}
              </span>
            </div>
          </button>
        );
      })}
    </div>
  );
};
