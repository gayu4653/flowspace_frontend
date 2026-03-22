import React, { useState, useEffect, useCallback } from 'react';
import {
  Bell, CheckCheck, Trash2, MessageSquare, AtSign, ArrowRightLeft,
  Paperclip, UserPlus, Calendar, AlertTriangle, Flag, RefreshCw, Search,
} from 'lucide-react';
import { cn } from '../utils/cn';
import { notificationsApi } from '../api';
import useNotificationStore from '../store/notificationStore';
import useWorkspaceStore from '../store/workspaceStore';
import type { ApiNotification } from '../api/types';
import toast from 'react-hot-toast';

const BASE_URL = import.meta.env.VITE_API_BASE_URL ?? '';

/* ── Type config ─────────────────────────────────────────────────────────── */
const TC: Record<string, { icon: React.ReactNode; dot: string; badge: string; label: string }> = {
  comment:  { icon: <MessageSquare  size={13}/>, dot:'bg-blue-500',   badge:'bg-blue-50 text-blue-600 ring-blue-100',   label:'Comment'   },
  mention:  { icon: <AtSign         size={13}/>, dot:'bg-violet-500', badge:'bg-violet-50 text-violet-600 ring-violet-100', label:'Mention' },
  status:   { icon: <ArrowRightLeft size={13}/>, dot:'bg-amber-500',  badge:'bg-amber-50 text-amber-600 ring-amber-100',  label:'Status'   },
  file:     { icon: <Paperclip      size={13}/>, dot:'bg-emerald-500',badge:'bg-emerald-50 text-emerald-600 ring-emerald-100',label:'File'  },
  invite:   { icon: <UserPlus       size={13}/>, dot:'bg-pink-500',   badge:'bg-pink-50 text-pink-600 ring-pink-100',     label:'Invite'   },
  meeting:  { icon: <Calendar       size={13}/>, dot:'bg-indigo-500', badge:'bg-indigo-50 text-indigo-600 ring-indigo-100',label:'Meeting' },
  due_date: { icon: <AlertTriangle  size={13}/>, dot:'bg-orange-500', badge:'bg-orange-50 text-orange-600 ring-orange-100',label:'Due Date'},
  priority: { icon: <Flag           size={13}/>, dot:'bg-rose-500',   badge:'bg-rose-50 text-rose-600 ring-rose-100',     label:'Priority' },
};
const fallback = TC.status;

type Tab = 'all' | 'unread' | 'comment' | 'status' | 'meeting' | 'invite';

const TABS: { id: Tab; label: string; types?: string[] }[] = [
  { id: 'all',     label: 'All' },
  { id: 'unread',  label: 'Unread' },
  { id: 'comment', label: 'Comments',  types: ['comment', 'mention'] },
  { id: 'status',  label: 'Updates',   types: ['status', 'priority', 'due_date'] },
  { id: 'meeting', label: 'Meetings',  types: ['meeting'] },
  { id: 'invite',  label: 'Invites',   types: ['invite', 'file'] },
];

/* ── Helpers ─────────────────────────────────────────────────────────────── */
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
  const today = new Date(); today.setHours(0,0,0,0);
  const yesterday = new Date(today); yesterday.setDate(yesterday.getDate()-1);
  const weekAgo   = new Date(today); weekAgo.setDate(weekAgo.getDate()-7);
  const map: Record<string, ApiNotification[]> = {};
  items.forEach(n => {
    const d = new Date(n.time);
    const label = d >= today ? 'Today' : d >= yesterday ? 'Yesterday' : d >= weekAgo ? 'This week' : 'Earlier';
    if (!map[label]) map[label] = [];
    map[label].push(n);
  });
  return ['Today','Yesterday','This week','Earlier'].filter(l => map[l]).map(l => ({ label:l, items:map[l] }));
}

const LC = ['bg-violet-500','bg-blue-500','bg-emerald-500','bg-amber-500','bg-pink-500','bg-cyan-500','bg-orange-500'];
const lc  = (n: string) => { let h=0; for(const c of n) h=n.charCodeAt(0)+((h<<5)-h); return LC[Math.abs(h)%LC.length]; };
const av  = (s?: string|null) => !s ? null : s.startsWith('/uploads') ? `${BASE_URL}${s}` : s;

