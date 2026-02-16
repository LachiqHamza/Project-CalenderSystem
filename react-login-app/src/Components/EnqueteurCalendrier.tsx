import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import {
  format,
  startOfMonth,
  endOfMonth,
  eachDayOfInterval,
  isSameMonth,
  isToday,
  setHours,
  setMinutes,
  addMinutes,
  isBefore,
  isAfter,
  areIntervalsOverlapping,
} from 'date-fns';
import { fr } from 'date-fns/locale';
import axios, { type AxiosResponse } from 'axios';
import authService, { type UserInfo } from '../services/authService';
// Inline CSS (keeps your existing classNames working even if external CSS import fails)
const ENQUETEUR_CALENDRIER_CSS = `
/* --- Animations --- */
@keyframes fadeIn {
  from { opacity: 0; }
  to { opacity: 1; }
}

@keyframes float {
  0%, 100% { transform: translateY(0px); }
  50% { transform: translateY(-10px); }
}

@keyframes gradientX {
  0% { transform: translateX(-50%); }
  50% { transform: translateX(50%); }
  100% { transform: translateX(-50%); }
}

@keyframes modalContentIn {
  from { opacity: 0; transform: scale(0.96) translateY(10px); }
  to { opacity: 1; transform: scale(1) translateY(0); }
}

.animate-fadeIn { animation: fadeIn 0.25s ease-out forwards; }
.animate-float { animation: float 3s ease-in-out infinite; }
.animate-gradient-x { animation: gradientX 4s ease-in-out infinite; }
.modal-content-enter { animation: modalContentIn 0.25s ease-out forwards; }

/* --- Loading spinner helper (Tailwind doesn't define "border-3") --- */
.loading-spinner { border-style: solid; }

/* --- Line clamp utility (for preview message) --- */
.line-clamp-2 {
  overflow: hidden;
  display: -webkit-box;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
}

/* --- Scrollbar styles (used by lists) --- */
.appointments-list-pro::-webkit-scrollbar { width: 6px; }
.appointments-list-pro::-webkit-scrollbar-track { background: rgba(0,0,0,0.05); border-radius: 3px; }
.appointments-list-pro::-webkit-scrollbar-thumb { background: rgba(0,0,0,0.12); border-radius: 3px; }
.appointments-list-pro::-webkit-scrollbar-thumb:hover { background: rgba(0,0,0,0.22); }

/* Firefox scrollbar */
.appointments-list-pro { scrollbar-width: thin; scrollbar-color: rgba(0,0,0,0.25) rgba(0,0,0,0.06); }
`;
// --------------------
// Type definitions
// --------------------
interface Survey {
  id: number;
  title?: string;
  [key: string]: any;
}

interface DailyCountItem {
  date: string;
  count: number;
}

type DailyCounts = DailyCountItem[];

interface Appointment {
  id: number;
  listID: number;
  callID: number;
  appointmentTimeUTC: string;
  appointmentMessage: string;
  importance: number;
  [key: string]: any;
}

// Interface for telephone response
interface TelephoneResponse {
  callId: number;
  askTelephone: string;
}

// Interface for calendar day
interface CalendarDay {
  date: Date;
  formattedDate: string;
  isCurrentMonth: boolean;
  isToday: boolean;
  appointmentCount: number;
  dateString: string;
}

// --------------------
// Helpers (NEW)
// --------------------
const HIGH_IMPORTANCE = new Set([4, 5]);

const WORK_START_HOUR = 7;
const WORK_END_HOUR = 18;

const SLOT_MINUTES = 15;
const MIN_FREE_GAP_MINUTES = 30;

// Hypothèse nécessaire (sinon pas calculable): un RDV "occupe" 30 minutes
const APPOINTMENT_DURATION_MINUTES = 15;

// Notification: combien de minutes avant le RDV
const REMINDER_MINUTES_BEFORE = 10;

// --------------------
// NEW: UTC helpers + clock
// --------------------
function normalizeUtcDateString(input: string): string {
  const s = (input || '').trim();
  if (!s) return s;

  // Convert 'YYYY-MM-DD HH:mm:ss.SSS' -> 'YYYY-MM-DDTHH:mm:ss.SSS'
  const withT = s.includes('T') ? s : s.replace(' ', 'T');

  // If already has timezone (Z or +/-hh:mm), keep as-is
  if (/[zZ]$/.test(withT) || /[+-]\d{2}:?\d{2}$/.test(withT)) return withT;

  // Otherwise treat it as UTC
  return withT + 'Z';
}

function parseUtcDate(input: string): Date {
  return new Date(normalizeUtcDateString(input));
}

function pad2(n: number) {
  return String(n).padStart(2, '0');
}

function formatClockWithOffset(d: Date, offsetMinutes: number) {
  const shifted = new Date(d.getTime() + offsetMinutes * 60_000);
  return {
    date: `${pad2(shifted.getUTCDate())}/${pad2(shifted.getUTCMonth() + 1)}/${shifted.getUTCFullYear()}` ,
    time: `${pad2(shifted.getUTCHours())}:${pad2(shifted.getUTCMinutes())}:${pad2(shifted.getUTCSeconds())}` ,
  };
}

function formatUtcClock(d: Date) {
  return formatClockWithOffset(d, 0);
}

const UtcClock = React.memo(({ now }: { now: Date }) => {
  // Display only: GMT+1 (UTC + 60 minutes).
  // Core appointment logic stays UTC elsewhere.
  const v = useMemo(() => formatClockWithOffset(now, 60), [now]);
  return (
    <div className="rounded-2xl border border-gray-700/50 bg-gradient-to-br from-gray-900/70 to-gray-800/70 backdrop-blur-md px-4 py-3 shadow-xl">
      <div className="text-xs text-gray-400">Heure actuelle</div>
      <div className="flex items-baseline gap-2">
        <div className="text-lg font-bold bg-gradient-to-r from-emerald-200 to-cyan-200 bg-clip-text text-transparent">
          {v.time}
        </div>
        <div className="text-xs font-semibold text-gray-300">GMT+1</div>
      </div>
      <div className="text-xs text-gray-300">{v.date}</div>
    </div>
  );
});

UtcClock.displayName = 'UtcClock';

// --------------------
// Appointment Modal Component
// --------------------
interface AppointmentModalProps {
  appointment: Appointment;
  isOpen: boolean;
  onClose: () => void;
}

// --------------------
// Appointments List Component
// --------------------
interface AppointmentsListProps {
  selectedDate: Date | null;
  appointments: Appointment[];
  loading: boolean;
  priorityFilter: string;
  timeFilter: string;
  onPriorityFilterChange: (filter: string) => void;
  onTimeFilterChange: (filter: string) => void;
  onAppointmentClick: (appointment: Appointment) => void;

  // NEW
  onOpenFreeTime: () => void;
}

// Component for individual appointment card with collapsible message
interface AppointmentCardProps {
  appointment: Appointment;
  onAppointmentClick: (appointment: Appointment) => void;
}

// --------------------
// Modern vibrant gradient color scheme
// --------------------
const PRIORITY_COLORS = {
  0: {
    bg: 'bg-gradient-to-br from-gray-100/90 to-gray-200/90',
    text: 'text-gray-800',
    border: 'border-gray-300/50',
    gradient: 'from-gray-400 to-gray-600',
    badge: 'bg-gradient-to-r from-gray-100 to-gray-200 text-gray-800 border-gray-300/50',
    glow: 'shadow-[0_0_15px_rgba(107,114,128,0.3)]',
  },
  1: {
    bg: 'bg-gradient-to-br from-cyan-50/90 to-blue-100/90',
    text: 'text-cyan-800',
    border: 'border-cyan-300/50',
    gradient: 'from-cyan-400 to-blue-500',
    badge: 'bg-gradient-to-r from-cyan-100 to-blue-100 text-cyan-800 border-cyan-300/50',
    glow: 'shadow-[0_0_15px_rgba(6,182,212,0.3)]',
  },
  2: {
    bg: 'bg-gradient-to-br from-emerald-50/90 to-green-100/90',
    text: 'text-emerald-800',
    border: 'border-emerald-300/50',
    gradient: 'from-emerald-400 to-green-500',
    badge: 'bg-gradient-to-r from-emerald-100 to-green-100 text-emerald-800 border-emerald-300/50',
    glow: 'shadow-[0_0_15px_rgba(16,185,129,0.3)]',
  },
  3: {
    bg: 'bg-gradient-to-br from-amber-50/90 to-yellow-100/90',
    text: 'text-amber-800',
    border: 'border-amber-300/50',
    gradient: 'from-amber-400 to-yellow-500',
    badge: 'bg-gradient-to-r from-amber-100 to-yellow-100 text-amber-800 border-amber-300/50',
    glow: 'shadow-[0_0_15px_rgba(245,158,11,0.3)]',
  },
  4: {
    bg: 'bg-gradient-to-br from-orange-50/90 to-red-100/90',
    text: 'text-orange-800',
    border: 'border-orange-300/50',
    gradient: 'from-orange-400 to-red-500',
    badge: 'bg-gradient-to-r from-orange-100 to-red-100 text-orange-800 border-orange-300/50',
    glow: 'shadow-[0_0_15px_rgba(249,115,22,0.3)]',
  },
  5: {
    bg: 'bg-gradient-to-br from-rose-50/90 to-pink-100/90',
    text: 'text-rose-800',
    border: 'border-rose-300/50',
    gradient: 'from-rose-400 to-pink-600',
    badge: 'bg-gradient-to-r from-rose-100 to-pink-100 text-rose-800 border-rose-300/50',
    glow: 'shadow-[0_0_15px_rgba(244,63,94,0.3)]',
  },
} as const;

