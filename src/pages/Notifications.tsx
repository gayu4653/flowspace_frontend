import React, { useEffect, useState } from 'react';
import { Bell, CheckCheck, Trash2, MessageSquare, AtSign, ArrowRightLeft, Paperclip, UserPlus, Calendar, AlertTriangle, Flag, RefreshCw } from 'lucide-react';
import { cn } from '../utils/cn';
import useNotificationStore from '../store/notificationStore';
import type { ApiNotification } from '../api/types';
import toast from 'react-hot-toast';

const BASE_URL = import.meta.env.VITE_API_BASE_URL ?? '';

const TYPE_CONFIG: Record<string, { icon: React.ReactNode; color: string; bg: string; label: string }> = {
  comment:  { icon: <MessageSquare  size={12}/>, color:'text-blue-600',   bg:'bg-blue-100',   label:'Comment'  },
  mention:  { icon: <AtSign         size={12}/>, color:'text-purple-600', bg:'bg-purple-100', label:'Mention'  },
  status:   { icon: <ArrowRightLeft size={12}/>, color:'text-amber-600',  bg:'bg-amber-100',  label:'Status'   },
  file:     { icon: <Paperclip      size={12}/>, color:'text-green-600',  bg:'bg-green-100',  label:'File'     },
  invite:   { icon: <UserPlus       size={12}/>, color:'text-pink-600',   bg:'bg-pink-100',   label:'Invite'   },
  meeting:  { icon: <Calendar       size={12}/>, color:'text-indigo-600', bg:'bg-indigo-100', label:'Meeting'  },
  due_date: { icon: <AlertTriangle  size={12}/>, color:'text-orange-600', bg:'bg-orange-100', label:'Due Date' },
  priority: { icon: <Flag           size={12}/>, color:'text-red-600',    bg:'bg-red-100',    label:'Priority' },
};

type FilterType = 'All' | 'Unread' | 'comment' | 'status' | 'meeting' | 'invite';

const FILTER_TABS: { label: string; value: FilterType }[] = [
  { label:'All', value:'All' }, { label:'Unread', value:'Unread' },
  { label:'Comments', value:'comment' }, { label:'Status', value:'status' },
  { label:'Meetings', value:'meeting' }, { label:'Invites', value:'invite' },
];

function groupByDate(notifs: ApiNotification[]): { label: string; items: ApiNotification[] }[] {
  const today = new Date(); today.setHours(0,0,0,0);
  const yesterday = new Date(today); yesterday.setDate(yesterday.getDate()-1);
  const groups: Record<string, ApiNotification[]> = {};
  notifs.forEach(n => {
    const d = new Date(n.time);
    const label = d >= today ? 'Today' : d >= yesterday ? 'Yesterday' : 'Earlier';
    if (!groups[label]) groups[label] = [];
    groups[label].push(n);
  });
  return ['Today','Yesterday','Earlier'].filter(l => groups[l]).map(l => ({ label:l, items:groups[l] }));
}

function timeAgo(ts: string): string {
  if (!ts) return '';
  const diff = Date.now() - new Date(ts).getTime();
  const m = Math.floor(diff/60000);
  if (m < 1) return 'Just now'; if (m < 60) return `${m}m ago`;
  const h = Math.floor(m/60); if (h < 24) return `${h}h ago`;
  return new Date(ts).toLocaleDateString('en-US', { month:'short', day:'numeric' });
}

const LCOLORS = ['bg-violet-500','bg-blue-500','bg-emerald-500','bg-amber-500','bg-pink-500','bg-cyan-500'];
const lc = (n: string) => { let h=0; for(const c of n) h=n.charCodeAt(0)+((h<<5)-h); return LCOLORS[Math.abs(h)%LCOLORS.length]; };

