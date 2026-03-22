import React, { useState, useRef, useEffect } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { Filter, Layers, ArrowUpDown, UserPlus, Share2, BarChart2, Kanban, List, Table2, Clock, X } from 'lucide-react';
import InviteModal from '../ui/InviteModal';
import useKanbanStore from '../../store/kanbanStore';
import type { Priority, SortField, GroupBy } from '../../types';
import { cn } from '../../utils/cn';

const VIEW_TABS = [
  { name: 'Overview',  path: '/tasks/overview',  icon: <BarChart2 size={14} /> },
  { name: 'Board',     path: '/tasks/board',     icon: <Kanban   size={14} /> },
  { name: 'List',      path: '/tasks/list',      icon: <List     size={14} /> },
  { name: 'Table',     path: '/tasks/table',     icon: <Table2   size={14} /> },
  { name: 'Timeline',  path: '/tasks/timeline',  icon: <Clock    size={14} /> },
];

function useOutsideClick(ref: React.RefObject<HTMLElement>, onClose: () => void, active: boolean) {
  useEffect(() => {
    if (!active) return;
    const handle = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) onClose();
    };
    document.addEventListener('mousedown', handle);
    return () => document.removeEventListener('mousedown', handle);
  }, [active, onClose, ref]);
}

interface Props {
  onReload?: () => void;
}

