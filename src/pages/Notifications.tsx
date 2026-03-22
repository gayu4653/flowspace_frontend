import React, { useState, useEffect } from 'react';
import {
  Bell, CheckCheck, Trash2, MessageSquare, AtSign, ArrowRightLeft,
  Paperclip, UserPlus, Calendar, AlertTriangle, Flag, RefreshCw, Search,
} from 'lucide-react';
import { cn } from '../utils/cn';
import useNotificationStore from '../store/notificationStore';
import useWorkspaceStore from '../store/workspaceStore';
import type { ApiNotification } from '../api/types';
import toast from 'react-hot-toast';

const BASE_URL = import.meta.env.VITE_API_BASE_URL ?? '';

// ── Type config ───────────────────────────────────────────────────────────────
const TC: Record<string, { icon: React.ReactNode; dot: string; badge: string; label: string; ring: string }> = {
  comment:  { icon:<MessageSquare  size={11}/>, dot:'bg-blue-500',    badge:'bg-blue-50 text-blue-700',     ring:'ring-blue-100',   label:'Comment'  },
  mention:  { icon:<AtSign         size={11}/>, dot:'bg-violet-500',  badge:'bg-violet-50 text-violet-700', ring:'ring-violet-100', label:'Mention'  },
  status:   { icon:<ArrowRightLeft size={11}/>, dot:'bg-amber-400',   badge:'bg-amber-50 text-amber-700',   ring:'ring-amber-100',  label:'Status'   },
  file:     { icon:<Paperclip      size={11}/>, dot:'bg-emerald-500', badge:'bg-emerald-50 text-emerald-700',ring:'ring-emerald-100',label:'File'    },
  invite:   { icon:<UserPlus       size={11}/>, dot:'bg-pink-500',    badge:'bg-pink-50 text-pink-700',     ring:'ring-pink-100',   label:'Invite'   },
  meeting:  { icon:<Calendar       size={11}/>, dot:'bg-indigo-500',  badge:'bg-indigo-50 text-indigo-700', ring:'ring-indigo-100', label:'Meeting'  },
  due_date: { icon:<AlertTriangle  size={11}/>, dot:'bg-orange-400',  badge:'bg-orange-50 text-orange-700', ring:'ring-orange-100', label:'Due Date' },
  priority: { icon:<Flag           size={11}/>, dot:'bg-rose-500',    badge:'bg-rose-50 text-rose-700',     ring:'ring-rose-100',   label:'Priority' },
};
const fallback = TC.status;

// ── Tabs ──────────────────────────────────────────────────────────────────────
type Tab = 'all' | 'unread' | 'updates' | 'comments' | 'meetings' | 'invites';

const TABS: { id: Tab; label: string; types?: string[]; icon?: React.ReactNode }[] = [
  { id: 'all',      label: 'All' },
  { id: 'unread',   label: 'Unread' },
  { id: 'updates',  label: 'Updates',  types: ['status','priority','due_date'] },
  { id: 'comments', label: 'Comments', types: ['comment','mention'] },
  { id: 'meetings', label: 'Meetings', types: ['meeting'] },
  { id: 'invites',  label: 'Invites',  types: ['invite'] },
];

