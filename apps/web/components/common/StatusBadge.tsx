import React from 'react';

export type StatusIntent =
  | 'PENDING'
  | 'MATCHED'
  | 'ASSIGNED'
  | 'ACCEPTED'
  | 'IN_PROGRESS'
  | 'UNDER_REVIEW'
  | 'IN_REVIEW'
  | 'PROCESSING'
  | 'COMPLETED'
  | 'CANCELLED'
  | 'OPEN'
  | 'RESOLVED'
  | 'ESCALATED'
  | 'DISPUTED'
  | 'VERIFIED'
  | 'REJECTED'
  | 'FAILED'
  | 'REFUNDED'
  | 'ONLINE'
  | 'OFFLINE'
  | 'ACTIVE'
  | 'ENROLLED'
  | 'ELIGIBLE'
  | 'LOW'
  | 'MEDIUM'
  | 'HIGH';

interface StatusBadgeProps {
  status: string;
  className?: string;
}

export const StatusBadge: React.FC<StatusBadgeProps> = ({ status, className = '' }) => {
  const normalized = status.trim().toUpperCase().replace(/[\s-]+/g, '_');

  const getColors = () => {
    switch (normalized) {
      case 'COMPLETED':
      case 'RESOLVED':
      case 'VERIFIED':
      case 'ONLINE':
      case 'ACTIVE':
      case 'ENROLLED':
      case 'ELIGIBLE':
      case 'LOW':
        return 'bg-[#D1FAE5] text-[#047857] border-[#059669]/25';
      case 'IN_PROGRESS':
      case 'ACCEPTED':
      case 'MATCHED':
      case 'ASSIGNED':
      case 'UNDER_REVIEW':
      case 'IN_REVIEW':
      case 'PROCESSING':
      case 'MEDIUM':
        return 'bg-[#FEF3C7] text-[#92400E] border-[#F59E0B]/25';
      case 'OPEN':
      case 'REJECTED':
      case 'CANCELLED':
      case 'OFFLINE':
      case 'ESCALATED':
      case 'DISPUTED':
      case 'FAILED':
      case 'HIGH':
        return 'bg-[#FEE2E2] text-[#B91C1C] border-[#EF4444]/25';
      case 'REFUNDED':
        return 'bg-[#E0E7FF] text-[#3730A3] border-[#6366F1]/25';
      case 'PENDING':
      default:
        return 'bg-[#F1F5F9] text-[#475569] border-[#CBD5E1]';
    }
  };

  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-heading font-extrabold uppercase tracking-wider border ${getColors()} ${className}`}
    >
      <span className="w-1.5 h-1.5 rounded-full mr-1.5 bg-current opacity-80" aria-hidden="true" />
      {status.replace(/_/g, ' ')}
    </span>
  );
};
