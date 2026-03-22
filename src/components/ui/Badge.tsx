import React from 'react';
import { cn } from '../../utils/cn';

const STATUS_STYLES: Record<string, string> = {
  'todo':         'bg-slate-100 text-slate-600 border border-slate-200',
  'in_progress':  'bg-blue-50 text-blue-700 border border-blue-200',
  'in_review':    'bg-amber-50 text-amber-700 border border-amber-200',
  'done':         'bg-emerald-50 text-emerald-700 border border-emerald-200',
  'Not Started':  'bg-slate-100 text-slate-600 border border-slate-200',
  'In Research':  'bg-orange-50 text-orange-700 border border-orange-200',
  'On Track':     'bg-green-50 text-green-700 border border-green-200',
  'In Progress':  'bg-blue-50 text-blue-700 border border-blue-200',
  'Complete':     'bg-purple-50 text-purple-700 border border-purple-200',
  'Done':         'bg-emerald-50 text-emerald-700 border border-emerald-200',
};

const STATUS_DOTS: Record<string, string> = {
  'todo':        'bg-slate-400',
  'in_progress': 'bg-blue-500',
  'in_review':   'bg-amber-500',
  'done':        'bg-emerald-500',
  'Not Started': 'bg-slate-400',
  'In Research': 'bg-orange-500',
  'On Track':    'bg-green-500',
  'In Progress': 'bg-blue-500',
  'Complete':    'bg-purple-500',
  'Done':        'bg-emerald-500',
};

const PRIORITY_STYLES: Record<string, string> = {
  Low:    'bg-sky-50 text-sky-700 border border-sky-200',
  Medium: 'bg-amber-50 text-amber-700 border border-amber-200',
  High:   'bg-rose-50 text-rose-700 border border-rose-200',
  low:    'bg-sky-50 text-sky-700 border border-sky-200',
  medium: 'bg-amber-50 text-amber-700 border border-amber-200',
  high:   'bg-rose-50 text-rose-700 border border-rose-200',
};

// Exported so other components can use them
export { STATUS_STYLES, STATUS_DOTS, PRIORITY_STYLES };

interface BadgeProps {
  label: string;
  type?: 'status' | 'priority' | 'tag';
  className?: string;
  onClick?: () => void;
}

export const Badge: React.FC<BadgeProps> = ({ label, type = 'tag', className, onClick }) => {
  const displayLabel = label === 'todo' ? 'To Do'
    : label === 'in_progress' ? 'In Progress'
    : label === 'in_review'   ? 'In Review'
    : label === 'done'        ? 'Done'
    : label;

  let colorClass = 'bg-slate-100 text-slate-600 border border-slate-200';
  if (type === 'status')   colorClass = STATUS_STYLES[label]   ?? colorClass;
  if (type === 'priority') colorClass = PRIORITY_STYLES[label] ?? colorClass;

  return (
    <span
      onClick={onClick}
      className={cn(
        'inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold',
        colorClass,
        onClick && 'cursor-pointer hover:opacity-80 transition-opacity',
        className
      )}
    >
      {type === 'status' && (
        <span className={cn('w-1.5 h-1.5 rounded-full inline-block shrink-0', STATUS_DOTS[label] ?? 'bg-slate-400')} />
      )}
      {displayLabel}
    </span>
  );
};
