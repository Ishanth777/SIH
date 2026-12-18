import React from 'react';

interface StatCardProps {
  label: string;
  value: string | number;
  subtitle?: string;
  subtext?: string;
  icon?: React.ReactNode;
  trend?: string;
  trendPositive?: boolean;
}

export const StatCard: React.FC<StatCardProps> = ({
  label,
  value,
  subtitle,
  subtext,
  icon,
  trend,
  trendPositive = true,
}) => {
  const displaySubtitle = subtitle || subtext;
  return (
    <div className="card-base card-hover p-5 sm:p-6 flex flex-col justify-between">
      <div className="flex items-center justify-between gap-3 mb-2">
        <span className="label-style text-[#475569]">{label}</span>
        {icon && <div className="text-[#0E2150] shrink-0">{icon}</div>}
      </div>

      <div className="my-1">
        <div className="font-heading font-black text-2xl sm:text-3xl text-[#0D1829] tracking-tight">
          {value}
        </div>
      </div>

      {(displaySubtitle || trend) && (
        <div className="flex items-center justify-between gap-2 text-xs mt-1.5 font-sans">
          {displaySubtitle && <span className="text-[#475569]">{displaySubtitle}</span>}
          {trend && (
            <span
              className={`font-heading font-bold text-[11px] shrink-0 ${
                trendPositive ? 'text-[#047857]' : 'text-[#B91C1C]'
              }`}
            >
              {trend}
            </span>
          )}
        </div>
      )}
    </div>
  );
};