const CARD_PRIORITY_COLORS = {
  0: {
    bg: 'bg-gradient-to-br from-gray-50 to-gray-100',
    text: 'text-gray-900',
    border: 'border-gray-300',
    gradient: 'from-gray-400 to-gray-600',
    badge: 'bg-gradient-to-r from-gray-100 to-gray-200 text-gray-800 border-gray-300',
    glow: 'shadow-[0_0_10px_rgba(107,114,128,0.1)]',
  },
  1: {
    bg: 'bg-gradient-to-br from-cyan-50 to-blue-50',
    text: 'text-cyan-900',
    border: 'border-cyan-300',
    gradient: 'from-cyan-400 to-blue-500',
    badge: 'bg-gradient-to-r from-cyan-100 to-blue-100 text-cyan-800 border-cyan-300',
    glow: 'shadow-[0_0_10px_rgba(6,182,212,0.1)]',
  },
  2: {
    bg: 'bg-gradient-to-br from-emerald-50 to-green-50',
    text: 'text-emerald-900',
    border: 'border-emerald-300',
    gradient: 'from-emerald-400 to-green-500',
    badge: 'bg-gradient-to-r from-emerald-100 to-green-100 text-emerald-800 border-emerald-300',
    glow: 'shadow-[0_0_10px_rgba(16,185,129,0.1)]',
  },
  3: {
    bg: 'bg-gradient-to-br from-amber-50 to-yellow-50',
    text: 'text-amber-900',
    border: 'border-amber-300',
    gradient: 'from-amber-400 to-yellow-500',
    badge: 'bg-gradient-to-r from-amber-100 to-yellow-100 text-amber-800 border-amber-300',
    glow: 'shadow-[0_0_10px_rgba(245,158,11,0.1)]',
  },
  4: {
    bg: 'bg-gradient-to-br from-orange-50 to-red-50',
    text: 'text-orange-900',
    border: 'border-orange-300',
    gradient: 'from-orange-400 to-red-500',
    badge: 'bg-gradient-to-r from-orange-100 to-red-100 text-orange-800 border-orange-300',
    glow: 'shadow-[0_0_10px_rgba(249,115,22,0.1)]',
  },
  5: {
    bg: 'bg-gradient-to-br from-rose-50 to-pink-50',
    text: 'text-rose-900',
    border: 'border-rose-300',
    gradient: 'from-rose-400 to-pink-600',
    badge: 'bg-gradient-to-r from-rose-100 to-pink-100 text-rose-800 border-rose-300',
    glow: 'shadow-[0_0_10px_rgba(244,63,94,0.1)]',
  },
} as const;

const PRIORITY_LABELS = {
  0: 'Non défini',
  1: 'Très basse',
  2: 'Basse',
  3: 'Moyenne',
  4: 'Haute',
  5: 'Très haute',
} as const;

// --------------------
// Icons (same as your file)
// --------------------
const ClockIcon = () => (
  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24">
    <defs>
      <linearGradient id="clockGradient" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#3b82f6" />
        <stop offset="100%" stopColor="#8b5cf6" />
      </linearGradient>
    </defs>
    <path
      stroke="url(#clockGradient)"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={2}
      d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
    />
  </svg>
);

const CloseIcon = () => (
  <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24">
    <defs>
      <linearGradient id="closeGradient" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#64748b" />
        <stop offset="100%" stopColor="#475569" />
      </linearGradient>
    </defs>
    <path
      stroke="url(#closeGradient)"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={2}
      d="M6 18L18 6M6 6l12 12"
    />
  </svg>
);

const PhoneIcon = () => (
  <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24">
    <defs>
      <linearGradient id="phoneGradient" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#06b6d4" />
        <stop offset="100%" stopColor="#3b82f6" />
      </linearGradient>
    </defs>
    <path
      stroke="url(#phoneGradient)"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={2}
      d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z"
    />
  </svg>
);

const MessageIcon = () => (
  <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24">
    <defs>
      <linearGradient id="messageGradient" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#8b5cf6" />
        <stop offset="100%" stopColor="#ec4899" />
      </linearGradient>
    </defs>
    <path
      stroke="url(#messageGradient)"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={2}
      d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 01-2-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z"
    />
  </svg>
);

const CalendarIcon = () => (
  <svg className="w-7 h-7" fill="none" viewBox="0 0 24 24">
    <defs>
      <linearGradient id="calendarGradient" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#ffffff" />
        <stop offset="100%" stopColor="#e0e7ff" />
      </linearGradient>
    </defs>
    <path
      stroke="url(#calendarGradient)"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={2}
      d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 002-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"
    />
  </svg>
);

const ChevronDownIcon = () => (
  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24">
    <defs>
      <linearGradient id="chevronGradient" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#94a3b8" />
        <stop offset="100%" stopColor="#64748b" />
      </linearGradient>
    </defs>
    <path
      stroke="url(#chevronGradient)"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={2}
      d="M19 9l-7 7-7-7"
    />
  </svg>
);

const LoadingSpinner = ({
  size = 'md',
  type = 'primary',
}: {
  size?: 'sm' | 'md' | 'lg';
  type?: 'primary' | 'success' | 'warning' | 'danger';
}) => {
  const sizeClasses = {
    sm: 'h-4 w-4 border-2',
    md: 'h-8 w-8 border-3',
    lg: 'h-12 w-12 border-4',
  };

  const typeClasses = {
    primary: 'border-blue-500 border-t-transparent',
    success: 'border-emerald-500 border-t-transparent',
    warning: 'border-amber-500 border-t-transparent',
    danger: 'border-rose-500 border-t-transparent',
  };

  return (
    <div className={`loading-spinner ${type} animate-spin rounded-full ${sizeClasses[size]} ${typeClasses[type]}`} />
  );
};

// Memoized utility functions
const getPriorityColor = (priority: number) =>
  PRIORITY_COLORS[priority as keyof typeof PRIORITY_COLORS] || PRIORITY_COLORS[0];

const getCardPriorityColor = (priority: number) =>
  CARD_PRIORITY_COLORS[priority as keyof typeof CARD_PRIORITY_COLORS] || CARD_PRIORITY_COLORS[0];

const getPriorityLabel = (priority: number) =>
  PRIORITY_LABELS[priority as keyof typeof PRIORITY_LABELS] || 'Inconnu';

// Modern Button Component
const ModernButton = ({
  children,
  onClick,
  variant = 'primary',
  size = 'md',
  className = '',
  type = 'button',
}: {
  children: React.ReactNode;
  onClick: (e: React.MouseEvent<HTMLButtonElement>) => void;
  variant?: 'primary' | 'secondary' | 'outline' | 'danger';
  size?: 'sm' | 'md' | 'lg';
  className?: string;
  type?: 'button' | 'submit';
}) => {
  const baseClasses =
    'font-semibold transition-all duration-300 rounded-xl hover:scale-[1.02] active:scale-[0.98] focus:outline-none focus:ring-2 focus:ring-offset-2';

  const sizeClasses = {
    sm: 'px-4 py-2 text-sm',
    md: 'px-6 py-3 text-base',
    lg: 'px-8 py-4 text-lg',
  };

  const variantClasses = {
    primary:
      'bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500 text-white hover:shadow-xl hover:shadow-purple-500/25 focus:ring-purple-500',
    secondary:
      'bg-gradient-to-r from-gray-200 to-gray-300 text-gray-800 hover:shadow-lg hover:shadow-gray-500/20 focus:ring-gray-400',
    outline:
      'bg-white border-2 border-gradient-to-r from-blue-400 to-purple-400 text-gradient-to-r from-blue-600 to-purple-600 hover:bg-gradient-to-r hover:from-blue-50 hover:to-purple-50 hover:shadow-lg hover:shadow-blue-500/20 focus:ring-blue-400',
    danger:
      'bg-gradient-to-r from-rose-500 via-pink-500 to-rose-600 text-white hover:shadow-xl hover:shadow-rose-500/30 focus:ring-rose-500',
  };

  return (
    <button
      type={type}
      onClick={onClick}
      className={`${baseClasses} ${sizeClasses[size]} ${variantClasses[variant]} ${className} relative overflow-hidden group`}
    >
      <span className="relative z-10">{children}</span>
      <div className="absolute inset-0 bg-gradient-to-r from-white/0 via-white/20 to-white/0 -translate-x-full group-hover:translate-x-full transition-transform duration-700" />
    </button>
  );
};

// --------------------
// NEW: Notification Toast
// --------------------
type AppNotification = {
  id: string;
  title: string;
  message: string;
  createdAt: number;
  // Link a notification to an appointment so we can reopen the same modal.
  appointmentId?: number;
};