// ── Helpers ───────────────────────────────────────────────────────────────────
function timeAgo(ts: string): string {
  if (!ts) return '';
  const diff = Date.now() - new Date(ts).getTime();
  const m = Math.floor(diff / 60000);
  if (m < 1)  return 'Just now';
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  const d = Math.floor(h / 24);
  if (d === 1) return 'Yesterday';
  if (d < 7)  return `${d}d ago`;
  return new Date(ts).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

function groupByDate(items: ApiNotification[]) {
  const today     = new Date(); today.setHours(0,0,0,0);
  const yesterday = new Date(today); yesterday.setDate(yesterday.getDate() - 1);
  const weekAgo   = new Date(today); weekAgo.setDate(weekAgo.getDate() - 7);
  const map: Record<string, ApiNotification[]> = {};
  items.forEach(n => {
    const d = new Date(n.time);
    const label = d >= today ? 'Today' : d >= yesterday ? 'Yesterday' : d >= weekAgo ? 'This week' : 'Earlier';
    if (!map[label]) map[label] = [];
    map[label].push(n);
  });
  return ['Today', 'Yesterday', 'This week', 'Earlier']
    .filter(l => map[l])
    .map(l => ({ label: l, items: map[l] }));
}

const LC = ['bg-violet-500','bg-blue-500','bg-emerald-500','bg-amber-500','bg-pink-500','bg-cyan-500','bg-orange-500'];
const lc  = (n: string) => { let h=0; for (const c of n) h = n.charCodeAt(0) + ((h << 5) - h); return LC[Math.abs(h) % LC.length]; };
const av  = (s?: string | null) => !s ? null : s.startsWith('/uploads') ? `${BASE_URL}${s}` : s;

// ── Component ─────────────────────────────────────────────────────────────────
const Notifications: React.FC = () => {
  const { workspaceId } = useWorkspaceStore();
  const {
    notifications: storeNotifs, unreadNotif,
    fetchAll, markNotifRead, markAllNotifRead, deleteNotif, loading,
  } = useNotificationStore();

  const [tab,    setTab]    = useState<Tab>('all');
  const [search, setSearch] = useState('');
  const [notifs, setNotifs] = useState<ApiNotification[]>([]);

  useEffect(() => { fetchAll(); }, [workspaceId]);
  useEffect(() => { setNotifs(storeNotifs); }, [storeNotifs]);

  // Per-tab counts — exclude file type (lives in inbox)
  const tabCount = (t: Tab): number => {
    const def = TABS.find(x => x.id === t);
    return notifs.filter(n => {
      if (n.type === 'file') return false;
      if (t === 'all')    return true;
      if (t === 'unread') return !n.read;
      return def?.types?.includes(n.type) ?? false;
    }).length;
  };

  // Filtered notifications for current tab
  const filtered = notifs.filter(n => {
    if (n.type === 'file') return false;
    const def = TABS.find(x => x.id === tab);
    let pass = false;
    if (tab === 'all')    pass = true;
    else if (tab === 'unread') pass = !n.read;
    else pass = def?.types?.includes(n.type) ?? false;
    if (!pass) return false;
    if (search) {
      const q = search.toLowerCase();
      return n.message.toLowerCase().includes(q) ||
             n.actor.toLowerCase().includes(q) ||
             (n.project ?? '').toLowerCase().includes(q);
    }
    return true;
  });

  const grouped = groupByDate(filtered);

  return (
    <div className="flex flex-col h-full bg-surface">

      {/* ── Header ─────────────────────────────────────────────────────── */}
      <div className="bg-white border-b border-slate-200 px-6 pt-5 pb-0 shrink-0">
        {/* Title row */}
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-primary flex items-center justify-center shadow-md shadow-primary/25">
              <Bell size={16} className="text-white" />
            </div>
            <div>
              <h1 className="text-[15px] font-bold text-slate-900">Notifications</h1>
              <p className="text-[11px] text-slate-400 leading-none mt-0.5">
                {unreadNotif > 0
                  ? <span className="text-primary font-semibold">{unreadNotif} unread</span>
                  : 'You\'re all caught up'}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button onClick={() => fetchAll()}
              className="w-8 h-8 flex items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 transition-colors">
              <RefreshCw size={14} className={loading ? 'animate-spin text-primary' : ''} />
            </button>
            {unreadNotif > 0 && (
              <button onClick={async () => { try { await markAllNotifRead(); toast.success('All marked as read'); } catch { toast.error('Failed'); } }}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-primary text-white text-xs font-semibold rounded-lg hover:bg-primary/90 transition-colors shadow-sm shadow-primary/20">
                <CheckCheck size={13} /> Mark all read
              </button>
            )}
          </div>
        </div>

        {/* Search */}
        <div className="relative mb-4">
          <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search notifications..."
            className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-700 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary/40 transition-all"
          />
        </div>

        {/* Tabs — Gmail-style underline tabs using primary color */}
        <div className="flex items-center gap-0 overflow-x-auto scrollbar-none -mx-1">
          {TABS.map(t => {
            const cnt    = tabCount(t.id);
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                onClick={() => setTab(t.id)}
                className={cn(
                  'relative flex items-center gap-1.5 px-4 py-3 text-xs font-semibold whitespace-nowrap transition-all border-b-2',
                  active
                    ? 'text-primary border-primary'
                    : 'text-slate-500 border-transparent hover:text-slate-700 hover:bg-slate-50',
                )}>
                {t.label}
                {cnt > 0 && (
                  <span className={cn(
                    'text-[10px] font-bold px-1.5 py-0.5 rounded-full min-w-[18px] text-center transition-colors',
                    active ? 'bg-primary text-white' : 'bg-slate-100 text-slate-500',
                  )}>
                    {cnt > 99 ? '99+' : cnt}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* ── Notification list ───────────────────────────────────────────── */}
      <div className="flex-1 overflow-y-auto">
        {loading && notifs.length === 0 ? (
          /* Skeleton */
          <div className="bg-white divide-y divide-slate-50">
            {[1,2,3,4,5,6].map(i => (
              <div key={i} className="flex gap-4 px-6 py-4 animate-pulse">
                <div className="w-9 h-9 rounded-full bg-slate-100 shrink-0" />
                <div className="flex-1 space-y-2 pt-0.5">
                  <div className="h-3 bg-slate-100 rounded w-2/3" />
                  <div className="h-2.5 bg-slate-100 rounded w-1/2" />
                </div>
              </div>
            ))}
          </div>
        ) : filtered.length === 0 ? (
          /* Empty state */
          <div className="flex flex-col items-center justify-center py-24 text-slate-400">
            <div className="w-16 h-16 rounded-2xl bg-white border border-slate-100 shadow-sm flex items-center justify-center mb-4">
              <Bell size={24} className="text-slate-200" />
            </div>
            <p className="text-sm font-semibold text-slate-500">
              {notifs.length === 0 ? 'No notifications yet' : 'Nothing in this category'}
            </p>
            <p className="text-xs text-slate-400 mt-1">
              {notifs.length === 0 ? 'Activity will appear here' : 'Switch tabs to see more'}
            </p>
          </div>
        ) : (
          /* Grouped list */
          <div>
            {grouped.map(group => (
              <div key={group.label}>
                {/* Section header */}
                <div className="flex items-center gap-3 px-6 py-2 bg-slate-50 sticky top-0 z-10 border-b border-slate-100">
                  <span className="text-[10px] font-bold uppercase tracking-widest text-slate-400">
                    {group.label}
                  </span>
                  <div className="flex-1 h-px bg-slate-200" />
                  <span className="text-[10px] text-slate-400">{group.items.length}</span>
                </div>

                {/* Rows */}
                <div className="bg-white divide-y divide-slate-50">
                  {group.items.map(notif => {
                    const cfg  = TC[notif.type] ?? fallback;
                    const name = notif.actor || 'System';
                    const src  = av(notif.avatar);

                    return (
                      <div
                        key={String(notif.id)}
                        onClick={() => markNotifRead(String(notif.id))}
                        className={cn(
                          'group relative flex items-start gap-4 px-6 py-4 cursor-pointer transition-colors',
                          !notif.read ? 'bg-primary/[0.03] hover:bg-primary/[0.06]' : 'hover:bg-slate-50',
                        )}>

                        {/* Unread bar */}
                        {!notif.read && (
                          <div className="absolute left-0 top-4 bottom-4 w-0.5 rounded-r bg-primary" />
                        )}

                        {/* Avatar */}
                        <div className="relative shrink-0">
                          {src
                            ? <img src={src} alt="" className="w-9 h-9 rounded-full object-cover" />
                            : (
                              <div className={cn('w-9 h-9 rounded-full flex items-center justify-center text-white text-xs font-bold', lc(name))}>
                                {name[0]?.toUpperCase()}
                              </div>
                            )
                          }
                          {/* Type badge dot */}
                          <div className={cn('absolute -bottom-0.5 -right-0.5 w-4 h-4 rounded-full flex items-center justify-center border-2 border-white', cfg.dot)}>
                            <span className="text-white" style={{ transform: 'scale(0.65)' }}>{cfg.icon}</span>
                          </div>
                        </div>

                        {/* Content */}
                        <div className="flex-1 min-w-0">
                          <div className="flex items-start justify-between gap-3">
                            <p className={cn('text-sm leading-snug flex-1 min-w-0', !notif.read ? 'text-slate-900' : 'text-slate-600')}>
                              <span className={cn('font-semibold', !notif.read ? 'text-slate-900' : 'text-slate-700')}>
                                {name}
                              </span>
                              {' '}{notif.message}
                            </p>
                            <span className="text-[11px] text-slate-400 shrink-0 tabular-nums mt-0.5">
                              {timeAgo(notif.time)}
                            </span>
                          </div>

                          {/* Meta tags */}
                          <div className="flex items-center gap-2 mt-2 flex-wrap">
                            <span className={cn(
                              'inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full ring-1',
                              cfg.badge, cfg.ring,
                            )}>
                              {cfg.icon}{cfg.label}
                            </span>
                            {notif.project && (
                              <span className="text-[11px] font-medium text-slate-500 bg-slate-100 px-2 py-0.5 rounded-full truncate max-w-[180px]">
                                {notif.project}
                              </span>
                            )}
                          </div>
                        </div>

                        {/* Hover actions */}
                        <div className="flex items-center gap-1.5 opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
                          {!notif.read && (
                            <div className="w-2 h-2 rounded-full bg-primary" />
                          )}
                          <button
                            onClick={e => { e.stopPropagation(); deleteNotif(String(notif.id)); }}
                            className="w-7 h-7 flex items-center justify-center rounded-lg text-slate-300 hover:bg-red-50 hover:text-red-400 transition-colors">
                            <Trash2 size={12} />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default Notifications;
