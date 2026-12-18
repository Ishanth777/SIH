'use client';

import React, { useState, useRef, useEffect } from 'react';
import Link from 'next/link';
import {
  BotIcon,
  SendIcon,
  SparklesIcon,
  ShieldCheckIcon,
  StarIcon,
  CheckCircleIcon,
  ArrowRightIcon,
  XIcon,
} from '../icons';
import { useLanguage } from '../../context/LanguageContext';
import { addBooking } from '../../data/bookings-store';
import { getWorkers } from '../../data/platform-store';
import { getSession } from '../../data/auth-store';
import { SERVICE_CATEGORIES } from '../../data/mock-data';
import { formatINR, formatCategoryLabel, getInitials } from '../../lib/format';
import type { CandidateWorker } from '../../types/matching.types';
import type { ServiceCategoryCode, WorkerProfile } from '../../types/platform';

export type { CandidateWorker };

export interface ChatMessage {
  id: string;
  sender: 'user' | 'assistant';
  text: string;
  timestamp: string;
  analysis?: {
    trade: string;
    categoryCode: ServiceCategoryCode;
    urgency: 'EMERGENCY' | 'SCHEDULED';
    zone: string;
  };
  recommendations?: CandidateWorker[];
  fallbackCategory?: ServiceCategoryCode;
}

const PROMPT_SUGGESTIONS = [
  'Emergency electrical circuit breaker sparking',
  'Water pipe leaking under bathroom sink',
  'Elderly patient mobility care for 4 hours',
  'Deep kitchen and bathroom sanitization',
];

function detectTradeAndUrgency(query: string): {
  categoryCode: ServiceCategoryCode | null;
  urgency: 'EMERGENCY' | 'SCHEDULED';
} {
  const lower = query.toLowerCase();

  let categoryCode: ServiceCategoryCode | null = null;
  if (
    /electr|spark|wire|wiring|mcb|fuse|circuit|short|fan|light|switch|inverter|बिजली|ವಿದ್ಯುತ್/.test(
      lower
    )
  ) {
    categoryCode = 'ELECTRICIAN';
  } else if (
    /plumb|pipe|leak|tap|drain|sink|toilet|tank|water|valve|नल|पाइप|प्लंबर|ನೀರು/.test(
      lower
    )
  ) {
    categoryCode = 'PLUMBER';
  } else if (
    /clean|scrub|sanit|hygiene|wash|mop|bath|kitchen|3bhk|2bhk|सफाई|स्वच्छ/.test(
      lower
    )
  ) {
    categoryCode = 'CLEANER';
  } else if (
    /care|elder|nurse|patient|mobility|senior|companion|देखभाल|रोगी|ಬೆಂಬಲ/.test(
      lower
    )
  ) {
    categoryCode = 'CAREGIVER';
  }

  const urgency: 'EMERGENCY' | 'SCHEDULED' =
    /emergency|urgent|burst|spark|flood|immediate|short|आपात|तुरंत/.test(lower)
      ? 'EMERGENCY'
      : 'SCHEDULED';

  return { categoryCode, urgency };
}