// --------------------
// NEW: Persisted notification history (saved for the whole day)
// The "day" is based on GMT+1 (the enqueteur's displayed time).
// --------------------
function gmt1DayKey(nowUtc: Date) {
  const shifted = new Date(nowUtc.getTime() + 60 * 60_000); // UTC + 1h
  const y = shifted.getUTCFullYear();
  const m = String(shifted.getUTCMonth() + 1).padStart(2, '0');
  const d = String(shifted.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function formatTimeGmt1(ts: number) {
  const shifted = new Date(ts + 60 * 60_000);
  const hh = String(shifted.getUTCHours()).padStart(2, '0');
  const mm = String(shifted.getUTCMinutes()).padStart(2, '0');
  const ss = String(shifted.getUTCSeconds()).padStart(2, '0');
  return `${hh}:${mm}:${ss}`;
}

const NotificationCenter = React.memo(
  ({
    items,
    onDismiss,
    onGoToAppointment,
  }: {
    items: AppNotification[];
    onDismiss: (id: string) => void;
    onGoToAppointment: (appointmentId: number) => void;
  }) => {
    if (items.length === 0) return null;

    return (
      <div className="fixed top-4 right-4 z-[99999] w-[360px] max-w-[90vw] space-y-3">
        {items.map((n) => (
          <div
            key={n.id}
            className="rounded-2xl border border-rose-500/30 bg-gradient-to-br from-gray-900/95 to-gray-800/95 shadow-2xl backdrop-blur-md p-4"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="text-sm font-bold bg-gradient-to-r from-rose-200 to-pink-200 bg-clip-text text-transparent">
                  {n.title}
                </div>
                <div className="text-sm text-gray-200 mt-1 whitespace-pre-wrap">{n.message}</div>
                <div className="text-xs text-gray-400 mt-2">
                  {formatTimeGmt1(n.createdAt)} <span className="opacity-70">GMT+1</span>
                </div>

                {typeof n.appointmentId === 'number' && (
                  <button
                    type="button"
                    onClick={() => onGoToAppointment(n.appointmentId!)}
                    className="mt-3 inline-flex items-center gap-2 rounded-xl border border-blue-500/30 bg-blue-500/10 px-3 py-2 text-xs font-semibold text-blue-100 hover:bg-blue-500/15 transition"
                    title="Ouvrir le rendez-vous (même popup que la liste)"
                  >
                    📌 Aller au rendez-vous
                  </button>
                )}
              </div>

              <button
                onClick={() => onDismiss(n.id)}
                className="p-2 rounded-xl bg-gray-800/60 border border-gray-700/50 hover:border-rose-400/40 transition"
                title="Fermer"
              >
                <CloseIcon />
              </button>
            </div>
          </div>
        ))}
      </div>
    );
  }
);

NotificationCenter.displayName = 'NotificationCenter';

// --------------------
// NEW: Free Time Modal
// --------------------
type Interval = { start: Date; end: Date };

function buildWorkdayBounds(date: Date) {
  const start = setMinutes(setHours(date, WORK_START_HOUR), 0);
  const end = setMinutes(setHours(date, WORK_END_HOUR), 0);
  return { start, end };
}

function toBusyIntervalsHighPriority(appointments: Appointment[], day: Date): Interval[] {
  const { start: dayStart, end: dayEnd } = buildWorkdayBounds(day);

  const highs = appointments
    .filter((a) => HIGH_IMPORTANCE.has(a.importance))
    .map((a) => {
      const st = parseUtcDate(a.appointmentTimeUTC);
      return { appointment: a, start: st, end: addMinutes(st, APPOINTMENT_DURATION_MINUTES) };
    })
    .filter((x) => {
      // keep only those that overlap work window
      return areIntervalsOverlapping(
        { start: x.start, end: x.end },
        { start: dayStart, end: dayEnd },
        { inclusive: false }
      );
    })
    .sort((a, b) => a.start.getTime() - b.start.getTime());

  // clamp into work bounds
  return highs.map((x) => ({
    start: isBefore(x.start, dayStart) ? dayStart : x.start,
    end: isAfter(x.end, dayEnd) ? dayEnd : x.end,
  }));
}

  function mergeIntervals(intervals: Interval[]): Interval[] {
    if (intervals.length === 0) return [];
    const sorted = [...intervals].sort((a, b) => a.start.getTime() - b.start.getTime());
    const res: Interval[] = [{ ...sorted[0] }];

    for (let i = 1; i < sorted.length; i++) {
      const last = res[res.length - 1];
      const cur = sorted[i];
      if (cur.start <= last.end) {
        last.end = new Date(Math.max(last.end.getTime(), cur.end.getTime()));
      } else {
        res.push({ ...cur });
      }
    }
    return res;
  }

  function computeFreeIntervals(work: Interval, busy: Interval[], minFreeMinutes: number): Interval[] {
    const mergedBusy = mergeIntervals(busy);

    const free: Interval[] = [];
    let cursor = work.start;

    for (const b of mergedBusy) {
      if (cursor < b.start) {
        const gap: Interval = { start: cursor, end: b.start };
        const mins = (gap.end.getTime() - gap.start.getTime()) / 60000;
        if (mins >= minFreeMinutes) free.push(gap);
      }
      cursor = new Date(Math.max(cursor.getTime(), b.end.getTime()));
    }

    if (cursor < work.end) {
      const gap: Interval = { start: cursor, end: work.end };
      const mins = (gap.end.getTime() - gap.start.getTime()) / 60000;
      if (mins >= minFreeMinutes) free.push(gap);
    }

    return free;
  }

  function isSlotInsideFree(slotStart: Date, slotMinutes: number, freeIntervals: Interval[]) {
    const slotEnd = addMinutes(slotStart, slotMinutes);
    return freeIntervals.some((f) => slotStart >= f.start && slotEnd <= f.end);
  }

const FreeTimeModal = React.memo(
  ({
    isOpen,
    onClose,
    selectedDate,
    appointments,
  }: {
    isOpen: boolean;
    onClose: () => void;
    selectedDate: Date;
    appointments: Appointment[];
  }) => {
          const work = useMemo(() => {
        const { start, end } = buildWorkdayBounds(selectedDate);
        return { start, end } as Interval;
      }, [selectedDate]);

      const busy = useMemo(
        () => toBusyIntervalsHighPriority(appointments, selectedDate),
        [appointments, selectedDate]
      );

      const freeIntervals = useMemo(() => {
        return computeFreeIntervals(work, busy, MIN_FREE_GAP_MINUTES);
      }, [work, busy]);

      const slots = useMemo(() => {
        const arr: { start: Date; label: string; free: boolean }[] = [];
        let cursor = work.start;

        while (isBefore(cursor, work.end)) {
          arr.push({
            start: cursor,
            label: format(cursor, 'HH:mm'),
            free: isSlotInsideFree(cursor, SLOT_MINUTES, freeIntervals),
          });
          cursor = addMinutes(cursor, SLOT_MINUTES);
        }
        return arr;
      }, [work, freeIntervals]);

    const freeCount = useMemo(() => slots.filter((s) => s.free).length, [slots]);
    const busyCount = useMemo(() => slots.length - freeCount, [slots, freeCount]);

    if (!isOpen) return null;

    return (
      <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-black/70 backdrop-blur-md" onClick={onClose}>
        <div
          className="w-full max-w-3xl bg-gradient-to-br from-gray-900 to-gray-800 rounded-3xl shadow-2xl overflow-hidden border border-gray-700/50"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="p-6 border-b border-gray-700/50 relative overflow-hidden">
            <div className="absolute inset-0 bg-gradient-to-r from-emerald-500/10 via-cyan-500/10 to-emerald-500/10 animate-gradient-x" />
            <div className="relative flex items-center justify-between">
              <div>
                <h3 className="text-2xl font-bold bg-gradient-to-r from-white to-emerald-200 bg-clip-text text-transparent">
                  Temps libres
                </h3>
                <p className="text-gray-300 mt-1">
                  {format(selectedDate, 'EEEE d MMMM yyyy', { locale: fr })} • 08:00 → 18:00
                </p>
                <p className="text-xs text-gray-400 mt-2">
                  * Calcul basé uniquement sur les RDV importance <span className="text-white font-semibold">4 & 5</span> (haute / très haute)
                  et une durée supposée de <span className="text-white font-semibold">{APPOINTMENT_DURATION_MINUTES} min</span>.
                </p>
              </div>

              <button
                onClick={onClose}
                className="p-3 rounded-xl bg-gradient-to-br from-gray-800 to-gray-900 border border-gray-700 hover:scale-110 hover:border-emerald-400/40 transition-all duration-300"
              >
                <CloseIcon />
              </button>
            </div>
          </div>

          <div className="p-6">
            <div className="flex items-center justify-between mb-5">
              <div className="text-sm text-gray-300">
                <span className="font-semibold text-white">{freeCount}</span> créneaux libres •{' '}
                <span className="font-semibold text-white">{busyCount}</span> occupés
              </div>

              <div className="flex items-center gap-3 text-xs">
                <div className="flex items-center gap-2">
                  <span className="inline-block w-3 h-3 rounded bg-emerald-500" />
                  <span className="text-gray-300">Libre</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="inline-block w-3 h-3 rounded bg-red-700" />
                  <span className="text-gray-300">Occupé</span>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
              {slots.map((s) => (
                <div
                  key={s.label}
                  className={[
                    'rounded-2xl border px-4 py-3 text-center font-semibold transition',
                    s.free
                      ? 'bg-gradient-to-br from-emerald-500/25 to-green-500/15 border-emerald-500/30 text-emerald-100'
                      : 'bg-gradient-to-br from-red-800/70 to-red-900/70 border-red-700/60 text-red-300',
                  ].join(' ')}
                >
                  {s.label}
                </div>
              ))}
            </div>
          </div>

          <div className="p-5 border-t border-gray-700/50 bg-gradient-to-r from-gray-900 to-gray-800 rounded-b-3xl">
            <div className="flex justify-end">
              <ModernButton onClick={onClose} variant="secondary">
                Fermer
              </ModernButton>
            </div>
          </div>
        </div>
      </div>
    );
  }
);

FreeTimeModal.displayName = 'FreeTimeModal';

// --------------------
// Appointment Modal Component 
// --------------------
const AppointmentModal = React.memo(({ appointment, isOpen, onClose }: AppointmentModalProps) => {
  const [telephoneNumber, setTelephoneNumber] = useState<string | null>(null);
  const [isFetchingPhone, setIsFetchingPhone] = useState(false);
  const [phoneError, setPhoneError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const priorityColors = useMemo(() => getPriorityColor(appointment.importance), [appointment.importance]);
  const appointmentTime = useMemo(() => parseUtcDate(appointment.appointmentTimeUTC), [appointment.appointmentTimeUTC]);

  const fetchTelephoneNumber = useCallback(async () => {
    if (!appointment.listID || !appointment.callID) {
      setPhoneError("ID de liste ou d'appel manquant");
      return;
    }

    try {
      setIsFetchingPhone(true);
      setPhoneError(null);

      const token = authService.getToken() || localStorage.getItem('jwtToken');

      if (!token) {
        setPhoneError('Authentication required. Please login again.');
        return;
      }

      const telephoneApi = axios.create({
        baseURL: 'http://localhost:8071/api',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
          Accept: 'application/json',
        },
        timeout: 10000,
        withCredentials: false,
      });

      const response = await telephoneApi.get<TelephoneResponse>(
        `/ask-call/telephone?listId=${appointment.listID}&callId=${appointment.callID}`
      );

      if (response.data && response.data.askTelephone) {
        setTelephoneNumber(response.data.askTelephone);
      } else {
        setPhoneError('Numéro de téléphone non disponible');
      }
    } catch (error: any) {
      console.error('Error fetching telephone number:', error);
      setPhoneError(error.response?.status === 404 ? 'Numéro de téléphone non trouvé' : 'Erreur lors de la récupération du numéro');
    } finally {
      setIsFetchingPhone(false);
    }
  }, [appointment.listID, appointment.callID]);

  const handleCopyNumber = useCallback(
    (e: React.MouseEvent<HTMLButtonElement>) => {
      e.stopPropagation();
      if (!telephoneNumber) return;

      navigator.clipboard
        .writeText(telephoneNumber)
        .then(() => {
          setCopied(true);
          setTimeout(() => setCopied(false), 2000);
        })
        .catch(() => {
          alert('Erreur lors de la copie du numéro');
        });
    },
    [telephoneNumber]
  );

  useEffect(() => {
    if (isOpen) {
      fetchTelephoneNumber();
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
      setCopied(false);
    }

    return () => {
      document.body.style.overflow = 'unset';
    };
  }, [isOpen, fetchTelephoneNumber]);

  if (!isOpen) return null;

  return (
    <div className="animate-fadeIn fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-black/70 backdrop-blur-md" onClick={onClose}>
      <div
        className="modal-content-enter w-full max-w-4xl bg-gradient-to-br from-gray-900 to-gray-800 rounded-3xl shadow-2xl overflow-hidden border border-gray-700/50"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="relative p-8 border-b border-gray-700/50 overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-r from-blue-500/10 via-purple-500/10 to-pink-500/10 animate-gradient-x" />

          <div className="relative flex items-center justify-between">
            <div className="flex items-center gap-6">
              <div className={`px-6 py-3 rounded-xl ${priorityColors.bg} border ${priorityColors.border} ${priorityColors.glow} hover:scale-105 transition-transform`}>
                <span className={`text-lg font-bold ${priorityColors.text}`}>{getPriorityLabel(appointment.importance)}</span>
              </div>
              <div>
                <h2 className="text-3xl font-bold bg-gradient-to-r from-white to-blue-100 bg-clip-text text-transparent">
                  Rendez-vous #{appointment.id}
                </h2>
                <div className="flex items-center gap-3 mt-3">
                  <div className="p-2 bg-gradient-to-r from-blue-500/20 to-purple-500/20 rounded-lg">
                    <ClockIcon />
                  </div>
                  <span className="text-lg font-medium text-blue-100">
                    {format(appointmentTime, 'HH:mm')} • {format(appointmentTime, 'EEEE d MMMM yyyy', { locale: fr })}
                  </span>
                </div>
              </div>
            </div>
            <button
              onClick={onClose}
              className="p-3 rounded-xl bg-gradient-to-br from-gray-800 to-gray-900 border border-gray-700 hover:scale-110 hover:border-red-400/50 transition-all duration-300"
            >
              <CloseIcon />
            </button>
          </div>
        </div>

        <div className="p-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            <div className="space-y-6">
              <div className="relative rounded-2xl p-6 bg-gradient-to-br from-gray-800/80 to-gray-900/80 border border-gray-700/50 backdrop-blur-sm overflow-hidden group hover:border-blue-500/30 transition-all duration-300">
                <div className="absolute inset-0 bg-gradient-to-r from-transparent via-blue-500/5 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-1000" />

                <h3 className="text-xl font-semibold text-white mb-6 relative z-10">
                  <span className="bg-gradient-to-r from-blue-400 to-cyan-400 bg-clip-text text-transparent">Détails Techniques</span>
                </h3>
                <div className="grid grid-cols-2 gap-4 relative z-10">
                  {[
                    { label: 'List ID', value: appointment.listID, color: 'from-blue-500/20 to-blue-600/20' },
                    { label: 'Call ID', value: appointment.callID, color: 'from-purple-500/20 to-purple-600/20' },
                    { label: 'Appointment ID', value: appointment.id, color: 'from-cyan-500/20 to-cyan-600/20' },
                    { label: 'Importance', value: `${appointment.importance}/5`, color: priorityColors.bg },
                  ].map((item, index) => (
                    <div
                      key={index}
                      className={`relative bg-gradient-to-br ${item.color} rounded-xl p-4 border border-gray-600/50 group/card hover:scale-[1.02] hover:border-blue-400/50 transition-all duration-300`}
                    >
                      <div className="text-sm text-gray-300 mb-1">{item.label}</div>
                      <div className="text-xl font-bold text-white">{item.value}</div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="space-y-6">
              <div className="relative rounded-2xl p-6 bg-gradient-to-br from-blue-900/40 to-cyan-900/40 border border-blue-700/30 overflow-hidden group hover:border-blue-400/50 transition-all duration-300">
                <div className="absolute inset-0 bg-gradient-to-r from-blue-500/10 via-cyan-500/10 to-blue-500/10 animate-gradient-x" />

                <div className="relative flex items-center gap-4 mb-6">
                  <div className="p-3 bg-gradient-to-r from-blue-500/30 to-cyan-500/30 rounded-xl animate-pulse">
                    <PhoneIcon />
                  </div>
                  <div>
                    <h3 className="text-xl font-semibold text-white">Numéro de Téléphone</h3>
                    <p className="text-gray-300 text-sm">Numéro à appeler pour ce rendez-vous</p>
                  </div>
                </div>

                <div className="relative text-center">
                  {isFetchingPhone ? (
                    <div className="flex flex-col items-center justify-center py-8">
                      <LoadingSpinner size="lg" type="primary" />
                      <span className="text-gray-300 mt-4 animate-pulse">Chargement du numéro...</span>
                    </div>
                  ) : telephoneNumber ? (
                    <>
                      <div className="text-4xl font-bold bg-gradient-to-r from-white to-cyan-200 bg-clip-text text-transparent mb-6 bg-gray-900/50 py-6 rounded-xl border-2 border-blue-500/30 backdrop-blur-sm">
                        {telephoneNumber}
                      </div>
                      <ModernButton onClick={handleCopyNumber} variant={copied ? 'secondary' : 'primary'} size="lg" className="w-full">
                        {copied ? (
                          '✓ Numéro copié !'
                        ) : (
                          <>
                            <svg className="w-5 h-5 inline mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={2}
                                d="M8 5H6a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2v-1M8 5a2 2 0 002 2h2a2 2 0 002-2M8 5a2 2 0 012-2h2a2 2 0 012 2m0 0h2a2 2 0 012 2v3m2 4H10m0 0l3-3m-3 3l3 3"
                              />
                            </svg>
                            Copier le numéro
                          </>
                        )}
                      </ModernButton>
                    </>
                  ) : phoneError ? (
                    <div className="flex flex-col items-center justify-center py-8">
                      <div className="p-4 bg-gradient-to-r from-red-500/20 to-rose-500/20 rounded-xl mb-4 animate-bounce">
                        <svg className="w-8 h-8 text-red-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                        </svg>
                      </div>
                      <div className="text-red-300 mb-3 font-semibold">{phoneError}</div>
                      <ModernButton
                        onClick={(e: React.MouseEvent<HTMLButtonElement>) => {
                          e.stopPropagation();
                          fetchTelephoneNumber();
                        }}
                        variant="outline"
                      >
                        Réessayer
                      </ModernButton>
                    </div>
                  ) : null}
                </div>
              </div>

              <div className="relative rounded-2xl p-6 bg-gradient-to-br from-gray-800/80 to-gray-900/80 border border-gray-700/50 overflow-hidden group hover:border-purple-400/50 transition-all duration-300">
                <div className="flex items-center gap-4 mb-6">
                  <div className="p-3 bg-gradient-to-r from-purple-500/30 to-pink-500/30 rounded-xl">
                    <MessageIcon />
                  </div>
                  <div>
                    <h3 className="text-xl font-semibold text-white">Message</h3>
                    <p className="text-gray-300 text-sm">Informations concernant le rendez-vous</p>
                  </div>
                </div>
                <div className="bg-gray-900/50 rounded-xl p-5 max-h-60 overflow-y-auto border border-gray-700/50">
                  <p className="text-gray-200 whitespace-pre-wrap leading-relaxed">{appointment.appointmentMessage || 'Aucun message fourni'}</p>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="p-6 border-t border-gray-700/50 bg-gradient-to-r from-gray-900 to-gray-800 rounded-b-3xl">
          <div className="flex justify-end gap-4">
            <ModernButton onClick={onClose} variant="secondary">
              Fermer
            </ModernButton>
          </div>
        </div>
      </div>
    </div>
  );
});

AppointmentModal.displayName = 'AppointmentModal';

// --------------------
// Appointment Card
// --------------------
const AppointmentCard = React.memo(({ appointment, onAppointmentClick }: AppointmentCardProps) => {
  const [isExpanded, setIsExpanded] = useState(false);

  const getPreviewMessage = useCallback((message: string): string => {
    if (!message) return '';

    const appointmentTakenIndex = message.toLowerCase().indexOf('appointment taken by');
    if (appointmentTakenIndex !== -1) {
      return message.substring(0, appointmentTakenIndex).trim();
    }

    return message.length > 100 ? message.substring(0, 100).trim() + '...' : message;
  }, []);

  const previewMessage = useMemo(() => getPreviewMessage(appointment.appointmentMessage || ''), [appointment.appointmentMessage, getPreviewMessage]);

  const fullMessage = appointment.appointmentMessage || '';
  const hasFullMessage = useMemo(() => fullMessage.length > previewMessage.length, [fullMessage, previewMessage]);

  const priorityColors = useMemo(() => getCardPriorityColor(appointment.importance), [appointment.importance]);

  const appointmentTime = useMemo(() => parseUtcDate(appointment.appointmentTimeUTC), [appointment.appointmentTimeUTC]);

  return (
    <div
      className={`relative overflow-hidden rounded-2xl border p-6 cursor-pointer transition-all duration-300 hover:scale-[1.01] group ${priorityColors.bg} ${priorityColors.border} ${priorityColors.glow}`}
      onClick={() => onAppointmentClick(appointment)}
    >
      <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-1000" />

      <div className="relative">
        <div className="flex items-start justify-between mb-4">
          <div className="flex items-center gap-3">
            <div className={`px-4 py-2 rounded-lg text-sm font-bold ${priorityColors.badge} border hover:scale-105 transition-transform`}>
              <div className="flex items-center gap-2">
                <span
                  className={`status-indicator w-2 h-2 rounded-full ${
                    appointment.importance >= 4
                      ? 'bg-gradient-to-r from-red-500 to-red-600'
                      : appointment.importance >= 2
                      ? 'bg-gradient-to-r from-green-500 to-emerald-600'
                      : 'bg-gradient-to-r from-gray-500 to-gray-600'
                  }`}
                />
                {getPriorityLabel(appointment.importance)}
              </div>
            </div>
            <span className="text-sm bg-gradient-to-r from-gray-100 to-gray-200 text-gray-700 px-3 py-1.5 rounded-lg border border-gray-300">
              #{appointment.id}
            </span>
          </div>

          <div className="text-right">
            <div className="text-2xl font-bold text-blue-900">{format(appointmentTime, 'HH:mm')}</div>
            <div className="text-sm text-blue-700">{format(appointmentTime, 'dd/MM/yy')}</div>
          </div>
        </div>

        <div className="mb-4">
          <div className="flex gap-4 mb-3">
            <div className="flex items-center gap-2">
              <span className="text-sm text-gray-600">ListID:</span>
              <span className="text-sm font-semibold text-gray-900">{appointment.listID}</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-sm text-gray-600">CallID:</span>
              <span className="text-sm font-semibold text-gray-900">{appointment.callID}</span>
            </div>
          </div>
        </div>

        {previewMessage && (
          <div className="mb-4">
            <p className="text-gray-700 line-clamp-2">{previewMessage}</p>
          </div>
        )}

        {hasFullMessage && (
          <button
            onClick={(e: React.MouseEvent<HTMLButtonElement>) => {
              e.stopPropagation();
              setIsExpanded(!isExpanded);
            }}
            className="text-sm font-medium flex items-center gap-2 transition-all group/btn"
          >
            <span className="text-blue-600 group-hover/btn:text-blue-700">{isExpanded ? 'Masquer les détails' : 'Afficher les détails'}</span>
            <svg className={`w-4 h-4 text-blue-500 transition-transform ${isExpanded ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
            </svg>
          </button>
        )}

        {isExpanded && hasFullMessage && (
          <div className="mt-4 pt-4 border-t border-gray-200 animate-slideInLeft">
            <p className="text-gray-700 whitespace-pre-wrap text-sm bg-gray-50 p-4 rounded-xl border border-gray-200">{fullMessage}</p>
          </div>
        )}
      </div>
    </div>
  );
});

AppointmentCard.displayName = 'AppointmentCard';

// --------------------
// Appointments List (UPDATED: button "Temps libres")
// --------------------
const AppointmentsList = React.memo(
  ({
    selectedDate,
    appointments,
    loading,
    priorityFilter,
    timeFilter,
    onPriorityFilterChange,
    onTimeFilterChange,
    onAppointmentClick,
    onOpenFreeTime,
  }: AppointmentsListProps) => {
    const filteredAppointments = useMemo(() => {
      return appointments
        .filter((appointment) => {
          if (priorityFilter !== 'all') {
            if (priorityFilter === '0' && appointment.importance !== 0) return false;
            if (priorityFilter !== '0' && appointment.importance !== parseInt(priorityFilter)) return false;
          }

          if (timeFilter !== 'all') {
            const appointmentTime = new Date(appointment.appointmentTimeUTC);
            const hour = appointmentTime.getHours();

            if (timeFilter === 'morning' && (hour < 7 || hour >= 11)) return false;
            if (timeFilter === 'afternoon' && (hour < 11 || hour >= 16)) return false;
            if (timeFilter === 'evening' && hour < 16) return false;
          }

          return true;
        })
        .sort((a, b) => new Date(a.appointmentTimeUTC).getTime() - new Date(b.appointmentTimeUTC).getTime());
    }, [appointments, priorityFilter, timeFilter]);

    if (!selectedDate) {
      return (
        <div className="empty-state h-full flex flex-col items-center justify-center bg-gradient-to-br from-gray-900/90 to-gray-800/90 rounded-3xl p-8 border border-gray-700/50">
          <div className="text-center">
            <div className="inline-flex items-center justify-center w-20 h-20 bg-gradient-to-br from-blue-500/20 to-purple-500/20 rounded-2xl mb-6 animate-float border border-blue-500/30">
              <CalendarIcon />
            </div>
            <h3 className="text-xl font-bold bg-gradient-to-r from-white to-blue-200 bg-clip-text text-transparent mb-3">Sélectionnez une date</h3>
            <p className="text-gray-400 animate-pulse">Cliquez sur une date dans le calendrier</p>
          </div>
        </div>
      );
    }

    if (loading) {
      return (
        <div className="h-full flex items-center justify-center bg-gradient-to-br from-gray-900/90 to-gray-800/90 rounded-3xl border border-gray-700/50">
          <div className="text-center">
            <LoadingSpinner size="lg" type="primary" />
            <p className="text-gray-400 mt-4 animate-pulse">Chargement des rendez-vous...</p>
          </div>
        </div>
      );
    }

    return (
      <div className="h-full flex flex-col bg-gradient-to-br from-gray-900/90 to-gray-800/90 rounded-3xl p-6 border border-gray-700/50 shadow-2xl">
        <div className="mb-6">
          <div className="flex items-start justify-between gap-4 mb-4">
            <div>
              <h3 className="text-2xl font-bold bg-gradient-to-r from-white to-blue-200 bg-clip-text text-transparent">
                {format(selectedDate, 'EEEE d MMMM yyyy', { locale: fr })}
              </h3>
              <p className="text-gray-400 mt-2">
                <span className="font-semibold text-white">{filteredAppointments.length}</span> rendez-vous
              </p>
            </div>

            <div className="flex flex-col items-end gap-3">
              <div className="status-indicator w-3 h-3 rounded-full bg-gradient-to-r from-emerald-400 to-green-500 animate-pulse" />
              <ModernButton onClick={() => onOpenFreeTime()} variant="outline" size="sm" className="!bg-gray-900/40 !text-white !border-gray-700/60">
                🟢 Temps libres
              </ModernButton>
            </div>
          </div>

          <div className="flex gap-3 mb-6">
            <div className="flex-1">
              <div className="relative group">
                <div className="absolute -inset-1 bg-gradient-to-r from-blue-500 to-purple-500 rounded-xl blur opacity-0 group-hover:opacity-20 transition duration-300" />
                <select
                  value={priorityFilter}
                  onChange={(e: React.ChangeEvent<HTMLSelectElement>) => onPriorityFilterChange(e.target.value)}
                  className="relative w-full bg-gray-800/50 border border-gray-700/50 rounded-xl px-4 py-3 text-gray-200 focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500/50 outline-none backdrop-blur-sm"
                >
                  <option value="all">🎯 Toutes priorités</option>
                  <option value="0">⚪ Indéfini</option>
                  <option value="1">🔵 Très basse</option>
                  <option value="2">🟢 Basse</option>
                  <option value="3">🟡 Moyenne</option>
                  <option value="4">🟠 Haute</option>
                  <option value="5">🔴 Très haute</option>
                </select>
              </div>
            </div>

            <div className="flex-1">
              <div className="relative group">
                <div className="absolute -inset-1 bg-gradient-to-r from-cyan-500 to-blue-500 rounded-xl blur opacity-0 group-hover:opacity-20 transition duration-300" />
                <select
                  value={timeFilter}
                  onChange={(e: React.ChangeEvent<HTMLSelectElement>) => onTimeFilterChange(e.target.value)}
                  className="relative w-full bg-gray-800/50 border border-gray-700/50 rounded-xl px-4 py-3 text-gray-200 focus:ring-2 focus:ring-cyan-500/50 focus:border-cyan-500/50 outline-none backdrop-blur-sm"
                >
                  <option value="all">🌞 Toute la journée</option>
                  <option value="morning">☀️ Matin</option>
                  <option value="afternoon">🌤️ Après-midi</option>
                  <option value="evening">🌙 Soir</option>
                </select>
              </div>
            </div>
          </div>
        </div>

        {filteredAppointments.length === 0 ? (
          <div className="empty-state flex-1 flex flex-col items-center justify-center text-center py-8">
            <div className="w-20 h-20 bg-gradient-to-br from-gray-800 to-gray-900 rounded-2xl flex items-center justify-center mb-6 animate-bounce border border-gray-700/50">
              <svg className="w-10 h-10 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.172 16.172a4 4 0 015.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <h4 className="text-lg font-semibold bg-gradient-to-r from-gray-300 to-gray-400 bg-clip-text text-transparent mb-3">Aucun rendez-vous</h4>
            <p className="text-gray-500">{appointments.length === 0 ? 'Aucun rendez-vous programmé' : 'Aucun rendez-vous ne correspond aux filtres'}</p>
          </div>
        ) : (
          <div className="flex-1 overflow-y-auto pr-2 space-y-4 appointments-list-pro">
            {filteredAppointments.map((appointment) => (
              <AppointmentCard
                key={`${appointment.id}-${appointment.appointmentTimeUTC}`}
                appointment={appointment}
                onAppointmentClick={onAppointmentClick}
              />
            ))}
          </div>
        )}
      </div>
    );
  }
);

AppointmentsList.displayName = 'AppointmentsList';

// --------------------
// Main Component (UPDATED: reminders + free time modal)
// --------------------
const EnqueteurCalendrier: React.FC = () => {
  const [currentDate, setCurrentDate] = useState<Date>(new Date());
  const [surveys, setSurveys] = useState<Survey[]>([]);
  const [selectedSurvey, setSelectedSurvey] = useState<Survey | null>(null);
  const [dailyCounts, setDailyCounts] = useState<DailyCounts>([]);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [loadingAppointments, setLoadingAppointments] = useState<boolean>(false);
  const [priorityFilter, setPriorityFilter] = useState<string>('all');
  const [timeFilter, setTimeFilter] = useState<string>('all');
  const [agentId, setAgentId] = useState<number | null>(null);
  const [authToken, setAuthToken] = useState<string | null>(null);
  const [hoveredDay, setHoveredDay] = useState<string | null>(null);

  // Appointment modal
  const [selectedAppointment, setSelectedAppointment] = useState<Appointment | null>(null);
  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);

  // NEW: free time modal
  const [isFreeTimeOpen, setIsFreeTimeOpen] = useState(false);

  // NEW: notifications
  const [notifs, setNotifs] = useState<AppNotification[]>([]);
  // NEW: persisted history (visible all day)
  const [notifHistory, setNotifHistory] = useState<AppNotification[]>([]);
  const [showNotifHistory, setShowNotifHistory] = useState<boolean>(false);

  // NEW: UTC clock tick (drives notifications)
  const [utcNow, setUtcNow] = useState<Date>(() => new Date());

  // NEW: day key for storage (based on GMT+1)
  const dayKey = useMemo(() => gmt1DayKey(utcNow), [utcNow]);
  const historyStorageKey = useMemo(
    () => `enq_notif_history_${agentId ?? 'na'}_${dayKey}`,
    [agentId, dayKey]
  );

  // Load persisted history when day/agent changes
  useEffect(() => {
    try {
      const raw = localStorage.getItem(historyStorageKey);
      if (!raw) {
        setNotifHistory([]);
        return;
      }
      const parsed = JSON.parse(raw) as AppNotification[];
      if (Array.isArray(parsed)) {
        setNotifHistory(parsed);
      } else {
        setNotifHistory([]);
      }
    } catch {
      setNotifHistory([]);
    }
  }, [historyStorageKey]);

  // NEW: notification sound for high importance (4/5)
  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const audioUnlockedRef = useRef<boolean>(false);

  // NEW: avoid duplicate notifications
  const firedNotifsRef = useRef<Set<string>>(new Set());

  const pushNotif = useCallback((title: string, message: string, appointmentId?: number) => {
    const id = `${Date.now()}-${Math.random().toString(16).slice(2)}`;
    const createdAt = Date.now();
    const item: AppNotification = { id, title, message, createdAt, appointmentId };

    setNotifs((prev) => [item, ...prev].slice(0, 5)); // max 5

    // Persist for the whole day (history)
    setNotifHistory((prev) => {
      const next = [item, ...prev].slice(0, 200); // keep last 200 of the day
      try {
        localStorage.setItem(historyStorageKey, JSON.stringify(next));
      } catch {
        // ignore storage errors
      }
      return next;
    });

    // auto dismiss after 12s
    window.setTimeout(() => {
      setNotifs((prev) => prev.filter((x) => x.id !== id));
    }, 12000);
  }, [historyStorageKey]);

  const dismissNotif = useCallback((id: string) => {
    setNotifs((prev) => prev.filter((x) => x.id !== id));
  }, []);

  const clearNotifHistory = useCallback(() => {
    setNotifHistory([]);
    try {
      localStorage.removeItem(historyStorageKey);
    } catch {
      // ignore
    }
  }, [historyStorageKey]);

  // Ask browser notification permission once (non-blocking)
  useEffect(() => {
    if (!('Notification' in window)) return;
    if (Notification.permission === 'default') {
      // Optional: you can remove this auto-request and ask via a button if you prefer
      Notification.requestPermission().catch(() => {});
    }
  }, []);

  // NEW: UTC clock updater (1s)
  useEffect(() => {
    const id = window.setInterval(() => setUtcNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);


  // NEW: unlock audio on first user gesture (required by most browsers)
  useEffect(() => {
    const unlock = () => {
      if (audioUnlockedRef.current) return;
      try {
        const Ctx = (window.AudioContext || (window as any).webkitAudioContext) as
          | (new () => AudioContext)
          | undefined;
        if (!Ctx) return;

        const ctx = audioCtxRef.current ?? new Ctx();
        audioCtxRef.current = ctx;
        if (ctx.state === 'suspended') {
          ctx.resume().catch(() => {});
        }

        // tiny (almost silent) beep to unlock
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        gain.gain.value = 0.0001;
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start();
        osc.stop(ctx.currentTime + 0.05);

        audioUnlockedRef.current = true;
      } catch {
        // ignore
      }

      window.removeEventListener('pointerdown', unlock);
    };

    window.addEventListener('pointerdown', unlock);
    return () => window.removeEventListener('pointerdown', unlock);
  }, []);

  const playHighImportanceSound = useCallback(
    async (importance: number) => {
      if (!soundEnabled) return;
      if (!HIGH_IMPORTANCE.has(importance)) return;

      try {
        const Ctx = (window.AudioContext || (window as any).webkitAudioContext) as
          | (new () => AudioContext)
          | undefined;
        if (!Ctx) return;

        const ctx = audioCtxRef.current ?? new Ctx();
        audioCtxRef.current = ctx;
        if (ctx.state === 'suspended') {
          await ctx.resume().catch(() => {});
        }

        const now = ctx.currentTime;
        const beeps = importance === 5 ? 3 : 2;
        const baseFreq = importance === 5 ? 880 : 660;

        for (let i = 0; i < beeps; i++) {
          const t0 = now + i * 0.22;
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();

          osc.type = 'sine';
          osc.frequency.setValueAtTime(baseFreq, t0);

          // quick attack/decay envelope
          gain.gain.setValueAtTime(0.0001, t0);
          gain.gain.exponentialRampToValueAtTime(0.25, t0 + 0.01);
          gain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.14);

          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(t0);
          osc.stop(t0 + 0.16);
        }
      } catch {
        // ignore (autoplay policies, etc.)
      }
    },
    [soundEnabled]
  );

  // Initialize auth
  useEffect(() => {
    const user: UserInfo | null = authService.getCurrentUser();
    const token = authService.getToken();

    if (user && token) {
      if (user.agentId) {
        setAgentId(user.agentId);
      } else {
        authService.fetchAgentId().then((id) => {
          if (id) setAgentId(id);
        });
      }
      setAuthToken(token);
    }
  }, []);

  // API config
  const api = useMemo(() => {
    return axios.create({
      baseURL: 'http://localhost:8073/api',
      headers: {
        Authorization: `Bearer ${authToken}`,
        'Content-Type': 'application/json',
      },
    });
  }, [authToken]);

  // Fetch surveys
  useEffect(() => {
    const fetchSurveys = async () => {
      if (!agentId || !authToken) return;

      try {
        setLoading(true);
        const response = await api.get<number[]>(`/statistics/agent/${agentId}/tasks`);
        const surveyIds = response.data;

        const surveyPromises = surveyIds.map((id) => api.get<Survey>(`/test/survey/${id}`));

        const surveyResponses = await Promise.allSettled(surveyPromises);
        const surveysData = surveyResponses
          .filter((result): result is PromiseFulfilledResult<AxiosResponse<Survey>> => result.status === 'fulfilled')
          .map((result) => result.value.data);

        setSurveys(surveysData);

        if (surveysData.length > 0 && !selectedSurvey) {
          setSelectedSurvey(surveysData[0]);
        }
      } catch (error) {
        console.error('Error fetching surveys:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchSurveys();
  }, [agentId, authToken, api, selectedSurvey]);

  // Fetch daily counts
  useEffect(() => {
    const fetchDailyCounts = async () => {
      if (!selectedSurvey || !agentId) return;

      try {
        setLoading(true);
        const startOfMonthDate = startOfMonth(currentDate);
        const endOfMonthDate = endOfMonth(currentDate);

        const response = await api.get<DailyCounts>(
          `/appointments/daily-counts/agent?agentId=${agentId}&start=${format(startOfMonthDate, 'yyyy-MM-dd')}&end=${format(
            endOfMonthDate,
            'yyyy-MM-dd'
          )}&surveyId=${selectedSurvey.id}`
        );

        setDailyCounts(response.data);
      } catch (error) {
        console.error('Error fetching daily counts:', error);
        setDailyCounts([]);
      } finally {
        setLoading(false);
      }
    };

    if (selectedSurvey) {
      fetchDailyCounts();
    }
  }, [selectedSurvey, currentDate, agentId, api]);

  const dailyCountsMap = useMemo(() => {
    const map: Record<string, number> = {};
    dailyCounts.forEach((item) => {
      map[item.date] = item.count;
    });
    return map;
  }, [dailyCounts]);

  // Fetch appointments for selected date
  const fetchAppointments = useCallback(
    async (date: Date) => {
      if (!selectedSurvey || !agentId) return;

      try {
        setLoadingAppointments(true);
        setSelectedDate(date);

        const response = await api.get<Appointment[]>(
          `/appointments/by-agent-range?agentId=${agentId}&start=${format(date, 'yyyy-MM-dd')}&end=${format(
            date,
            'yyyy-MM-dd'
          )}&surveyId=${selectedSurvey.id}`
        );

        setAppointments(response.data);
      } catch (error) {
        console.error('Error fetching appointments:', error);
        setAppointments([]);
      } finally {
        setLoadingAppointments(false);
      }
    },
    [selectedSurvey, agentId, api]
  );

  // NEW: when UTC clock matches an appointment time, fire a notification
  useEffect(() => {
    if (!appointments || appointments.length === 0) return;

    const nowMs = utcNow.getTime();

    for (const a of appointments) {
      const startDate = parseUtcDate(a.appointmentTimeUTC);
      const startMs = startDate.getTime();
      if (!Number.isFinite(startMs)) continue;

      // 1) Reminder (optional): RDV dans X minutes
      const remindAtMs = startMs - REMINDER_MINUTES_BEFORE * 60_000;
      const reminderKey = `${a.id}-${a.appointmentTimeUTC}-reminder`;
      if (nowMs >= remindAtMs && nowMs < remindAtMs + 30_000 && !firedNotifsRef.current.has(reminderKey)) {
        const title = HIGH_IMPORTANCE.has(a.importance)
          ? (a.importance === 5 ? '🔴 RDV très important bientôt' : '🟠 RDV important bientôt')
          : '⏰ RDV bientôt';

        const message = `Rendez-vous dans ${REMINDER_MINUTES_BEFORE} min (UTC)
Heure: ${formatUtcClock(startDate).time} • Date: ${formatUtcClock(startDate).date}
Importance: ${getPriorityLabel(a.importance)}
ID: #${a.id} • ListID: ${a.listID} • CallID: ${a.callID}`;

        pushNotif(title, message, a.id);
        playHighImportanceSound(a.importance).catch(() => {});
        try {
          if ('Notification' in window && Notification.permission === 'granted') {
            new Notification(title, { body: message });
          }
        } catch {
          // ignore
        }

        firedNotifsRef.current.add(reminderKey);
      }

      // 2) Exact time match (within 30s window to avoid missing due to scheduling jitter)
      const dueKey = `${a.id}-${a.appointmentTimeUTC}-due`;
      if (nowMs >= startMs && nowMs < startMs + 30_000 && !firedNotifsRef.current.has(dueKey)) {
        const title = HIGH_IMPORTANCE.has(a.importance)
          ? (a.importance === 5 ? '🔴 RDV maintenant (UTC)' : '🟠 RDV maintenant (UTC)')
          : '📅 RDV maintenant (UTC)';

        const message = `Vous avez un rendez-vous maintenant (UTC)
Heure: ${formatUtcClock(startDate).time} • Date: ${formatUtcClock(startDate).date}
Importance: ${getPriorityLabel(a.importance)}
ID: #${a.id} • ListID: ${a.listID} • CallID: ${a.callID}`;

        pushNotif(title, message, a.id);
        playHighImportanceSound(a.importance).catch(() => {});
        try {
          if ('Notification' in window && Notification.permission === 'granted') {
            new Notification(title, { body: message });
          }
        } catch {
          // ignore
        }

        firedNotifsRef.current.add(dueKey);
      }
    }
  }, [utcNow, appointments, pushNotif, playHighImportanceSound]);

  // Navigate months
  const navigateMonth = useCallback((direction: number) => {
    setCurrentDate((prev) => {
      const newDate = new Date(prev);
      newDate.setMonth(prev.getMonth() + direction);
      return newDate;
    });
    setAppointments([]);
    setSelectedDate(null);
    setDailyCounts([]);
  }, []);

  // Survey select
  const handleSurveySelect = useCallback(
    (surveyId: string) => {
      const survey = surveys.find((s) => s.id.toString() === surveyId);
      if (survey) {
        setSelectedSurvey(survey);
        setAppointments([]);
        setSelectedDate(null);
        setDailyCounts([]);
      }
    },
    [surveys]
  );

  const handleAppointmentClick = useCallback((appointment: Appointment) => {
    setSelectedAppointment(appointment);
    setIsModalOpen(true);
  }, []);

  // NEW: reopen the same appointment modal from a notification/history entry
  const goToAppointmentById = useCallback(
    (appointmentId: number) => {
      const appt = appointments.find((x) => x.id === appointmentId);
      if (appt) {
        // Close history panel (optional) and open the same modal as clicking in the list
        setShowNotifHistory(false);
        handleAppointmentClick(appt);
        return;
      }

      pushNotif(
        '⚠️ Rendez-vous introuvable',
        `Le rendez-vous #${appointmentId} n'est pas dans la liste actuellement chargée.\n` +
          `Astuce: sélectionnez le bon jour dans le calendrier pour charger ses rendez-vous, puis réessayez.`
      );
    },
    [appointments, handleAppointmentClick, pushNotif]
  );

  const handleModalClose = useCallback(() => {
    setIsModalOpen(false);
    setSelectedAppointment(null);
  }, []);

  const handlePriorityFilterChange = useCallback((filter: string) => {
    setPriorityFilter(filter);
  }, []);

  const handleTimeFilterChange = useCallback((filter: string) => {
    setTimeFilter(filter);
  }, []);

  const calendarDays = useMemo((): CalendarDay[] => {
    const monthStart = startOfMonth(currentDate);
    const monthEnd = endOfMonth(currentDate);
    const days = eachDayOfInterval({ start: monthStart, end: monthEnd });

    return days.map((day) => {
      const dateString = format(day, 'yyyy-MM-dd');
      const count = dailyCountsMap[dateString] || 0;

      return {
        date: day,
        formattedDate: format(day, 'd'),
        isCurrentMonth: isSameMonth(day, currentDate),
        isToday: isToday(day),
        appointmentCount: count,
        dateString,
      };
    });
  }, [currentDate, dailyCountsMap]);

  const getCountColorClass = useCallback((count: number): string => {
    if (count === 0) return 'bg-gradient-to-r from-gray-800/50 to-gray-900/50 text-gray-400 border-gray-700/50';
    if (count <= 2) return 'bg-gradient-to-r from-emerald-500/20 to-green-500/20 text-emerald-300 border-emerald-500/30';
    if (count <= 5) return 'bg-gradient-to-r from-amber-500/20 to-yellow-500/20 text-amber-300 border-amber-500/30';
    return 'bg-gradient-to-r from-rose-500/20 to-pink-500/20 text-rose-300 border-rose-500/30';
  }, []);

  const getDayColumnClass = useCallback((date: Date, index: number): string => {
    const dayOfWeek = date.getDay();
    const colStartClasses = ['col-start-7', 'col-start-1', 'col-start-2', 'col-start-3', 'col-start-4', 'col-start-5', 'col-start-6'];
    return index === 0 ? colStartClasses[dayOfWeek] : '';
  }, []);

  if (!agentId || !authToken) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-blue-900/30 flex justify-center items-center p-4">
        <style>{ENQUETEUR_CALENDRIER_CSS}</style>
        <div className="text-center max-w-md bg-gradient-to-br from-gray-800/80 to-gray-900/80 rounded-3xl p-8 shadow-2xl border border-gray-700/50 animate-fadeIn">
          <div className="w-20 h-20 bg-gradient-to-br from-blue-500/20 to-purple-500/20 rounded-2xl flex items-center justify-center mx-auto mb-6 animate-float border border-blue-500/30">
            <svg className="w-10 h-10 text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"
              />
            </svg>
          </div>
          <h3 className="text-xl font-semibold bg-gradient-to-r from-white to-blue-200 bg-clip-text text-transparent mb-3">Accès restreint</h3>
          <p className="text-gray-400 mb-6">Veuillez vous connecter pour accéder au calendrier</p>
          <ModernButton onClick={() => window.location.reload()}>
            Recharger la page
          </ModernButton>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-blue-900/30 p-4 md:p-8 animate-fadeIn">
      {/* NEW: notification center */}
      <NotificationCenter items={notifs} onDismiss={dismissNotif} onGoToAppointment={goToAppointmentById} />

      <div className="max-w-7xl mx-auto">
        <div className="mb-8 animate-slideInLeft">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-6">
            <div className="flex items-center gap-4">
              <div className="p-4 bg-gradient-to-br from-blue-500/20 via-purple-500/20 to-pink-500/20 rounded-xl shadow-2xl animate-float border border-blue-500/30">
                <CalendarIcon />
              </div>
              <div>
                <h1 className="text-4xl md:text-5xl font-bold bg-gradient-to-r from-white via-blue-200 to-cyan-200 bg-clip-text text-transparent">
                  Calendrier des Rendez-vous
                </h1>
              </div>
            </div>

            {/* NEW: UTC clock (drives notifications) + sound toggle */}
            <div className="flex items-center gap-3">
              <UtcClock now={utcNow} />
              <button
                type="button"
                onClick={() => setSoundEnabled((v) => !v)}
                className="rounded-2xl border border-gray-700/50 bg-gray-900/60 px-3 py-2 text-xs font-semibold text-gray-200 hover:bg-gray-800/70 transition"
                title="Activer / désactiver le son pour les RDV importance 4/5"
              >
                {soundEnabled ? '🔊 Son: ON' : '🔇 Son: OFF'}
              </button>

              <button
                type="button"
                onClick={() => setShowNotifHistory((v) => !v)}
                className="rounded-2xl border border-gray-700/50 bg-gray-900/60 px-3 py-2 text-xs font-semibold text-gray-200 hover:bg-gray-800/70 transition"
                title="Voir l'historique des notifications (sauvegardé pour la journée)"
              >
                🧾 Historique: {notifHistory.length}
              </button>
            </div>
          </div>
        </div>

        {showNotifHistory && (
          <div className="mb-6 rounded-3xl border border-gray-700/50 bg-gradient-to-br from-gray-900/70 to-gray-800/60 backdrop-blur-md p-4 shadow-2xl">
            <div className="flex items-center justify-between gap-3 mb-3">
              <div>
                <div className="text-sm font-bold text-gray-100">Historique des notifications (GMT+1)</div>
                <div className="text-xs text-gray-400">Sauvegardé localement pour la journée • {dayKey}</div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={clearNotifHistory}
                  className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs font-semibold text-rose-200 hover:bg-rose-500/15 transition"
                >
                  Effacer
                </button>
                <button
                  type="button"
                  onClick={() => setShowNotifHistory(false)}
                  className="rounded-xl border border-gray-700/50 bg-gray-900/60 px-3 py-2 text-xs font-semibold text-gray-200 hover:bg-gray-800/70 transition"
                >
                  Fermer
                </button>
              </div>
            </div>

            {notifHistory.length === 0 ? (
              <div className="text-sm text-gray-400">Aucune notification aujourd'hui.</div>
            ) : (
              <div className="max-h-[320px] overflow-y-auto pr-1 space-y-3 scrollbar-thin">
                {notifHistory.map((n) => (
                  <div key={n.id} className="rounded-2xl border border-gray-700/50 bg-gray-900/50 p-3">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="text-sm font-semibold text-gray-100">{n.title}</div>
                        <div className="text-sm text-gray-200 mt-1 whitespace-pre-wrap">{n.message}</div>
                        <div className="text-xs text-gray-400 mt-2">{formatTimeGmt1(n.createdAt)} GMT+1</div>

                        {typeof n.appointmentId === 'number' && (
                          <button
                            type="button"
                            onClick={() => goToAppointmentById(n.appointmentId!)}
                            className="mt-3 inline-flex items-center gap-2 rounded-xl border border-blue-500/30 bg-blue-500/10 px-3 py-2 text-xs font-semibold text-blue-100 hover:bg-blue-500/15 transition"
                            title="Ouvrir le rendez-vous (même popup que la liste)"
                          >
                            📌 Aller au rendez-vous
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        <div className="mb-8 animate-slideInLeft" style={{ animationDelay: '100ms' }}>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-white">📊 Sélectionnez un sondage</h2>
            <div className="text-sm text-gray-400">
              {loading ? <span className="animate-pulse">Chargement...</span> : <span className="font-semibold text-white">{surveys.length}</span>} disponible(s)
            </div>
          </div>

          {loading ? (
            <div className="w-full bg-gradient-to-r from-gray-800 to-gray-900 rounded-xl h-12 animate-pulse border border-gray-700/50" />
          ) : surveys.length === 0 ? (
            <div className="text-center py-6 bg-gradient-to-br from-gray-800/50 to-gray-900/50 rounded-2xl border border-gray-700/50">
              <p className="text-gray-500">Aucun sondage disponible</p>
            </div>
          ) : (
            <div className="relative group">
              <div className="absolute -inset-1 bg-gradient-to-r from-blue-500 to-purple-500 rounded-xl blur opacity-0 group-hover:opacity-20 transition duration-300" />
              <select
                value={selectedSurvey?.id || ''}
                onChange={(e) => handleSurveySelect(e.target.value)}
                className="relative w-full bg-gray-800/50 border border-gray-700/50 rounded-xl px-4 py-3 text-gray-200 focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500/50 outline-none appearance-none backdrop-blur-sm"
              >
                <option value="" disabled className="bg-gray-800">
                  Sélectionnez un sondage...
                </option>
                {surveys.map((survey) => (
                  <option key={survey.id} value={survey.id} className="bg-gray-800">
                    {survey.title || `Sondage ${survey.id}`}
                  </option>
                ))}
              </select>
              <div className="absolute inset-y-0 right-0 flex items-center px-3 pointer-events-none">
                <ChevronDownIcon />
              </div>
            </div>
          )}
        </div>

        {selectedSurvey && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            <div className="lg:col-span-2 animate-slideInUp">
              <div className="bg-gradient-to-br from-gray-800/80 to-gray-900/80 rounded-3xl shadow-2xl p-6 border border-gray-700/50">
                <div className="flex items-center justify-between mb-8">
                  <div className="flex items-center gap-4">
                    <ModernButton onClick={() => navigateMonth(-1)} variant="outline" size="sm">
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                      </svg>
                    </ModernButton>

                    <h2 className="text-2xl font-bold bg-gradient-to-r from-white to-blue-200 bg-clip-text text-transparent">
                      {format(currentDate, 'MMMM yyyy', { locale: fr })}
                    </h2>

                    <ModernButton onClick={() => navigateMonth(1)} variant="outline" size="sm">
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                      </svg>
                    </ModernButton>
                  </div>

                  <ModernButton
                    onClick={() => {
                      const today = new Date();
                      setCurrentDate(today);
                      fetchAppointments(today);
                    }}
                    variant="primary"
                  >
                    Aujourd'hui
                  </ModernButton>
                </div>

                <div className="grid grid-cols-7 gap-2 mb-4">
                  {['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'].map((day, index) => (
                    <div key={day} className="text-center py-3">
                      <span className={`text-sm font-semibold ${index === 5 ? 'text-blue-400' : index === 6 ? 'text-rose-400' : 'text-gray-400'}`}>
                        {day}
                      </span>
                    </div>
                  ))}
                </div>

                <div className="grid grid-cols-7 gap-2">
                  {calendarDays.map((day, index) => {
                    const isSelected = selectedDate && format(selectedDate, 'yyyy-MM-dd') === day.dateString;
                    const isWeekend = day.date.getDay() === 0 || day.date.getDay() === 6;
                    const colStartClass = getDayColumnClass(day.date, index);

                    return (
                      <div
                        key={day.dateString}
                        className={`${colStartClass} relative`}
                        onMouseEnter={() => setHoveredDay(day.dateString)}
                        onMouseLeave={() => setHoveredDay(null)}
                      >
                        {hoveredDay === day.dateString && !isSelected && (
                          <div className="absolute inset-0 bg-gradient-to-br from-blue-500/20 to-cyan-500/20 rounded-xl blur-sm animate-pulse" />
                        )}

                        <div
                          className={`calendar-day min-h-[120px] rounded-xl p-4 cursor-pointer transition-all duration-300 border-2 ${
                            day.isToday
                              ? 'bg-gradient-to-br from-blue-500/20 to-cyan-500/20 border-blue-500/50'
                              : isWeekend && day.isCurrentMonth
                              ? 'bg-gradient-to-br from-gray-800/50 to-gray-900/50 border-gray-700/50'
                              : 'bg-gradient-to-br from-gray-800/80 to-gray-900/80'
                          } ${!day.isCurrentMonth ? 'opacity-40' : ''} ${
                            isSelected ? 'bg-gradient-to-br from-blue-600/30 to-purple-600/30 border-blue-500' : 'hover:border-blue-400/50 hover:scale-[1.02] border-gray-700/50'
                          }`}
                          onClick={() => fetchAppointments(day.date)}
                        >
                          <div className="flex justify-between items-start mb-2">
                            <span className={`text-lg font-bold ${day.isToday || isSelected || day.isCurrentMonth ? 'text-white' : 'text-gray-500'}`}>
                              {day.formattedDate}
                            </span>

                            {day.isToday && !isSelected && <div className="w-2 h-2 bg-gradient-to-r from-blue-400 to-cyan-400 rounded-full animate-bounce" />}
                          </div>

                          {day.appointmentCount > 0 && (
                            <div className="mt-3 flex justify-center">
                              <div className={`px-4 py-2 rounded-lg text-sm font-bold border ${getCountColorClass(day.appointmentCount)}`}>
                                {day.appointmentCount} RDV
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="lg:col-span-1 animate-slideInUp" style={{ animationDelay: '200ms' }}>
              <div className="h-[calc(100vh-12rem)]">
                <AppointmentsList
                  selectedDate={selectedDate}
                  appointments={appointments}
                  loading={loadingAppointments}
                  priorityFilter={priorityFilter}
                  timeFilter={timeFilter}
                  onPriorityFilterChange={handlePriorityFilterChange}
                  onTimeFilterChange={handleTimeFilterChange}
                  onAppointmentClick={handleAppointmentClick}
                  onOpenFreeTime={() => setIsFreeTimeOpen(true)}
                />
              </div>
            </div>
          </div>
        )}

        {!selectedSurvey && surveys.length > 0 && (
          <div className="text-center py-12 bg-gradient-to-br from-gray-800/50 to-gray-900/50 rounded-3xl shadow-lg border border-gray-700/50 animate-fadeIn">
            <div className="w-20 h-20 bg-gradient-to-br from-blue-500/10 to-purple-500/10 rounded-2xl flex items-center justify-center mx-auto mb-6 animate-float border border-blue-500/30">
              <svg className="w-10 h-10 text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
              </svg>
            </div>
            <h3 className="text-lg font-semibold bg-gradient-to-r from-white to-blue-200 bg-clip-text text-transparent mb-3">📋 Sélectionnez un sondage</h3>
            <p className="text-gray-400">Choisissez un sondage pour afficher le calendrier</p>
          </div>
        )}

        {surveys.length === 0 && !loading && (
          <div className="text-center py-12 bg-gradient-to-br from-gray-800/50 to-gray-900/50 rounded-3xl shadow-lg border border-gray-700/50 animate-fadeIn">
            <div className="w-20 h-20 bg-gradient-to-br from-gray-800 to-gray-900 rounded-2xl flex items-center justify-center mx-auto mb-6 animate-bounce border border-gray-700/50">
              <svg className="w-10 h-10 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.172 16.172a4 4 0 015.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <h3 className="text-lg font-semibold bg-gradient-to-r from-gray-300 to-gray-400 bg-clip-text text-transparent mb-3">📭 Aucun sondage disponible</h3>
            <p className="text-gray-500">Vous n'avez aucun sondage assigné à votre compte</p>
          </div>
        )}
      </div>

      {/* Appointment Modal */}
      {isModalOpen && selectedAppointment && (
        <AppointmentModal appointment={selectedAppointment} isOpen={isModalOpen} onClose={handleModalClose} />
      )}

      {/* NEW: Free Time Modal */}
      {isFreeTimeOpen && selectedDate && (
        <FreeTimeModal isOpen={isFreeTimeOpen} onClose={() => setIsFreeTimeOpen(false)} selectedDate={selectedDate} appointments={appointments} />
      )}
    </div>
  );
};

export default EnqueteurCalendrier;
