import React from 'react';
import { cn } from '../../utils/cn';

interface SkeletonProps { className?: string }

export const Skeleton: React.FC<SkeletonProps> = ({ className }) => (
  <div className={cn('animate-pulse bg-slate-200 rounded-lg', className)} />
);

export const CardSkeleton: React.FC = () => (
  <div className="bg-white rounded-xl p-4 mb-3 border border-slate-100 space-y-3">
    <Skeleton className="h-4 w-24" />
    <Skeleton className="h-4 w-full" />
    <Skeleton className="h-3 w-3/4" />
    <div className="flex justify-between items-center">
      <div className="flex -space-x-1">
        <Skeleton className="w-6 h-6 rounded-full" />
        <Skeleton className="w-6 h-6 rounded-full" />
      </div>
      <Skeleton className="h-3 w-20" />
    </div>
    <div className="flex justify-between"><Skeleton className="h-5 w-12" /><Skeleton className="h-3 w-24" /></div>
  </div>
);

export const RowSkeleton: React.FC = () => (
  <div className="grid grid-cols-[2.5fr_1fr_1fr_1fr_1fr] gap-4 px-6 py-4 border-b border-slate-50 items-center">
    <div className="flex items-center gap-3"><Skeleton className="w-8 h-8 rounded-xl" /><div className="space-y-1 flex-1"><Skeleton className="h-3.5 w-full max-w-[200px]" /><Skeleton className="h-2.5 w-3/4 max-w-[150px]" /></div></div>
    <Skeleton className="h-6 w-6 rounded-full" />
    <Skeleton className="h-3 w-20" />
    <Skeleton className="h-5 w-14 rounded-full" />
    <Skeleton className="h-5 w-20 rounded-full" />
  </div>
);

export const StatSkeleton: React.FC = () => (
  <div className="bg-white rounded-2xl p-5 border border-slate-100 space-y-3">
    <div className="flex justify-between"><Skeleton className="w-10 h-10 rounded-xl" /><Skeleton className="w-16 h-6 rounded-full" /></div>
    <Skeleton className="h-8 w-16" /><Skeleton className="h-3 w-24" />
  </div>
);
