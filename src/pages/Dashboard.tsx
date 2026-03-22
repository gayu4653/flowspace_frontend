import React, { useEffect, useState } from 'react';
import {
  AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
} from 'recharts';
import { TrendingUp, TrendingDown, CheckCircle2, AlertCircle, Loader2, ListTodo, ArrowRight, Bookmark, Zap } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import useAuthStore from '../store/authStore';
import useKanbanStore from '../store/kanbanStore';
import useWorkspaceStore from '../store/workspaceStore';
import { dashboardApi } from '../api';
import type { DashboardStats, VelocityWeek, ActivityDay } from '../api/types';
import { Badge } from '../components/ui/Badge';
import { StatSkeleton } from '../components/ui/Skeleton';
import { cn } from '../utils/cn';

const STAT_ICONS = [<ListTodo size={20}/>, <Loader2 size={20}/>, <CheckCircle2 size={20}/>, <AlertCircle size={20}/>];
const STAT_COLORS = [
  'text-purple-500 bg-purple-100',
  'text-blue-500 bg-blue-100',
  'text-green-500 bg-green-100',
  'text-red-500 bg-red-100',
];

const PIE_COLORS = ['#10b981', '#7B5CFA', '#f59e0b', '#94a3b8'];

const CustomTooltip = ({ active, payload, label }: any) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-white border border-slate-100 rounded-xl shadow-lg px-3 py-2.5">
      <p className="text-xs font-bold text-slate-600 mb-1">{label}</p>
      {payload.map((p: any) => (
        <p key={p.name} className="text-xs font-semibold" style={{ color: p.color }}>{p.name}: {p.value}</p>
      ))}
    </div>
  );
};

