import React, { useState, useEffect, useCallback } from 'react';
import { ChevronLeft, ChevronRight, CalendarDays } from 'lucide-react';
import TasksHeader from '../../components/tasks/TasksHeader';
import { cn } from '../../utils/cn';
import useKanbanStore from '../../store/kanbanStore';
import useWorkspaceStore from '../../store/workspaceStore';
import { boardsApi, cardsApi } from '../../api';
import { mapApiCard } from './BoardView';
import type { Task, KanbanData } from '../../types';

const WEEKDAYS = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
const MONTHS   = ['January','February','March','April','May','June','July','August','September','October','November','December'];
const COLUMN_COLORS = ['#7c3aed','#3b82f6','#10b981','#f59e0b','#ef4444'];

const CalendarView: React.FC = () => {
  const [current, setCurrent] = useState(new Date());
  const { data: storeData, openTask, setData } = useKanbanStore();
  const { workspaceId } = useWorkspaceStore();
  const [tasks,   setTasks]   = useState<Task[]>([]);
  const [loading, setLoading] = useState(false);

  const year  = current.getFullYear();
  const month = current.getMonth();
  const firstDay    = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const cells: (number | null)[] = [...Array(firstDay).fill(null), ...Array.from({ length: daysInMonth }, (_, i) => i + 1)];

  const loadTasks = useCallback(async () => {
    setLoading(true);
    try {
      const params: any = {};
      if (workspaceId) params.workspace_id = workspaceId;
      const [boards, cards] = await Promise.all([boardsApi.getAll(workspaceId ?? undefined), cardsApi.getAll(params)]);
      const mapped = (cards.filter(c => c.status !== 'delete').map(mapApiCard)) as Task[];
      setTasks(mapped);
      // Sync to kanban store so board view stays in sync
      if (boards.length) {
        const newData: KanbanData = { cards: {}, columns: {}, columnOrder: [] };
        boards.forEach((b, i) => {
          newData.columns[b._id] = { id: b._id, title: b.name, color: b.color || COLUMN_COLORS[i % COLUMN_COLORS.length], cardIds: [] };
          newData.columnOrder.push(b._id);
        });
        mapped.forEach(t => {
          newData.cards[t.id] = t;
          const col = newData.columns[t.board_id ?? ''];
          if (col && !col.cardIds.includes(t.id)) col.cardIds.push(t.id);
        });
        setData(newData);
      }
    } catch { /* silent */ }
    finally { setLoading(false); }
  }, [workspaceId]);

  // Always load from DB — never rely on storeData only, so new tasks/due dates appear immediately
  useEffect(() => { loadTasks(); }, [workspaceId]);

  const tasksForDay = (day: number | null): Task[] => {
    if (!day) return [];
    const key = `${year}-${String(month + 1).padStart(2,'0')}-${String(day).padStart(2,'0')}`;
    return tasks.filter(t => {
      const due = t.dueEnd || t.date;
      return due ? due.startsWith(key) : false;
    });
  };

  const today = new Date();
  const isToday = (d: number | null) =>
    d !== null && today.getFullYear() === year && today.getMonth() === month && today.getDate() === d;

  return (
    <div className="flex flex-col h-full overflow-hidden">
      <TasksHeader onReload={loadTasks} />
      <div className="flex-1 overflow-y-auto p-6">
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
          {/* Header */}
          <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 bg-primary/10 rounded-xl flex items-center justify-center">
                <CalendarDays size={18} className="text-primary" />
              </div>
              <h2 className="text-base font-bold text-slate-900">{MONTHS[month]} {year}</h2>
              {loading && <span className="text-xs text-slate-400 animate-pulse">Loading...</span>}
            </div>
            <div className="flex items-center gap-2">
              <button onClick={() => setCurrent(new Date())} className="px-3 py-1.5 text-xs font-bold rounded-xl bg-primary/10 text-primary hover:bg-primary/20 transition-colors">Today</button>
              <button onClick={() => setCurrent(new Date(year, month - 1, 1))} className="w-8 h-8 flex items-center justify-center rounded-xl hover:bg-slate-100 text-slate-500 transition-colors"><ChevronLeft size={16} /></button>
              <button onClick={() => setCurrent(new Date(year, month + 1, 1))} className="w-8 h-8 flex items-center justify-center rounded-xl hover:bg-slate-100 text-slate-500 transition-colors"><ChevronRight size={16} /></button>
            </div>
          </div>
          {/* Weekdays */}
          <div className="grid grid-cols-7 border-b border-slate-100">
            {WEEKDAYS.map(d => (<div key={d} className="py-2.5 text-center text-[11px] font-bold text-slate-400 uppercase tracking-wider">{d}</div>))}
          </div>
          {/* Cells */}
          <div className="grid grid-cols-7">
            {cells.map((day, idx) => {
              const dayTasks = tasksForDay(day);
              return (
                <div key={idx} className={cn('min-h-[110px] p-2 border-b border-r border-slate-50 last:border-r-0', !day && 'bg-slate-50/40', day && 'hover:bg-slate-50/80 transition-colors')}>
                  {day && (
                    <>
                      <span className={cn('w-7 h-7 flex items-center justify-center rounded-full text-xs font-bold mb-1.5', isToday(day) ? 'bg-primary text-white' : 'text-slate-700 hover:bg-slate-200 cursor-default')}>{day}</span>
                      <div className="space-y-1">
                        {dayTasks.slice(0, 3).map(task => {
                          const colColor = task.board_id ? (useKanbanStore.getState().data.columns[task.board_id]?.color ?? '#7c3aed') : '#7c3aed';
                          return (
                            <div key={task.id} onClick={() => openTask(task)}
                              className="text-[10px] font-semibold text-white px-1.5 py-0.5 rounded-lg truncate leading-tight cursor-pointer hover:opacity-80 transition-opacity"
                              style={{ backgroundColor: colColor }}>
                              {task.title}
                            </div>
                          );
                        })}
                        {dayTasks.length > 3 && <div className="text-[10px] text-slate-400 font-semibold px-1">+{dayTasks.length - 3} more</div>}
                      </div>
                    </>
                  )}
                </div>
              );
            })}
          </div>
          {/* Legend — uses board names and their colors */}
          <div className="flex items-center gap-4 px-6 py-3 border-t border-slate-50 flex-wrap">
            {useKanbanStore.getState().data.columnOrder.map(id => {
              const col = useKanbanStore.getState().data.columns[id];
              if (!col) return null;
              return (
                <div key={id} className="flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: col.color }} />
                  <span className="text-[11px] font-medium text-slate-500">{col.title}</span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};

export default CalendarView;