function buildDeterministicCandidates(
  categoryCode: ServiceCategoryCode
): CandidateWorker[] {
  const verifiedWorkers = getWorkers({
    status: 'VERIFIED',
    category: categoryCode,
  });
  const catalogEntry = SERVICE_CATEGORIES.find((c) => c.code === categoryCode);
  const baseHourlyRate = catalogEntry?.baseRateMin ?? 300;

  return verifiedWorkers
    .map((worker: WorkerProfile, idx: number): CandidateWorker => {
      const distanceKm = Number((1.1 + idx * 0.9 + (worker.isAvailable ? 0 : 1.4)).toFixed(1));
      const etaMinutes = Math.round(distanceKm * 8 + 4);
      const proximityScore = Number(
        Math.max(24, 40 - distanceKm * 2.2 - (worker.isAvailable ? 0 : 4)).toFixed(1)
      );
      const ratingScore = Number(((worker.rating / 5) * 25).toFixed(1));
      const skillScore = worker.nsqfLevel.includes('Level 5')
        ? 20
        : worker.nsqfLevel.includes('Level 4')
        ? 18
        : 15;
      const rotationBiasScore = Number(
        Math.max(10.5, 15 - worker.completedJobs / 65).toFixed(1)
      );
      const totalScore = Number(
        (proximityScore + ratingScore + skillScore + rotationBiasScore).toFixed(1)
      );

      return {
        id: worker.id,
        name: worker.fullName,
        avatar: getInitials(worker.fullName),
        trade: worker.category,
        categoryCode: worker.categoryCode,
        society: worker.cooperativeName,
        cooperativeId: worker.cooperativeId,
        experienceYears: Math.max(2, Math.round(worker.completedJobs / 24)),
        rating: worker.rating,
        totalJobs: worker.completedJobs,
        distanceKm,
        etaMinutes,
        nsqfLevel: worker.nsqfLevel,
        hourlyRate: baseHourlyRate,
        proximityScore,
        ratingScore,
        skillScore,
        rotationBiasScore,
        totalScore,
        rationale: `${
          worker.isAvailable ? 'On duty' : 'Shift standby'
        } in ${worker.cooperativeName} (${distanceKm} km via ST_DWithin) with ${
          worker.nsqfLevel
        } and fair-rotation weighting.`,
      };
    })
    .sort((a, b) => b.totalScore - a.totalScore);
}

interface WorkerRecommendationChatbotProps {
  onSelectWorker?: (worker: CandidateWorker) => void;
  isOpen?: boolean;
  onClose?: () => void;
  embedded?: boolean;
  defaultCategory?: ServiceCategoryCode;
}