const Dashboard: React.FC = () => {
  const { user }           = useAuthStore();
  const { data, openTask } = useKanbanStore();
  const { workspaceId }    = useWorkspaceStore();
  const navigate           = useNavigate();

  const [stats,    setStats]    = useState<DashboardStats | null>(null);
  const [velocity, setVelocity] = useState<VelocityWeek[]>([]);
  const [activity, setActivity] = useState<ActivityDay[]>([]);
  const [loadingStats, setLoadingStats] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const params: Record<string, string> | undefined = workspaceId ? { workspace_id: workspaceId } : undefined;
        const [s, v, a] = await Promise.all([
          dashboardApi.getStats(params),
          dashboardApi.getVelocity(params),
          dashboardApi.getActivity(params),
        ]);
        setStats(s);
        setVelocity(v);
        setActivity(a);
      } catch {
        // fallback: compute from local kanban store
        const allCards = Object.values(data.cards).filter(t => !t.archived);
        setStats({
          total: allCards.length,
          in_progress: allCards.filter(t => t.status === 'in_progress').length,
          completed: allCards.filter(t => t.status === 'done').length,
          overdue: allCards.filter(t => t.priority === 'High' && t.status !== 'done').length,
        });
      } finally {
        setLoadingStats(false);
      }
    };
    load();
  }, [workspaceId]);

  const allTasks    = Object.values(data.cards).filter(t => !t.archived);
  const recentTasks = allTasks.slice(0, 5);
  const bookmarked  = allTasks.filter(t => t.bookmarked);

  const hour     = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';

  const statCards = stats ? [
    { label: 'Total Tasks',  value: stats.total,       trend: '', trendUp: true },
    { label: 'In Progress',  value: stats.in_progress, trend: '', trendUp: true },
    { label: 'Completed',    value: stats.completed,   trend: '', trendUp: true },
    { label: 'Overdue',      value: stats.overdue,     trend: '', trendUp: false },
  ] : [];

  // Compute pie data from stats
  const pieData = stats ? [
    { name: 'Done',        value: stats.completed,   color: '#10b981' },
    { name: 'In Progress', value: stats.in_progress, color: '#7B5CFA' },
    { name: 'Overdue',     value: stats.overdue,     color: '#f59e0b' },
    { name: 'To Do',       value: Math.max(0, stats.total - stats.in_progress - stats.completed - stats.overdue), color: '#94a3b8' },
  ].filter(d => d.value > 0) : [];

  return (
    <div className="p-6 space-y-6 bg-slate-50/50 min-h-full">
      {/* Greeting */}
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            {greeting}, {user?.name?.split(' ')[0] ?? 'there'} 👋
          </h1>
          <p className="text-sm text-slate-400 mt-0.5">
            {new Date().toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
          </p>
        </div>
        <div className="flex items-center gap-2 bg-gradient-to-r from-primary/10 to-violet-100 border border-primary/20 rounded-2xl px-4 py-2.5">
          <Zap size={16} className="text-primary" fill="currentColor" />
          <span className="text-xs font-bold text-primary">FlowSpace</span>
        </div>
      </div>

      {/* Stats grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {loadingStats
          ? [1,2,3,4].map(i => <StatSkeleton key={i} />)
          : statCards.map((stat, i) => (
          <div key={stat.label} className="bg-white rounded-2xl p-5 border border-slate-100 shadow-sm hover:shadow-md transition-all hover:-translate-y-0.5">
            <div className="flex items-start justify-between mb-4">
              <div className={cn('w-11 h-11 rounded-2xl flex items-center justify-center', STAT_COLORS[i])}>
                {STAT_ICONS[i]}
              </div>
              <span className={cn('flex items-center gap-0.5 text-[11px] font-bold px-2 py-1 rounded-full',
                stat.trendUp ? 'bg-green-50 text-green-600' : 'bg-red-50 text-red-500')}>
                {stat.trendUp ? <TrendingUp size={10}/> : <TrendingDown size={10}/>}
              </span>
            </div>
            <p className="text-3xl font-bold text-slate-900 mb-0.5">{stat.value}</p>
            <p className="text-xs text-slate-400 font-medium">{stat.label}</p>
          </div>
        ))}
      </div>

      {/* Charts row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Area chart - velocity */}
        <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-100 shadow-sm p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-sm font-bold text-slate-900">Task Velocity</h2>
              <p className="text-xs text-slate-400">Created vs Completed over 6 weeks</p>
            </div>
          </div>
          <ResponsiveContainer width="100%" height={200}>
            <AreaChart data={velocity.length ? velocity : []} margin={{ top: 5, right: 10, left: -20, bottom: 0 }}>
              <defs>
                <linearGradient id="colorCompleted" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#7B5CFA" stopOpacity={0.15}/>
                  <stop offset="95%" stopColor="#7B5CFA" stopOpacity={0}/>
                </linearGradient>
                <linearGradient id="colorCreated" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#10b981" stopOpacity={0.15}/>
                  <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
              <XAxis dataKey="week" tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
              <Tooltip content={<CustomTooltip />} />
              <Area type="monotone" dataKey="completed" name="Completed" stroke="#7B5CFA" strokeWidth={2} fill="url(#colorCompleted)" dot={{ r: 3, fill: '#7B5CFA' }} />
              <Area type="monotone" dataKey="created" name="Created" stroke="#10b981" strokeWidth={2} fill="url(#colorCreated)" dot={{ r: 3, fill: '#10b981' }} />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        {/* Pie chart */}
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5">
          <div className="mb-4">
            <h2 className="text-sm font-bold text-slate-900">Status Breakdown</h2>
            <p className="text-xs text-slate-400">Current task distribution</p>
          </div>
          <ResponsiveContainer width="100%" height={160}>
            <PieChart>
              <Pie data={pieData} cx="50%" cy="50%" innerRadius={45} outerRadius={72} paddingAngle={3} dataKey="value">
                {pieData.map((entry, index) => <Cell key={index} fill={entry.color} />)}
              </Pie>
              <Tooltip formatter={(value) => [`${value} tasks`]} />
            </PieChart>
          </ResponsiveContainer>
          <div className="space-y-1.5 mt-2">
            {pieData.map(item => (
              <div key={item.name} className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full shrink-0" style={{ background: item.color }} />
                  <span className="text-xs text-slate-600 font-medium">{item.name}</span>
                </div>
                <span className="text-xs font-bold text-slate-700">{item.value}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Bar chart + tasks */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Daily activity bar */}
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5">
          <div className="mb-4">
            <h2 className="text-sm font-bold text-slate-900">Daily Activity</h2>
            <p className="text-xs text-slate-400">Tasks completed this week</p>
          </div>
          <ResponsiveContainer width="100%" height={160}>
            <BarChart data={activity.length ? activity : []} margin={{ top: 5, right: 0, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
              <XAxis dataKey="day" tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
              <Tooltip content={<CustomTooltip />} />
              <Bar dataKey="tasks" name="Tasks" fill="#7B5CFA" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* My Tasks */}
        <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
          <div className="flex items-center justify-between px-5 py-4 border-b border-slate-50">
            <h2 className="text-sm font-bold text-slate-900">My Tasks</h2>
            <button onClick={() => navigate('/tasks/board')} className="flex items-center gap-1 text-xs font-semibold text-primary hover:underline">
              View all <ArrowRight size={12} />
            </button>
          </div>
          <div className="divide-y divide-slate-50">
            {recentTasks.length === 0 ? (
              <div className="px-5 py-8 text-center text-sm text-slate-400">No tasks yet — create one in the Board view!</div>
            ) : recentTasks.map(task => (
              <div key={task.id} onClick={() => openTask(task)} className="flex items-center gap-4 px-5 py-3.5 hover:bg-slate-50 cursor-pointer transition-colors">
                <div className="w-8 h-8 rounded-xl bg-primary/10 flex items-center justify-center shrink-0">
                  <CheckCircle2 size={16} className="text-primary" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-slate-800 truncate">{task.title}</p>
                  <p className="text-xs text-slate-400 truncate">{task.description}</p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <Badge label={task.status} type="status" />
                  <Badge label={task.priority} type="priority" />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Bookmarked tasks */}
      {bookmarked.length > 0 && (
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
          <div className="flex items-center gap-2 px-5 py-4 border-b border-slate-50">
            <Bookmark size={15} className="text-amber-500" fill="currentColor" />
            <h2 className="text-sm font-bold text-slate-900">Bookmarked Tasks</h2>
            <span className="bg-amber-100 text-amber-600 text-[10px] font-bold px-1.5 py-0.5 rounded-full">{bookmarked.length}</span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 p-4">
            {bookmarked.map(task => (
              <div key={task.id} onClick={() => openTask(task)} className="flex items-start gap-3 p-3 rounded-xl border border-amber-100 bg-amber-50/30 hover:bg-amber-50 cursor-pointer transition-colors">
                <Bookmark size={13} className="text-amber-400 shrink-0 mt-0.5" fill="currentColor" />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-slate-800 truncate">{task.title}</p>
                  <div className="flex items-center gap-1.5 mt-1"><Badge label={task.status} type="status" /></div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default Dashboard;
