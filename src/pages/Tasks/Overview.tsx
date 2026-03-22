import React, { useEffect } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import { CheckCircle2, Clock, AlertTriangle, Layers } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import useKanbanStore from '../../store/kanbanStore';
import useWorkspaceStore from '../../store/workspaceStore';
import TasksHeader from '../../components/tasks/TasksHeader';
import { Badge } from '../../components/ui/Badge';
import { AvatarGroup } from '../../components/ui/Avatar';
import { cn } from '../../utils/cn';
import { boardsApi, cardsApi } from '../../api';
import { mapApiCard } from './BoardView';
import type { KanbanData } from '../../types';

const BASE_URL = import.meta.env.VITE_API_BASE_URL ?? '';
const COLORS = ['#7B5CFA', '#3b82f6', '#f59e0b', '#10b981'];
const PRIO_COLORS = ['#ef4444', '#f59e0b', '#3b82f6'];

const CustomTooltip = ({ active, payload, label }: any) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-white border border-slate-100 rounded-xl shadow-lg px-3 py-2">
      <p className="text-xs font-bold text-slate-600 mb-1">{label}</p>
      {payload.map((p: any) => (<p key={p.name} className="text-xs font-semibold" style={{ color: p.color }}>{p.name}: {p.value}</p>))}
    </div>
  );
};

