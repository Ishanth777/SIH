'use client';

import React, { useState, useEffect } from 'react';
import { SearchIcon, ChevronLeftIcon, ChevronRightIcon } from '../icons';
import { EmptyState } from './EmptyState';

export interface Column<T> {
  header: string;
  accessor?: keyof T | ((row: T) => React.ReactNode);
  className?: string;
}

export interface DataTableProps<T> {
  title?: string;
  subtitle?: string;
  columns: Column<T>[];
  data: T[];
  searchable?: boolean;
  searchPlaceholder?: string;
  searchFilterKey?: keyof T;
  searchValue?: (row: T) => string;
  rowKey?: (row: T, index: number) => string | number;
  filterTabs?: { label: string; value: string; count?: number }[];
  activeTab?: string;
  onTabChange?: (tab: string) => void;
  actions?: React.ReactNode;
  emptyTitle?: string;
  emptyDescription?: string;
  pageSize?: number;
}

function formatCellValue(value: unknown): React.ReactNode {
  if (value === null || value === undefined) return null;
  if (typeof value === 'string' || typeof value === 'number') return value;
  if (typeof value === 'boolean') return value ? 'Yes' : 'No';
  if (React.isValidElement(value)) return value;
  return String(value);
}

function extractRowSearchText(row: object): string {
  return Object.values(row)
    .filter(
      (val): val is string | number | boolean =>
        typeof val === 'string' || typeof val === 'number' || typeof val === 'boolean'
    )
    .map((val) => String(val))
    .join(' ')
    .toLowerCase();
}

function resolveRowKey<T extends object>(
  row: T,
  rowIdx: number,
  rowKey?: (row: T, index: number) => string | number
): string | number {
  if (rowKey) return rowKey(row, rowIdx);
  const maybeRecord = row as { id?: unknown };
  if (typeof maybeRecord.id === 'string' || typeof maybeRecord.id === 'number') {
    return maybeRecord.id;
  }
  return rowIdx;
}

export function DataTable<T extends object>({
  title,
  subtitle,
  columns,
  data,
  searchable = true,
  searchPlaceholder = 'Search records...',
  searchFilterKey,
  searchValue,
  rowKey,
  filterTabs,
  activeTab,
  onTabChange,
  actions,
  emptyTitle = 'No records found',
  emptyDescription = 'There are no items matching your criteria.',
  pageSize = 10,
}: DataTableProps<T>) {
  const [searchQuery, setSearchQuery] = useState('');
  const [currentPage, setCurrentPage] = useState(1);

  const normalizedQuery = searchQuery.trim().toLowerCase();

  // Filter Data by Search
  const filteredData = data.filter((row) => {
    if (!normalizedQuery) return true;
    if (searchValue) {
      return searchValue(row).toLowerCase().includes(normalizedQuery);
    }
    if (searchFilterKey) {
      const val = row[searchFilterKey];
      return String(val ?? '').toLowerCase().includes(normalizedQuery);
    }
    return extractRowSearchText(row).includes(normalizedQuery);
  });

  const totalPages = Math.max(1, Math.ceil(filteredData.length / pageSize));
  const safePage = Math.min(currentPage, totalPages);

  useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(totalPages);
    }
  }, [currentPage, totalPages]);

  const paginatedData = filteredData.slice((safePage - 1) * pageSize, safePage * pageSize);
  const showHeader = Boolean(
    title || searchable || (filterTabs && filterTabs.length > 0) || searchFilterKey || actions
  );

  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
      {/* Table Header Controls */}
      {showHeader && (
        <div className="p-4 sm:p-5 border-b border-slate-100 space-y-3.5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            {title && (
              <div>
                <h3 className="font-heading font-bold text-base text-[#0E2150]">{title}</h3>
                {subtitle && <p className="text-xs text-slate-600 mt-0.5">{subtitle}</p>}
              </div>
            )}
            <div className="flex items-center gap-3 sm:ml-auto">
              {/* Search Bar */}
              {searchable && (
                <div className="relative w-full sm:w-64">
                  <SearchIcon className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    placeholder={searchPlaceholder}
                    aria-label={searchPlaceholder}
                    value={searchQuery}
                    onChange={(e) => {
                      setSearchQuery(e.target.value);
                      setCurrentPage(1);
                    }}
                    className="w-full pl-9 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-[#0E2150] focus:bg-white text-slate-800 placeholder:text-slate-500"
                  />
                </div>
              )}
              {actions}
            </div>
          </div>

          {/* Filter Tabs */}
          {filterTabs && filterTabs.length > 0 && (
            <div className="flex items-center gap-1.5 border-t border-slate-100 pt-3 overflow-x-auto">
              {filterTabs.map((tab) => (
                <button
                  key={tab.value}
                  type="button"
                  onClick={() => {
                    onTabChange?.(tab.value);
                    setCurrentPage(1);
                  }}
                  className={`px-3 py-1 rounded-md text-xs font-semibold whitespace-nowrap transition-colors flex items-center gap-1.5 ${
                    activeTab === tab.value
                      ? 'bg-[#0E2150] text-white shadow-sm'
                      : 'text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  <span>{tab.label}</span>
                  {tab.count !== undefined && (
                    <span
                      className={`text-[10px] px-1.5 py-0.5 rounded-full ${
                        activeTab === tab.value ? 'bg-white/20 text-white' : 'bg-slate-200 text-slate-700'
                      }`}
                    >
                      {tab.count}
                    </span>
                  )}
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Table Content */}
      {paginatedData.length === 0 ? (
        <div className="p-8">
          <EmptyState title={emptyTitle} description={emptyDescription} />
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-700">
            <thead className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold uppercase tracking-wider text-slate-600 font-heading">
              <tr>
                {columns.map((col, idx) => (
                  <th key={`${col.header}-${idx}`} className={`py-3 px-4 sm:px-6 ${col.className || ''}`}>
                    {col.header}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {paginatedData.map((row, rowIdx) => (
                <tr key={resolveRowKey(row, rowIdx, rowKey)} className="hover:bg-slate-50/70 transition-colors">
                  {columns.map((col, colIdx) => (
                    <td key={`${col.header}-${colIdx}`} className={`py-3.5 px-4 sm:px-6 ${col.className || ''}`}>
                      {typeof col.accessor === 'function'
                        ? col.accessor(row)
                        : col.accessor
                        ? formatCellValue(row[col.accessor])
                        : null}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Pagination Footer */}
      {filteredData.length > pageSize && (
        <div className="p-4 border-t border-slate-100 flex items-center justify-between text-xs text-slate-600">
          <div>
            Showing {(safePage - 1) * pageSize + 1} to{' '}
            {Math.min(safePage * pageSize, filteredData.length)} of {filteredData.length} entries
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              aria-label="Previous page"
              onClick={() => setCurrentPage((p) => Math.max(Math.min(p, totalPages) - 1, 1))}
              disabled={safePage === 1}
              className="p-1.5 rounded border border-slate-200 text-slate-700 disabled:opacity-40 disabled:cursor-not-allowed hover:bg-slate-50"
            >
              <ChevronLeftIcon className="w-4 h-4" />
            </button>
            <span className="px-2 font-medium">
              Page {safePage} of {totalPages}
            </span>
            <button
              type="button"
              aria-label="Next page"
              onClick={() => setCurrentPage((p) => Math.min(Math.min(p, totalPages) + 1, totalPages))}
              disabled={safePage === totalPages}
              className="p-1.5 rounded border border-slate-200 text-slate-700 disabled:opacity-40 disabled:cursor-not-allowed hover:bg-slate-50"
            >
              <ChevronRightIcon className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