const TasksHeader: React.FC<Props> = ({ onReload }) => {
  const { pathname }  = useLocation();
  const { filters, setFilter, data } = useKanbanStore();
  const [invite,     setInvite]     = useState(false);
  const [filterOpen, setFilterOpen] = useState(false);
  const [sortOpen,   setSortOpen]   = useState(false);
  const [groupOpen,  setGroupOpen]  = useState(false);

  const filterRef = useRef<HTMLDivElement>(null);
  const sortRef   = useRef<HTMLDivElement>(null);
  const groupRef  = useRef<HTMLDivElement>(null);

  useOutsideClick(filterRef, () => setFilterOpen(false), filterOpen);
  useOutsideClick(sortRef,   () => setSortOpen(false),   sortOpen);
  useOutsideClick(groupRef,  () => setGroupOpen(false),  groupOpen);

  const hasFilters  = filters.priority !== 'All';
  const isBoardView = pathname === '/tasks/board' || pathname === '/tasks';

  // Total task count across all columns
  const totalTasks = Object.values(data.cards).filter(t => !t.archived).length;

  return (
    <>
      <div className="bg-white border-b border-slate-100">
        {/* Title row */}
        <div className="flex items-center justify-between px-6 py-4">
          <div>
            <h1 className="text-xl font-bold text-slate-900">Tasks</h1>
            <p className="text-xs text-slate-400 mt-0.5">
              {totalTasks} task{totalTasks !== 1 ? 's' : ''} across {data.columnOrder.length} board{data.columnOrder.length !== 1 ? 's' : ''}
            </p>
          </div>
          <div className="flex items-center gap-2">
            {onReload && (
              <button onClick={onReload}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-500 hover:bg-slate-50 transition-colors">
                ↻ Refresh
              </button>
            )}
            <button onClick={() => setInvite(true)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50 transition-colors">
              <UserPlus size={13} /> Invite
            </button>
            <button className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-primary text-white text-xs font-semibold hover:bg-primary/90 transition-colors shadow-sm shadow-primary/20">
              <Share2 size={13} /> Share
            </button>
          </div>
        </div>

        {/* Tabs + controls */}
        <div className="flex items-center justify-between px-6">
          <nav className="flex gap-0.5">
            {VIEW_TABS.map(tab => {
              const isActive = pathname === tab.path || (pathname === '/tasks' && tab.path === '/tasks/board');
              return (
                <NavLink key={tab.name} to={tab.path}
                  className={`flex items-center gap-1.5 px-3 py-2.5 text-xs font-semibold border-b-2 transition-colors ${
                    isActive ? 'border-primary text-primary' : 'border-transparent text-slate-500 hover:text-slate-700'
                  }`}>
                  {tab.icon} {tab.name}
                </NavLink>
              );
            })}
          </nav>

          {isBoardView && (
            <div className="flex items-center gap-1 pb-1">

              {/* Filter by priority */}
              <div className="relative" ref={filterRef}>
                <button onClick={() => { setFilterOpen(p => !p); setSortOpen(false); setGroupOpen(false); }}
                  className={cn('flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors',
                    filterOpen || hasFilters ? 'bg-primary/10 text-primary' : 'text-slate-500 hover:bg-slate-100')}>
                  <Filter size={12} /> Filter
                  {hasFilters && <span className="w-1.5 h-1.5 bg-primary rounded-full" />}
                </button>
                {filterOpen && (
                  <div className="absolute right-0 top-full mt-1 bg-white border border-slate-100 rounded-2xl shadow-xl z-20 w-56 p-4 space-y-3">
                    <div className="flex items-center justify-between">
                      <p className="text-xs font-bold text-slate-600">Priority</p>
                      <button onClick={() => setFilterOpen(false)} className="text-slate-300 hover:text-slate-500"><X size={12} /></button>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {(['All', 'Low', 'Medium', 'High'] as const).map(p => (
                        <button key={p} onClick={() => setFilter({ priority: p })}
                          className={cn('px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors',
                            filters.priority === p ? 'bg-primary text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200')}>
                          {p}
                        </button>
                      ))}
                    </div>
                    <button onClick={() => { setFilter({ priority: 'All' }); setFilterOpen(false); }}
                      className="w-full text-xs font-semibold text-slate-400 hover:text-red-500 transition-colors text-left">
                      Clear filters
                    </button>
                  </div>
                )}
              </div>

              {/* Group by */}
              <div className="relative" ref={groupRef}>
                <button onClick={() => { setGroupOpen(p => !p); setFilterOpen(false); setSortOpen(false); }}
                  className={cn('flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors',
                    groupOpen ? 'bg-primary/10 text-primary' : 'text-slate-500 hover:bg-slate-100')}>
                  <Layers size={12} /> Group
                  {filters.groupBy !== 'board' && (
                    <span className="ml-1 text-[10px] bg-primary text-white px-1.5 py-0.5 rounded-full capitalize">{filters.groupBy}</span>
                  )}
                </button>
                {groupOpen && (
                  <div className="absolute right-0 top-full mt-1 bg-white border border-slate-100 rounded-2xl shadow-xl z-20 w-44 overflow-hidden">
                    <div className="flex items-center justify-between px-4 py-2 border-b border-slate-100">
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Group by</span>
                      <button onClick={() => setGroupOpen(false)} className="text-slate-300 hover:text-slate-500"><X size={11} /></button>
                    </div>
                    {([
                      { value: 'board',    label: 'Board (default)' },
                      { value: 'priority', label: 'Priority' },
                    ] as { value: GroupBy; label: string }[]).map(g => (
                      <button key={g.value} onClick={() => { setFilter({ groupBy: g.value }); setGroupOpen(false); }}
                        className={cn('w-full flex items-center justify-between px-4 py-2.5 text-xs font-semibold hover:bg-slate-50 transition-colors',
                          filters.groupBy === g.value ? 'text-primary' : 'text-slate-600')}>
                        {g.label}
                        {filters.groupBy === g.value && <span className="w-1.5 h-1.5 bg-primary rounded-full" />}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Sort */}
              <div className="relative" ref={sortRef}>
                <button onClick={() => { setSortOpen(p => !p); setFilterOpen(false); setGroupOpen(false); }}
                  className={cn('flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors',
                    sortOpen ? 'bg-primary/10 text-primary' : 'text-slate-500 hover:bg-slate-100')}>
                  <ArrowUpDown size={12} /> Sort
                  {filters.sortField !== 'date' && (
                    <span className="ml-1 text-[10px] bg-primary text-white px-1.5 py-0.5 rounded-full capitalize">{filters.sortField}</span>
                  )}
                </button>
                {sortOpen && (
                  <div className="absolute right-0 top-full mt-1 bg-white border border-slate-100 rounded-2xl shadow-xl z-20 w-44 overflow-hidden">
                    <div className="flex items-center justify-between px-4 py-2 border-b border-slate-100">
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Sort by</span>
                      <button onClick={() => setSortOpen(false)} className="text-slate-300 hover:text-slate-500"><X size={11} /></button>
                    </div>
                    {([['date', 'Due Date'], ['priority', 'Priority'], ['title', 'Title']] as [SortField, string][]).map(([field, label]) => (
                      <button key={field}
                        onClick={() => {
                          const newDir = filters.sortField === field && filters.sortDir === 'asc' ? 'desc' : 'asc';
                          setFilter({ sortField: field, sortDir: newDir });
                          setSortOpen(false);
                        }}
                        className={cn('w-full flex items-center justify-between px-4 py-2.5 text-xs font-semibold hover:bg-slate-50 transition-colors',
                          filters.sortField === field ? 'text-primary' : 'text-slate-600')}>
                        {label}
                        {filters.sortField === field && (
                          <span className="text-[10px] font-bold">{filters.sortDir === 'asc' ? '↑ Asc' : '↓ Desc'}</span>
                        )}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {invite && <InviteModal onClose={() => setInvite(false)} />}
    </>
  );
};

export default TasksHeader;