const Notifications: React.FC = () => {
  const { notifications, unreadNotif, loading, fetchAll, markNotifRead, markAllNotifRead, deleteNotif } = useNotificationStore();
  const [filter, setFilter] = useState<FilterType>('All');

  // Full refresh when page opens
  useEffect(() => { fetchAll(); }, []);

  const filtered = notifications.filter(n => filter === 'Unread' ? !n.read : filter === 'All' ? true : n.type === filter);
  const grouped  = groupByDate(filtered);

  return (
    <div className="p-6 max-w-3xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-primary/10 rounded-2xl flex items-center justify-center"><Bell size={20} className="text-primary" /></div>
          <div>
            <h1 className="text-xl font-bold text-slate-900">Notifications</h1>
            <p className="text-sm text-slate-400">{unreadNotif > 0 ? `${unreadNotif} unread` : 'All caught up!'}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={() => fetchAll()} className="w-8 h-8 flex items-center justify-center rounded-xl text-slate-400 hover:bg-slate-100 transition-colors">
            <RefreshCw size={15} className={loading ? 'animate-spin' : ''} />
          </button>
          {unreadNotif > 0 && (
            <button onClick={async () => { try { await markAllNotifRead(); toast.success('All marked as read'); } catch {} }}
              className="flex items-center gap-2 px-4 py-2 border border-slate-200 text-sm font-semibold text-slate-600 rounded-xl hover:bg-slate-50 transition-colors">
              <CheckCheck size={15} /> Mark all read
            </button>
          )}
        </div>
      </div>

      <div className="flex items-center gap-1 bg-white border border-slate-100 rounded-2xl p-1 mb-6 shadow-sm overflow-x-auto">
        {FILTER_TABS.map(f => (
          <button key={f.value} onClick={() => setFilter(f.value)}
            className={cn('flex-1 min-w-fit px-3 py-2 text-xs font-bold rounded-xl transition-colors whitespace-nowrap',
              filter === f.value ? 'bg-primary text-white shadow-sm' : 'text-slate-500 hover:bg-slate-100')}>
            {f.label}
            {f.value === 'Unread' && unreadNotif > 0 && (
              <span className={cn('ml-1.5 text-[10px] font-bold px-1.5 py-0.5 rounded-full', filter==='Unread'?'bg-white/30 text-white':'bg-primary/10 text-primary')}>{unreadNotif}</span>
            )}
          </button>
        ))}
      </div>

      {loading && notifications.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
          {[1,2,3,4,5].map(i => (<div key={i} className="flex gap-4 px-5 py-4 border-b border-slate-50 animate-pulse"><div className="w-10 h-10 rounded-full bg-slate-100 shrink-0" /><div className="flex-1 space-y-2 pt-1"><div className="h-3 bg-slate-100 rounded w-3/4" /><div className="h-2.5 bg-slate-100 rounded w-1/2" /></div></div>))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm flex flex-col items-center justify-center py-20 text-slate-400">
          <div className="w-16 h-16 bg-slate-50 rounded-2xl flex items-center justify-center mb-4"><Bell size={28} className="opacity-30" /></div>
          <p className="font-semibold text-slate-600">{notifications.length===0 ? 'No notifications yet' : 'Nothing here'}</p>
          <p className="text-sm mt-1">{notifications.length===0 ? 'Activity will appear here as it happens' : "You're all caught up!"}</p>
        </div>
      ) : (
        <div className="space-y-5">
          {grouped.map(group => (
            <div key={group.label}>
              <div className="flex items-center gap-3 mb-3">
                <span className="text-[10px] font-bold uppercase tracking-widest text-slate-400">{group.label}</span>
                <div className="flex-1 h-px bg-slate-100" />
              </div>
              <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
                {group.items.map(notif => {
                  const cfg = TYPE_CONFIG[notif.type] ?? TYPE_CONFIG.status;
                  const name = notif.actor || 'System';
                  const src  = notif.avatar ? (notif.avatar.startsWith('/uploads') ? `${BASE_URL}${notif.avatar}` : notif.avatar) : null;
                  return (
                    <div key={String(notif.id)} onClick={() => markNotifRead(String(notif.id))}
                      className={cn('flex items-start gap-4 px-5 py-4 cursor-pointer transition-all group border-b border-slate-50 last:border-b-0', !notif.read?'bg-primary/[0.025] hover:bg-primary/[0.05]':'hover:bg-slate-50/80')}>
                      <div className="relative shrink-0 mt-0.5">
                        {src ? <img src={src} alt="" className="w-10 h-10 rounded-full object-cover ring-2 ring-white" /> : <div className={cn('w-10 h-10 rounded-full font-bold text-sm flex items-center justify-center ring-2 ring-white text-white', lc(name))}>{name[0]?.toUpperCase()??'U'}</div>}
                        <div className={cn('absolute -bottom-1 -right-1 w-5 h-5 rounded-full flex items-center justify-center border-2 border-white', cfg.bg, cfg.color)}>{cfg.icon}</div>
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm text-slate-700 leading-relaxed"><span className="font-bold text-slate-900">{name}</span>{' '}{notif.message}</p>
                        <div className="flex items-center gap-2 mt-1.5 flex-wrap">
                          <span className={cn('text-[10px] font-bold px-1.5 py-0.5 rounded-md', cfg.bg, cfg.color)}>{cfg.label}</span>
                          {notif.project && <span className="text-[11px] font-semibold text-primary bg-primary/8 px-2 py-0.5 rounded-md border border-primary/15 truncate max-w-[180px]">{notif.project}</span>}
                          <span className="text-[11px] text-slate-400">{timeAgo(notif.time)}</span>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0 pt-0.5">
                        {!notif.read && <span className="w-2 h-2 bg-primary rounded-full" />}
                        <button onClick={e => { e.stopPropagation(); deleteNotif(String(notif.id)); }}
                          className="w-7 h-7 flex items-center justify-center rounded-lg text-slate-300 hover:bg-red-50 hover:text-red-400 transition-colors opacity-0 group-hover:opacity-100">
                          <Trash2 size={13} />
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
  );
};

export default Notifications;