const Overview: React.FC = () => {
  const { data, openTask, setData } = useKanbanStore();
  const { workspaceId } = useWorkspaceStore();
  const navigate = useNavigate();

  const loadData = async () => {
    try {
      const COL_COLORS = ['#7c3aed', '#3b82f6', '#10b981', '#f59e0b', '#ef4444'];
      const [boards, cards] = await Promise.all([
        boardsApi.getAll(workspaceId ?? undefined),
        cardsApi.getAll(workspaceId ? { workspace_id: workspaceId } : {}),
      ]);
      if (!boards.length) return;
      const newData: KanbanData = { cards: {}, columns: {}, columnOrder: [] };
      boards.forEach((b, i) => {
        newData.columns[b._id] = { id: b._id, title: b.name, color: b.color || COL_COLORS[i % COL_COLORS.length], cardIds: [] };
        newData.columnOrder.push(b._id);
      });
      cards.filter(c => c.status !== 'delete').forEach(c => {
        const t = mapApiCard(c);
        newData.cards[t.id] = t;
        const col = newData.columns[c.board_id];
        if (col && !col.cardIds.includes(t.id)) col.cardIds.push(t.id);
      });
      setData(newData);
    } catch {}
  };

  useEffect(() => { loadData(); }, [workspaceId]);

  const allTasks    = Object.values(data.cards).filter(t => !t.archived);
  const total       = allTasks.length;
  const done        = allTasks.filter(t => t.status === 'done').length;
  const inProgress  = allTasks.filter(t => t.status === 'in_progress').length;
  const overdue     = allTasks.filter(t => t.priority === 'High' && t.status !== 'done').length;
  const completion  = total > 0 ? Math.round((done / total) * 100) : 0;

  // Per-board task counts
  const colData = data.columnOrder.map(colId => {
    const col = data.columns[colId];
    return { name: col?.title ?? '', tasks: col?.cardIds.length ?? 0, color: col?.color ?? '#94a3b8' };
  });

  // Priority breakdown
  const prioCounts = [
    { name: 'High',   value: allTasks.filter(t => t.priority === 'High').length },
    { name: 'Medium', value: allTasks.filter(t => t.priority === 'Medium').length },
    { name: 'Low',    value: allTasks.filter(t => t.priority === 'Low').length },
  ];

  const summaryCards = [
    { label: 'Total Tasks',   value: total,     icon: <Layers size={18}/>,       color: 'bg-violet-100 text-violet-600' },
    { label: 'Completed',     value: done,       icon: <CheckCircle2 size={18}/>, color: 'bg-emerald-100 text-emerald-600' },
    { label: 'In Progress',   value: inProgress, icon: <Clock size={18}/>,        color: 'bg-blue-100 text-blue-600' },
    { label: 'High Priority', value: overdue,    icon: <AlertTriangle size={18}/>,color: 'bg-red-100 text-red-600' },
  ];

  return (
    <div className="flex flex-col h-full overflow-hidden">
      <TasksHeader onReload={loadData} />
      <div className="flex-1 overflow-y-auto p-6 space-y-6">

        {/* Summary stats */}
        <div className="grid grid-cols-4 gap-4">
          {summaryCards.map(({ label, value, icon, color }) => (
            <div key={label} className="bg-white rounded-2xl p-5 border border-slate-100 shadow-sm">
              <div className="flex items-center justify-between mb-3">
                <div className={cn('w-10 h-10 rounded-xl flex items-center justify-center', color)}>{icon}</div>
              </div>
              <p className="text-2xl font-bold text-slate-900">{value}</p>
              <p className="text-xs text-slate-400 mt-0.5">{label}</p>
            </div>
          ))}
        </div>

        {/* Completion ring + charts */}
        <div className="grid grid-cols-3 gap-4">
          {/* Completion */}
          <div className="bg-white rounded-2xl p-5 border border-slate-100 shadow-sm flex flex-col items-center justify-center">
            <div className="relative w-28 h-28 mb-3">
              <svg viewBox="0 0 100 100" className="w-full h-full -rotate-90">
                <circle cx="50" cy="50" r="40" fill="none" stroke="#f1f5f9" strokeWidth="10" />
                <circle cx="50" cy="50" r="40" fill="none" stroke="#7B5CFA" strokeWidth="10"
                  strokeDasharray={`${completion * 2.51} 251`} strokeLinecap="round" />
              </svg>
              <div className="absolute inset-0 flex items-center justify-center">
                <span className="text-xl font-bold text-slate-900">{completion}%</span>
              </div>
            </div>
            <p className="text-sm font-bold text-slate-700">Completion Rate</p>
            <p className="text-xs text-slate-400">{done} of {total} tasks done</p>
          </div>

          {/* Per-board bar chart */}
          <div className="bg-white rounded-2xl p-5 border border-slate-100 shadow-sm">
            <p className="text-sm font-bold text-slate-700 mb-4">Tasks per Board</p>
            {colData.length === 0 ? (
              <div className="h-32 flex items-center justify-center text-xs text-slate-400">No boards yet</div>
            ) : (
              <ResponsiveContainer width="100%" height={130}>
                <BarChart data={colData} barSize={16}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                  <XAxis dataKey="name" tick={{ fontSize: 10, fill: '#94a3b8' }} />
                  <YAxis tick={{ fontSize: 10, fill: '#94a3b8' }} allowDecimals={false} />
                  <Tooltip content={<CustomTooltip />} />
                  <Bar dataKey="tasks" radius={[4, 4, 0, 0]}>
                    {colData.map((entry, i) => <Cell key={i} fill={entry.color} />)}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>

          {/* Priority pie chart */}
          <div className="bg-white rounded-2xl p-5 border border-slate-100 shadow-sm">
            <p className="text-sm font-bold text-slate-700 mb-4">By Priority</p>
            {total === 0 ? (
              <div className="h-32 flex items-center justify-center text-xs text-slate-400">No tasks yet</div>
            ) : (
              <ResponsiveContainer width="100%" height={130}>
                <PieChart>
                  <Pie data={prioCounts} cx="50%" cy="50%" innerRadius={35} outerRadius={55} dataKey="value" paddingAngle={3}>
                    {prioCounts.map((_, i) => <Cell key={i} fill={PRIO_COLORS[i]} />)}
                  </Pie>
                  <Tooltip content={<CustomTooltip />} />
                </PieChart>
              </ResponsiveContainer>
            )}
            <div className="flex gap-3 justify-center mt-1">
              {prioCounts.map((p, i) => (
                <div key={p.name} className="flex items-center gap-1">
                  <span className="w-2 h-2 rounded-full" style={{ backgroundColor: PRIO_COLORS[i] }} />
                  <span className="text-[10px] text-slate-400">{p.name} ({p.value})</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Recent tasks */}
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
          <div className="flex items-center justify-between px-6 py-4 border-b border-slate-50">
            <p className="text-sm font-bold text-slate-700">All Tasks</p>
            <button onClick={() => navigate('/tasks/board')} className="text-xs font-semibold text-primary hover:underline">
              Open Board →
            </button>
          </div>
          <div className="divide-y divide-slate-50">
            {allTasks.length === 0 && (
              <p className="py-10 text-center text-sm text-slate-400">No tasks yet. Create one from the Board view.</p>
            )}
            {allTasks.slice(0, 10).map(task => {
              const col = task.board_id ? data.columns[task.board_id] : null;
              const assigneeUrls = (task.assignerObjects ?? []).map(a => a.profile_photo ? (a.profile_photo.startsWith('/uploads') ? `${BASE_URL}${a.profile_photo}` : a.profile_photo) : '').filter(Boolean);
              return (
                <div key={task.id} onClick={() => openTask(task)}
                  className="flex items-center gap-4 px-6 py-3.5 hover:bg-slate-50 cursor-pointer transition-colors group">
                  <div className="w-8 h-8 rounded-xl flex items-center justify-center shrink-0"
                    style={{ backgroundColor: `${col?.color ?? '#7c3aed'}15` }}>
                    <span className="text-xs font-bold" style={{ color: col?.color ?? '#7c3aed' }}>
                      {task.title[0]?.toUpperCase()}
                    </span>
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-slate-800 truncate group-hover:text-primary transition-colors">{task.title}</p>
                    {task.description && <p className="text-xs text-slate-400 truncate">{task.description}</p>}
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    {assigneeUrls.length > 0 && (
                      <AvatarGroup images={assigneeUrls} names={task.assignerObjects?.map(a => a.name) ?? []} limit={3} size="xs" />
                    )}
                    {task.dueEnd && (
                      <span className={cn('text-xs font-medium', new Date(task.dueEnd) < new Date() && task.status !== 'done' ? 'text-red-500' : 'text-slate-400')}>
                        {new Date(task.dueEnd).toLocaleDateString('en-GB', { day: '2-digit', month: 'short' })}
                      </span>
                    )}
                    <Badge label={task.priority} type="priority" />
                    {col && (
                      <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full"
                        style={{ backgroundColor: `${col.color}20`, color: col.color }}>
                        {col.title}
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

      </div>
    </div>
  );
};

export default Overview;