export function WorkerRecommendationChatbot({
  onSelectWorker,
  isOpen = true,
  onClose,
  embedded = false,
  defaultCategory,
}: WorkerRecommendationChatbotProps) {
  const { t } = useLanguage();
  const [messages, setMessages] = useState<ChatMessage[]>(() => [
    {
      id: 'init-msg',
      sender: 'assistant',
      text: t('chat.assistantGreeting'),
      timestamp: 'Just now',
    },
  ]);
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [selectedWorkerId, setSelectedWorkerId] = useState<string | null>(null);
  const [pendingConfirmWorker, setPendingConfirmWorker] =
    useState<CandidateWorker | null>(null);
  const [standaloneBookings, setStandaloneBookings] = useState<
    Record<string, string>
  >({});
  const [expandedBreakdownId, setExpandedBreakdownId] = useState<string | null>(
    null
  );
  const messagesContainerRef = useRef<HTMLDivElement>(null);
  const hasMountedRef = useRef(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (!hasMountedRef.current) {
      hasMountedRef.current = true;
      return;
    }
    const container = messagesContainerRef.current;
    if (container) {
      container.scrollTo({
        top: container.scrollHeight,
        behavior: 'smooth',
      });
    }
  }, [messages, isTyping, pendingConfirmWorker]);

  useEffect(() => {
    return () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
      }
    };
  }, []);

  const handleSendMessage = (textToSend?: string) => {
    const query = (textToSend ?? input).trim();
    if (!query || isTyping) return;

    const userMessage: ChatMessage = {
      id: `user-${Date.now()}`,
      sender: 'user',
      text: query,
      timestamp: new Date().toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
      }),
    };

    setMessages((prev) => [...prev, userMessage]);
    if (!textToSend) setInput('');
    setIsTyping(true);

    if (timerRef.current) {
      clearTimeout(timerRef.current);
    }

    timerRef.current = setTimeout(() => {
      const { categoryCode: detectedCategory, urgency } =
        detectTradeAndUrgency(query);
      const resolvedCategory = detectedCategory ?? defaultCategory ?? null;

      if (!resolvedCategory) {
        const clarifyReply: ChatMessage = {
          id: `bot-${Date.now()}`,
          sender: 'assistant',
          text: 'Could you clarify which cooperative trade you need? Our verified guilds cover Electrician, Plumber, Home Cleaner, and Elder & Patient Caregiver.',
          timestamp: new Date().toLocaleTimeString([], {
            hour: '2-digit',
            minute: '2-digit',
          }),
        };
        setMessages((prev) => [...prev, clarifyReply]);
        setIsTyping(false);
        return;
      }

      const tradeTitle = formatCategoryLabel(resolvedCategory);
      const recommendations = buildDeterministicCandidates(resolvedCategory);

      const botReply: ChatMessage =
        recommendations.length > 0
          ? {
              id: `bot-${Date.now()}`,
              sender: 'assistant',
              text: `Advisory analysis complete: ${tradeTitle} (${
                urgency === 'EMERGENCY' ? 'Urgent Priority' : 'Scheduled'
              }). Ranked verified cooperative artisans from our deterministic scoring model (AI advisory only — you choose whether to proceed):`,
              timestamp: new Date().toLocaleTimeString([], {
                hour: '2-digit',
                minute: '2-digit',
              }),
              analysis: {
                trade: tradeTitle,
                categoryCode: resolvedCategory,
                urgency,
                zone: 'Bangalore South Cooperative Zone',
              },
              recommendations,
            }
          : {
              id: `bot-${Date.now()}`,
              sender: 'assistant',
              text: `No verified ${tradeTitle} is currently marked active in the local guild preview. You can still submit a service request so the deterministic PostGIS matcher scans neighboring cooperatives.`,
              timestamp: new Date().toLocaleTimeString([], {
                hour: '2-digit',
                minute: '2-digit',
              }),
              analysis: {
                trade: tradeTitle,
                categoryCode: resolvedCategory,
                urgency,
                zone: 'Bangalore South Cooperative Zone',
              },
              fallbackCategory: resolvedCategory,
            };

      setMessages((prev) => [...prev, botReply]);
      setIsTyping(false);
    }, 450);
  };

  const handleWorkerAction = (worker: CandidateWorker) => {
    setSelectedWorkerId(worker.id);
    if (onSelectWorker) {
      // Embedded matching room owns persistence — never duplicate addBooking here
      onSelectWorker(worker);
      return;
    }
    // Standalone modal: require explicit user confirmation before creating a booking
    setPendingConfirmWorker(worker);
  };

  const handleConfirmStandaloneBooking = (worker: CandidateWorker) => {
    const existingId = standaloneBookings[worker.id];
    if (existingId) {
      setPendingConfirmWorker(null);
      return;
    }

    const session = getSession();
    const catalogEntry = SERVICE_CATEGORIES.find(
      (c) => c.code === worker.categoryCode
    );
    const amount = (catalogEntry?.baseRateMin ?? worker.hourlyRate) * 2;

    const createdBooking = addBooking({
      customerId: session.customerId || 'c-101',
      customerName: session.name,
      customerPhone: session.phone,
      workerId: worker.id,
      workerName: worker.name,
      serviceId: catalogEntry?.id,
      serviceName: `${worker.trade} Assistance (Advisory Match)`,
      category: worker.categoryCode,
      cooperativeId: worker.cooperativeId,
      cooperativeName: worker.society,
      urgency: 'EMERGENCY',
      status: 'ACCEPTED',
      scheduledTime: `Estimated (${worker.etaMinutes}m ETA)`,
      address: 'Flat 402, Green Glen Layout, Bellandur, Bangalore 560103',
      estimatedHours: 2,
      amount,
    });

    setStandaloneBookings((prev) => ({ ...prev, [worker.id]: createdBooking.id }));
    setPendingConfirmWorker(null);

    const botConfirm: ChatMessage = {
      id: `confirm-${Date.now()}`,
      sender: 'assistant',
      text: `Booking #${createdBooking.id} confirmed for ${worker.name} through ${worker.society}. Standard cooperative estimate: ${formatINR(
        amount
      )} (₹0 platform fee).`,
      timestamp: new Date().toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
      }),
    };
    setMessages((prev) => [...prev, botConfirm]);
  };

  if (!isOpen && !embedded) return null;

  const content = (
    <div
      className={`flex flex-col ${
        embedded
          ? 'h-[620px] rounded-2xl border border-slate-200 bg-white shadow-sm'
          : 'h-[640px] w-full max-w-2xl rounded-2xl bg-white shadow-2xl border border-slate-200 overflow-hidden'
      }`}
    >
      {/* Header */}
      <div className="px-5 py-3.5 bg-gradient-to-r from-[#0E2150] via-[#152B66] to-[#0E2150] text-white flex items-center justify-between shadow-sm">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-emerald-500/20 border border-emerald-400/40 flex items-center justify-center text-emerald-400 shadow-inner">
            <BotIcon className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="font-heading font-black text-sm tracking-tight text-white">
                {t('matching.aiTitle')}
              </h3>
              <span className="text-[9px] font-extrabold px-1.5 py-0.5 rounded bg-emerald-500 text-slate-900 uppercase tracking-wider font-mono">
                Advisory
              </span>
            </div>
            <p className="text-[11px] text-slate-200">
              {t('matching.deterministicBadge')} • Read-Only Advisor (Never Auto-Assigns)
            </p>
          </div>
        </div>

        {onClose && !embedded && (
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 transition"
            aria-label="Close Assistant"
          >
            <XIcon className="w-5 h-5" />
          </button>
        )}
      </div>

      {/* Scoring Weight Info Banner */}
      <div className="px-4 py-2 bg-slate-50 border-b border-slate-200/80 text-[11px] text-slate-600 flex items-center justify-between flex-wrap gap-2">
        <div className="flex items-center gap-1 font-semibold text-slate-700 font-heading">
          <SparklesIcon className="w-3.5 h-3.5 text-amber-600" />
          <span>{t('matching.deterministicBadge')}:</span>
        </div>
        <div className="flex items-center gap-2 flex-wrap text-[10px] font-mono font-bold">
          <span className="bg-blue-50 text-blue-900 px-1.5 py-0.5 rounded border border-blue-200">
            {t('matching.proximity')} 40%
          </span>
          <span className="bg-amber-50 text-amber-900 px-1.5 py-0.5 rounded border border-amber-200">
            {t('matching.rating')} 25%
          </span>
          <span className="bg-purple-50 text-purple-900 px-1.5 py-0.5 rounded border border-purple-200">
            {t('matching.certification')} 20%
          </span>
          <span className="bg-emerald-50 text-emerald-900 px-1.5 py-0.5 rounded border border-emerald-200">
            {t('matching.rotation')} 15%
          </span>
        </div>
      </div>

      {/* Message Stream */}
      <div
        ref={messagesContainerRef}
        className="flex-1 p-4 overflow-y-auto space-y-4 bg-slate-50/50"
      >
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`flex flex-col ${msg.sender === 'user' ? 'items-end' : 'items-start'}`}
          >
            <div
              className={`max-w-[88%] p-3.5 rounded-2xl text-xs leading-relaxed shadow-sm ${
                msg.sender === 'user'
                  ? 'bg-[#0E2150] text-white rounded-br-none'
                  : 'bg-white text-slate-800 border border-slate-200 rounded-bl-none'
              }`}
            >
              <div className="whitespace-pre-line font-medium">{msg.text}</div>

              {msg.analysis && (
                <div className="mt-3 pt-2.5 border-t border-slate-100 flex flex-wrap gap-1.5">
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-700">
                    Trade: {msg.analysis.trade}
                  </span>
                  <span
                    className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                      msg.analysis.urgency === 'EMERGENCY'
                        ? 'bg-rose-100 text-rose-800'
                        : 'bg-blue-100 text-blue-800'
                    }`}
                  >
                    Priority: {msg.analysis.urgency}
                  </span>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                    Zone: {msg.analysis.zone}
                  </span>
                </div>
              )}

              {msg.fallbackCategory && (
                <div className="mt-3">
                  <Link
                    href={`/booking?category=${msg.fallbackCategory}`}
                    onClick={onClose}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#059669] hover:bg-[#047857] text-white text-[11px] font-bold transition"
                  >
                    <span>Proceed to Deterministic Booking</span>
                    <ArrowRightIcon className="w-3 h-3" />
                  </Link>
                </div>
              )}
            </div>

            {msg.recommendations && (
              <div className="mt-3 w-full space-y-3">
                <div className="text-[11px] font-bold uppercase tracking-wider text-slate-600 font-heading flex items-center gap-1.5">
                  <ShieldCheckIcon className="w-3.5 h-3.5 text-emerald-700" />
                  <span>{t('matching.verifiedArtisan')}</span>
                </div>

                <div className="grid grid-cols-1 gap-3">
                  {msg.recommendations.map((worker, idx) => {
                    const isSelected = selectedWorkerId === worker.id;
                    const isExpanded = expandedBreakdownId === worker.id;
                    const bookedId = standaloneBookings[worker.id];

                    return (
                      <div
                        key={worker.id}
                        className={`p-4 rounded-xl border transition-all ${
                          isSelected
                            ? 'bg-emerald-50/50 border-emerald-500 shadow-md ring-1 ring-emerald-500'
                            : 'bg-white border-slate-200 hover:border-slate-300 shadow-sm'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-full bg-[#0E2150] text-white flex items-center justify-center font-bold text-sm shadow-sm">
                              {worker.avatar}
                            </div>
                            <div>
                              <div className="flex items-center gap-2 flex-wrap">
                                <h4 className="font-heading font-bold text-sm text-slate-900">
                                  {worker.name}
                                </h4>
                                {idx === 0 && (
                                  <span className="text-[9px] font-extrabold uppercase px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800 border border-emerald-300">
                                    #1 Top Match
                                  </span>
                                )}
                              </div>
                              <p className="text-xs text-slate-600 font-medium">
                                {worker.trade} • {worker.experienceYears} yrs exp
                              </p>
                              <p className="text-[11px] text-slate-500 font-medium">
                                {worker.society}
                              </p>
                            </div>
                          </div>

                          <div className="text-right shrink-0">
                            <div className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#0E2150] text-white text-xs font-black shadow-sm font-mono">
                              <span>{worker.totalScore.toFixed(1)}%</span>
                              <span className="text-[10px] text-emerald-300">Match</span>
                            </div>
                            <div className="text-[10px] text-slate-600 font-mono mt-0.5">
                              ETA: {worker.etaMinutes} mins ({worker.distanceKm} km)
                            </div>
                          </div>
                        </div>

                        <div className="mt-3 flex items-center justify-between flex-wrap gap-2 pt-2 border-t border-slate-100 text-xs text-slate-600">
                          <div className="flex items-center gap-1.5">
                            <div className="flex items-center text-amber-600 font-bold">
                              <StarIcon className="w-3.5 h-3.5 fill-current" />
                              <span className="ml-1 text-slate-800 font-heading">
                                {worker.rating}
                              </span>
                            </div>
                            <span className="text-slate-400">•</span>
                            <span className="text-slate-700">{worker.totalJobs} jobs</span>
                            <span className="text-slate-400">•</span>
                            <span className="font-bold text-[#047857]">
                              {formatINR(worker.hourlyRate)}/hr base
                            </span>
                          </div>

                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() =>
                                setExpandedBreakdownId(isExpanded ? null : worker.id)
                              }
                              className="text-[11px] text-[#0E2150] hover:underline font-semibold font-heading"
                            >
                              {isExpanded ? 'Hide Formula' : 'View Score Breakdown'}
                            </button>

                            {bookedId ? (
                              <div className="flex items-center gap-1.5">
                                <Link
                                  href={`/job-tracking/${bookedId}`}
                                  onClick={onClose}
                                  className="px-3 py-1.5 rounded-lg text-xs font-bold bg-[#059669] hover:bg-[#047857] text-white shadow-sm transition flex items-center gap-1"
                                >
                                  <span>Track GPS</span>
                                  <ArrowRightIcon className="w-3 h-3" />
                                </Link>
                                <Link
                                  href="/customer/bookings"
                                  onClick={onClose}
                                  className="px-2 py-1.5 rounded-lg text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-slate-800 transition"
                                >
                                  Bookings
                                </Link>
                              </div>
                            ) : (
                              <button
                                type="button"
                                onClick={() => handleWorkerAction(worker)}
                                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1.5 ${
                                  isSelected
                                    ? 'bg-[#059669] text-white shadow-sm'
                                    : 'bg-[#0E2150] hover:bg-[#1A3470] text-white shadow-sm'
                                }`}
                              >
                                {isSelected ? (
                                  <>
                                    <CheckCircleIcon className="w-3.5 h-3.5" />
                                    <span>Selected</span>
                                  </>
                                ) : (
                                  <>
                                    <span>{t('matching.dispatch')}</span>
                                    <ArrowRightIcon className="w-3 h-3" />
                                  </>
                                )}
                              </button>
                            )}
                          </div>
                        </div>

                        {isExpanded && (
                          <div className="mt-3 p-3 rounded-lg bg-slate-50 border border-slate-200 text-xs space-y-2.5 animate-in fade-in duration-150">
                            <div className="text-[11px] font-bold text-slate-700 uppercase tracking-wider font-heading flex justify-between">
                              <span>Deterministic Scoring Breakdown</span>
                              <span className="text-emerald-800 font-mono">
                                Total: {worker.totalScore}/100
                              </span>
                            </div>

                            <div className="space-y-1.5 font-mono text-[11px]">
                              <div>
                                <div className="flex justify-between text-slate-700 mb-0.5">
                                  <span>{t('matching.proximity')} (max 40):</span>
                                  <span className="font-bold text-slate-900">
                                    {worker.proximityScore} / 40
                                  </span>
                                </div>
                                <div className="w-full bg-slate-200 h-1.5 rounded-full overflow-hidden">
                                  <div
                                    className="bg-blue-600 h-full rounded-full"
                                    style={{ width: `${(worker.proximityScore / 40) * 100}%` }}
                                  />
                                </div>
                              </div>

                              <div>
                                <div className="flex justify-between text-slate-700 mb-0.5">
                                  <span>{t('matching.rating')} (max 25):</span>
                                  <span className="font-bold text-slate-900">
                                    {worker.ratingScore} / 25
                                  </span>
                                </div>
                                <div className="w-full bg-slate-200 h-1.5 rounded-full overflow-hidden">
                                  <div
                                    className="bg-amber-500 h-full rounded-full"
                                    style={{ width: `${(worker.ratingScore / 25) * 100}%` }}
                                  />
                                </div>
                              </div>

                              <div>
                                <div className="flex justify-between text-slate-700 mb-0.5">
                                  <span>{t('matching.certification')} (max 20):</span>
                                  <span className="font-bold text-slate-900">
                                    {worker.skillScore} / 20
                                  </span>
                                </div>
                                <div className="w-full bg-slate-200 h-1.5 rounded-full overflow-hidden">
                                  <div
                                    className="bg-purple-600 h-full rounded-full"
                                    style={{ width: `${(worker.skillScore / 20) * 100}%` }}
                                  />
                                </div>
                              </div>

                              <div>
                                <div className="flex justify-between text-slate-700 mb-0.5">
                                  <span>{t('matching.rotation')} (max 15):</span>
                                  <span className="font-bold text-slate-900">
                                    {worker.rotationBiasScore} / 15
                                  </span>
                                </div>
                                <div className="w-full bg-slate-200 h-1.5 rounded-full overflow-hidden">
                                  <div
                                    className="bg-emerald-600 h-full rounded-full"
                                    style={{
                                      width: `${(worker.rotationBiasScore / 15) * 100}%`,
                                    }}
                                  />
                                </div>
                              </div>
                            </div>

                            <p className="text-[11px] text-slate-600 italic pt-1 border-t border-slate-200/60 font-sans">
                              {worker.rationale}
                            </p>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            <span className="text-[9px] text-slate-500 mt-1 font-mono">{msg.timestamp}</span>
          </div>
        ))}

        {pendingConfirmWorker && !onSelectWorker && (
          <div className="p-4 rounded-xl bg-amber-50 border border-amber-300 space-y-3 text-xs">
            <div className="font-heading font-bold text-[#0E2150]">
              Confirm Advisory Selection: {pendingConfirmWorker.name}
            </div>
            <p className="text-slate-700">
              AI recommendations never auto-assign workers. Confirm to create a 2-hour booking estimate of{' '}
              <strong>{formatINR(pendingConfirmWorker.hourlyRate * 2)}</strong> (₹0 platform fee) or use the full booking form to pick your exact GPS pin and schedule.
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => handleConfirmStandaloneBooking(pendingConfirmWorker)}
                className="px-3.5 py-2 rounded-lg bg-[#059669] hover:bg-[#047857] text-white font-bold transition"
              >
                Confirm & Create Booking
              </button>
              <Link
                href={`/booking?category=${pendingConfirmWorker.categoryCode}`}
                onClick={onClose}
                className="px-3.5 py-2 rounded-lg bg-white border border-slate-300 hover:bg-slate-50 text-[#0E2150] font-bold transition"
              >
                Customize on Booking Form
              </Link>
              <button
                type="button"
                onClick={() => setPendingConfirmWorker(null)}
                className="px-3 py-2 text-slate-600 hover:text-slate-900 font-semibold"
              >
                Cancel
              </button>
            </div>
          </div>
        )}

        {isTyping && (
          <div className="flex items-center gap-2 p-3 bg-white border border-slate-200 rounded-2xl w-fit shadow-sm">
            <BotIcon className="w-4 h-4 text-[#0E2150] animate-bounce" />
            <span className="text-xs text-slate-600 font-medium">
              Computing deterministic cooperative match rankings...
            </span>
          </div>
        )}
      </div>

      {/* Suggested Chips */}
      <div className="px-4 py-2 border-t border-slate-100 bg-white flex items-center gap-1.5 overflow-x-auto no-scrollbar">
        <span className="text-[10px] font-bold text-slate-600 uppercase font-heading shrink-0">
          Try:
        </span>
        {PROMPT_SUGGESTIONS.map((suggestion) => (
          <button
            key={suggestion}
            type="button"
            onClick={() => handleSendMessage(suggestion)}
            className="text-[11px] px-2.5 py-1 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-700 whitespace-nowrap transition font-medium shrink-0"
          >
            {suggestion}
          </button>
        ))}
      </div>

      {/* Input Bar */}
      <div className="p-3 bg-white border-t border-slate-200">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSendMessage();
          }}
          className="flex items-center gap-2"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={t('chat.placeholder')}
            aria-label={t('chat.placeholder')}
            className="flex-1 px-4 py-2.5 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-1 focus:ring-[#0E2150] text-slate-900 font-medium"
          />
          <button
            type="submit"
            disabled={!input.trim() || isTyping}
            className="px-4 py-2.5 rounded-xl bg-[#0E2150] hover:bg-[#1A3470] disabled:opacity-50 text-white font-bold text-xs shadow-sm transition flex items-center gap-1.5"
          >
            <span>{t('chat.send')}</span>
            <SendIcon className="w-3.5 h-3.5" />
          </button>
        </form>
      </div>
    </div>
  );

  if (embedded) {
    return content;
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm animate-in fade-in duration-200">
      {content}
    </div>
  );
}