/* ── Component ───────────────────────────────────────────────────────────── */
const Notifications: React.FC = () => {
  const { workspaceId } = useWorkspaceStore();
  const { notifications: storeNotifs, unreadNotif, fetchAll, markNotifRead, markAllNotifRead, deleteNotif, loading } = useNotificationStore();
  const [tab,    setTab]    = useState<Tab>('all');
  const [search, setSearch] = useState('');
  const [notifs, setNotifs] = useState<ApiNotification[]>([]);

  // On mount / workspace change — full fetch
  useEffect(() => { fetchAll(); }, [workspaceId]);

  // Sync local state from store, but filter out 'file' type from counts if needed
  useEffect(() => { setNotifs(storeNotifs); }, [storeNotifs]);

  // Per-tab counts (exclude 'file' type from inbox counts here shown in notif)
  const tabCount = (t: Tab): number => {
    const tab_ = TABS.find(x => x.id === t);
    if (!tab_) return 0;
    return notifs.filter(n => {
      if (n.type === 'file') return false; // file attachments shown in inbox
      if (t === 'unread') return !n.read;
      if (t === 'all')    return true;
      return tab_?.types?.includes(n.type) ?? false;
    }).length;
  };

  const filtered = notifs.filter(n => {
    if (n.type === 'file') return false; // exclude file notifications here
    const tab_ = TABS.find(x => x.id === tab);
    let pass = false;
    if (tab === 'all')    pass = true;
    else if (tab === 'unread') pass = !n.read;
    else pass = tab_?.types?.includes(n.type) ?? false;
    if (!pass) return false;
    if (search) {
      const q = search.toLowerCase();
      return n.message.toLowerCase().includes(q) || n.actor.toLowerCase().includes(q) || (n.project ?? '').toLowerCase().includes(q);
    }
    return true;
  });

  const grouped = groupByDate(filtered);

  const handleMarkAll = async () => {
    try { await markAllNotifRead(); toast.success('All marked as read'); } catch { toast.error('Failed'); }
  };

  return (
    <div className="flex flex-col h-full bg-[#F8F9FA]">
      {/* ── Header ── */}
      <div className="bg-white border-b border-slate-200 px-6 py-4 shrink-0">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-slate-900 flex items-center justify-center shadow-sm">
              <Bell size={16} className="text-white" />
            </div>
            <div>
              <h1 className="text-[15px] font-semibold text-slate-900 tracking-tight">Notifications</h1>
              <p className="text-xs text-slate-400">
                {unreadNotif > 0 ? `${unreadNotif} unread notification${unreadNotif > 1 ? 's' : ''}` : 'You\'re all caught up'}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button onClick={() => fetchAll()} className="w-8 h-8 flex items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 transition-colors">
              <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
            </button>
            {unreadNotif > 0 && (
              <button onClick={handleMarkAll}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-900 text-white text-xs font-medium rounded-lg hover:bg-slate-700 transition-colors">
                <CheckCheck size={13} /> Mark all read
              </button>
            )}
          </div>
        </div>

        {/* Search */}
        <div className="relative mb-3">
          <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search notifications..."
            className="w-full pl-8 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-700 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-400" />
        </div>

        {/* Tabs */}
        <div className="flex items-center gap-0.5 overflow-x-auto scrollbar-none">
          {TABS.map(t => {
            const cnt = tabCount(t.id);
            return (
              <button key={t.id} onClick={() => setTab(t.id)}
                className={cn(
                  'flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-all',
                  tab === t.id
                    ? 'bg-slate-900 text-white shadow-sm'
                    : 'text-slate-500 hover:bg-slate-100 hover:text-slate-700',
                )}>
                {t.label}
                {cnt > 0 && (
                  <span className={cn(
                    'text-[10px] font-bold px-1.5 py-0.5 rounded-full min-w-[18px] text-center',
                    tab === t.id ? 'bg-white/20 text-white' : 'bg-slate-200 text-slate-600',
                  )}>
                    {cnt}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* ── List ── */}
      <div className="flex-1 overflow-y-auto">
        {loading && notifs.length === 0 ? (
          <div className="divide-y divide-slate-100">
            {[1,2,3,4,5,6].map(i => (
              <div key={i} className="flex gap-3 px-6 py-4 bg-white animate-pulse">
                <div className="w-9 h-9 rounded-full bg-slate-100 shrink-0" />
                <div className="flex-1 space-y-2 pt-0.5">
                  <div className="h-3 bg-slate-100 rounded w-2/3" />
                  <div className="h-2.5 bg-slate-100 rounded w-1/2" />
                </div>
              </div>
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-24 text-slate-400">
            <div className="w-14 h-14 rounded-2xl bg-slate-100 flex items-center justify-center mb-4">
              <Bell size={22} className="opacity-40" />
            </div>
            <p className="text-sm font-medium text-slate-500">
              {notifs.length === 0 ? 'No notifications yet' : 'Nothing in this category'}
            </p>
            <p className="text-xs text-slate-400 mt-1">
              {notifs.length === 0 ? 'Activity will appear here as it happens' : "Try switching to All"}
            </p>
          </div>
        ) : (
          <div>
            {grouped.map(group => (
              <div key={group.label}>
                {/* Date separator */}
                <div className="flex items-center gap-3 px-6 py-2 sticky top-0 bg-[#F8F9FA] z-10">
                  <span className="text-[10px] font-semibold uppercase tracking-widest text-slate-400">{group.label}</span>
                  <div className="flex-1 h-px bg-slate-200" />
                </div>
                {/* Notification rows */}
                <div className="bg-white border-y border-slate-100 divide-y divide-slate-50">
                  {group.items.map(notif => {
                    const cfg  = TC[notif.type] ?? fallback;
                    const name = notif.actor || 'System';
                    const src  = av(notif.avatar);
                    return (
                      <div key={String(notif.id)}
                        onClick={() => markNotifRead(String(notif.id))}
                        className={cn(
                          'group flex items-start gap-3 px-6 py-3.5 cursor-pointer transition-colors relative',
                          !notif.read ? 'bg-blue-50/40 hover:bg-blue-50/70' : 'hover:bg-slate-50',
                        )}>
                        {/* Unread indicator bar */}
                        {!notif.read && (
                          <div className="absolute left-0 top-3 bottom-3 w-0.5 bg-blue-500 rounded-r" />
                        )}

                        {/* Avatar */}
                        <div className="relative shrink-0 mt-0.5">
                          {src
                            ? <img src={src} alt="" className="w-9 h-9 rounded-full object-cover" />
                            : <div className={cn('w-9 h-9 rounded-full flex items-center justify-center text-white text-xs font-bold', lc(name))}>
                                {name[0]?.toUpperCase()}
                              </div>
                          }
                          <div className={cn('absolute -bottom-0.5 -right-0.5 w-4 h-4 rounded-full flex items-center justify-center border-2 border-white', cfg.dot)}>
                            <span className="text-white" style={{ transform:'scale(0.65)' }}>{cfg.icon}</span>
                          </div>
                        </div>

                        {/* Content */}
                        <div className="flex-1 min-w-0">
                          <div className="flex items-start justify-between gap-2">
                            <p className={cn('text-sm leading-snug', !notif.read ? 'text-slate-900' : 'text-slate-600')}>
                              <span className={cn('font-semibold', !notif.read ? 'text-slate-900' : 'text-slate-700')}>{name}</span>
                              {' '}{notif.message}
                            </p>
                            <span className="text-[11px] text-slate-400 shrink-0 mt-0.5 tabular-nums">{timeAgo(notif.time)}</span>
                          </div>
                          <div className="flex items-center gap-2 mt-1.5">
                            <span className={cn('text-[10px] font-semibold px-1.5 py-0.5 rounded ring-1', cfg.badge)}>
                              {cfg.label}
                            </span>
                            {notif.project && (
                              <span className="text-[11px] text-slate-500 truncate max-w-[160px]">
                                {notif.project}
                              </span>
                            )}
                          </div>
                        </div>

                        {/* Actions on hover */}
                        <div className="flex items-center gap-1 shrink-0 opacity-0 group-hover:opacity-100 transition-opacity">
                          {!notif.read && (
                            <div className="w-2 h-2 rounded-full bg-blue-500 mr-1" />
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
