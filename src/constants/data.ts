import type { KanbanData, CalendarEvent, StatCard, InboxMessage } from '../types';

export const AVATARS: string[] = [];

export const PRIORITY_COLORS: Record<string, string> = {
  Low:    'bg-blue-100 text-blue-700',
  Medium: 'bg-orange-100 text-orange-700',
  High:   'bg-red-100 text-red-700',
};

export const STATUS_COLORS: Record<string, string> = {
  'Not Started': 'bg-slate-100 text-slate-600',
  'In Research': 'bg-orange-100 text-orange-600',
  'On Track':    'bg-green-100 text-green-600',
  'In Progress': 'bg-blue-100 text-blue-700',
  'Complete':    'bg-purple-100 text-purple-600',
  'Done':        'bg-emerald-100 text-emerald-600',
  'todo':        'bg-slate-100 text-slate-600',
  'in_progress': 'bg-blue-100 text-blue-700',
  'in_review':   'bg-amber-100 text-amber-700',
  'done':        'bg-emerald-100 text-emerald-600',
};

export const STATUS_DOTS: Record<string, string> = {
  'Not Started': 'bg-slate-400',
  'In Research': 'bg-orange-400',
  'On Track':    'bg-green-500',
  'In Progress': 'bg-blue-500',
  'Complete':    'bg-purple-500',
  'Done':        'bg-emerald-500',
  'todo':        'bg-slate-400',
  'in_progress': 'bg-blue-500',
  'in_review':   'bg-amber-500',
  'done':        'bg-emerald-500',
};

// Empty initial kanban data — boards and cards load from API
export const initialKanbanData: KanbanData = {
  cards: {},
  columns: {},
  columnOrder: [],
};

// Dashboard stats — loaded from API, these are only for fallback shape
export const DASHBOARD_STATS: StatCard[] = [];

// Inbox messages — loaded from API
export const INBOX_MESSAGES: InboxMessage[] = [];

// Calendar events — static placeholder (calendar view uses its own data)
export const CALENDAR_EVENTS: CalendarEvent[] = [];
