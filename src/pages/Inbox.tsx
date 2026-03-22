import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Search, Archive, Trash2, Send, CheckCheck, RefreshCw,
  MessageSquare, AtSign, ArrowLeftRight, Paperclip, UserPlus,
  Calendar, AlertTriangle, Flag, ExternalLink,
  Inbox as InboxIcon, Star, MoreHorizontal, ChevronDown,
} from 'lucide-react';
import { inboxApi } from '../api';
import useNotificationStore from '../store/notificationStore';
import useWorkspaceStore from '../store/workspaceStore';
import type { ApiInboxMessage } from '../api/types';
import { Avatar } from '../components/ui/Avatar';
import { cn } from '../utils/cn';
import useKanbanStore from '../store/kanbanStore';
import toast from 'react-hot-toast';

const BASE_URL = import.meta.env.VITE_API_BASE_URL ?? '';

type Tab = 'all' | 'unread' | 'mention' | 'task' | 'meeting';

const TABS: { id: Tab; label: string; types?: string[] }[] = [
  { id: 'all',     label: 'All mail' },
  { id: 'unread',  label: 'Unread' },
  { id: 'task',    label: 'Tasks',    types: ['status','priority','due_date','invite'] },
  { id: 'mention', label: 'Comments', types: ['comment','mention'] },
  { id: 'meeting', label: 'Meetings', types: ['meeting'] },
];

const TC: Record<string, { icon: React.ReactNode; dot: string; badge: string; label: string }> = {
  comment:  { icon:<MessageSquare  size={12}/>, dot:'bg-blue-500',    badge:'bg-blue-50 text-blue-600',    label:'Comment'  },
  mention:  { icon:<AtSign         size={12}/>, dot:'bg-violet-500',  badge:'bg-violet-50 text-violet-600',label:'Mention'  },
  status:   { icon:<ArrowLeftRight size={12}/>, dot:'bg-amber-500',   badge:'bg-amber-50 text-amber-600',  label:'Status'   },
  file:     { icon:<Paperclip      size={12}/>, dot:'bg-emerald-500', badge:'bg-emerald-50 text-emerald-600',label:'File'   },
  invite:   { icon:<UserPlus       size={12}/>, dot:'bg-pink-500',    badge:'bg-pink-50 text-pink-600',    label:'Invite'   },
  meeting:  { icon:<Calendar       size={12}/>, dot:'bg-indigo-500',  badge:'bg-indigo-50 text-indigo-600',label:'Meeting'  },
  due_date: { icon:<AlertTriangle  size={12}/>, dot:'bg-orange-500',  badge:'bg-orange-50 text-orange-600',label:'Due Date' },
  priority: { icon:<Flag           size={12}/>, dot:'bg-rose-500',    badge:'bg-rose-50 text-rose-600',    label:'Priority' },
};
const fallback = TC.status;

function timeAgo(ts: string): string {
  if (!ts) return '';
  const diff = Date.now() - new Date(ts).getTime();
  const m = Math.floor(diff/60000);
  if (m < 1) return 'Just now';
  if (m < 60) return `${m}m`;
  const h = Math.floor(m/60);
  if (h < 24) return `${h}h`;
  const d = Math.floor(h/24);
  if (d === 1) return 'Yesterday';
  return new Date(ts).toLocaleDateString('en-US', { month:'short', day:'numeric' });
}

const av = (s?: string|null) => !s ? null : s.startsWith('/uploads') ? `${BASE_URL}${s}` : s;

const Inbox: React.FC = () => {
  const navigate   = useNavigate();
  const { workspaceId } = useWorkspaceStore();
  const { data: kanbanData, openTask } = useKanbanStore();
  const { inbox, unreadInbox, fetchAll, markInboxRead, markAllInboxRead, archiveInbox, deleteInbox, loading } = useNotificationStore();

  const [tab,      setTab]      = useState<Tab>('all');
  const [search,   setSearch]   = useState('');
  const [selected, setSelected] = useState<ApiInboxMessage | null>(null);
  const [reply,    setReply]    = useState('');
  const [sending,  setSending]  = useState(false);
  const replyRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => { fetchAll(); }, [workspaceId]);

  // Auto-select first message
  useEffect(() => {
    if (inbox.length > 0 && !selected) setSelected(inbox[0]);
  }, [inbox]);

  const handleSelect = (msg: ApiInboxMessage) => {
    setSelected(msg);
    if (msg.unread) markInboxRead(String(msg.id));
  };

  const handleArchive = async (id: string, e?: React.MouseEvent) => {
    e?.stopPropagation();
    try {
      await archiveInbox(id);
      if (String(selected?.id) === id) {
        const remaining = inbox.filter(m => String(m.id) !== id);
        setSelected(remaining[0] ?? null);
      }
    } catch { toast.error('Failed'); }
  };

  const handleDelete = async (id: string, e?: React.MouseEvent) => {
    e?.stopPropagation();
    try {
      await deleteInbox(id);
      if (String(selected?.id) === id) {
        const remaining = inbox.filter(m => String(m.id) !== id);
        setSelected(remaining[0] ?? null);
      }
    } catch { toast.error('Failed'); }
  };

  const handleViewTask = () => {
    if (!selected?.ref_card_id) return;
    const task = Object.values(kanbanData.cards).find(c => c._id === selected.ref_card_id || c.id === selected.ref_card_id);
    if (task) { navigate('/tasks/board'); setTimeout(() => openTask(task), 100); }
    else navigate('/tasks/board');
  };

  const handleReply = async () => {
    if (!reply.trim() || !selected) return;
    setSending(true);
    try {
      await inboxApi.reply({ recipient_id: String(selected.id), project: selected.project, snippet: reply, workspace_id: workspaceId ?? undefined });
      setReply(''); toast.success('Reply sent');
    } catch { toast.error('Failed'); } finally { setSending(false); }
  };

  // Tab count — file type shows here (file attachments go to inbox)
  const tabCount = (t: Tab): number => {
    const tab_ = TABS.find(x => x.id === t);
    return inbox.filter(m => {
      if (t === 'all')    return true;
      if (t === 'unread') return m.unread;
      return tab_?.types?.includes(m.type) ?? false;
    }).length;
  };

  const filtered = inbox.filter(m => {
    const tab_ = TABS.find(x => x.id === tab);
    let pass = tab === 'all' ? true : tab === 'unread' ? m.unread : tab_?.types?.includes(m.type) ?? false;
    if (!pass) return false;
    if (search) {
      const q = search.toLowerCase();
      return (m.sender??'').toLowerCase().includes(q) || (m.snippet??'').toLowerCase().includes(q) || (m.project??'').toLowerCase().includes(q);
    }
    return true;
  });

  return (
    <div className="flex h-full overflow-hidden bg-[#F8F9FA]">
      {/* ── Left sidebar ── */}
      <div className="w-72 flex flex-col bg-white border-r border-slate-200 shrink-0">
        {/* Header */}
        <div className="px-4 pt-4 pb-3 border-b border-slate-100">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-slate-900 flex items-center justify-center">
                <InboxIcon size={14} className="text-white" />
              </div>
              <div>
                <h1 className="text-[13px] font-semibold text-slate-900">Inbox</h1>
                {unreadInbox > 0 && <p className="text-[11px] text-slate-400">{unreadInbox} unread</p>}
              </div>
            </div>
            <div className="flex items-center gap-1">
              {unreadInbox > 0 && (
                <button onClick={async () => { await markAllInboxRead(); toast.success('All read'); }} title="Mark all read"
                  className="w-7 h-7 flex items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 transition-colors">
                  <CheckCheck size={13} />
                </button>
              )}
              <button onClick={() => fetchAll()} title="Refresh"
                className="w-7 h-7 flex items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 transition-colors">
                <RefreshCw size={12} className={loading ? 'animate-spin' : ''} />
              </button>
            </div>
          </div>

          {/* Search */}
          <div className="relative">
            <Search size={12} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search mail..."
              className="w-full pl-7 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-700 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-900/10" />
          </div>
        </div>

        {/* Tabs */}
        <div className="px-2 pt-2 pb-1 border-b border-slate-100">
          {TABS.map(t => {
            const cnt = tabCount(t.id);
            return (
              <button key={t.id} onClick={() => setTab(t.id)}
                className={cn(
                  'w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs font-medium transition-all mb-0.5',
                  tab === t.id ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-50',
                )}>
                <span>{t.label}</span>
                {cnt > 0 && (
                  <span className={cn('text-[10px] font-bold px-1.5 py-0.5 rounded-full min-w-[20px] text-center',
                    tab === t.id ? 'bg-white/25 text-white' : 'bg-slate-200 text-slate-600')}>
                    {cnt > 99 ? '99+' : cnt}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Message list */}
        <div className="flex-1 overflow-y-auto">
          {loading && inbox.length === 0 ? (
            <div className="p-3 space-y-2">
              {[1,2,3,4].map(i => (
                <div key={i} className="animate-pulse flex gap-2.5 p-2.5 rounded-xl">
                  <div className="w-8 h-8 rounded-full bg-slate-100 shrink-0" />
                  <div className="flex-1 space-y-1.5 pt-0.5">
                    <div className="h-2.5 bg-slate-100 rounded w-3/4" />
                    <div className="h-2 bg-slate-100 rounded w-1/2" />
                    <div className="h-2 bg-slate-100 rounded w-full" />
                  </div>
                </div>
              ))}
            </div>
          ) : filtered.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 px-4 text-center">
              <InboxIcon size={24} className="text-slate-300 mb-2" />
              <p className="text-xs font-medium text-slate-500">{inbox.length === 0 ? 'No messages yet' : 'Nothing here'}</p>
            </div>
          ) : filtered.map(msg => {
            const cfg = TC[msg.type] ?? fallback;
            const isActive = String(selected?.id) === String(msg.id);
            return (
              <div key={String(msg.id)} onClick={() => handleSelect(msg)}
                className={cn(
                  'group flex gap-2.5 px-3 py-3 cursor-pointer transition-all border-b border-slate-50 relative',
                  isActive ? 'bg-slate-900 text-white' : msg.unread ? 'bg-blue-50/50 hover:bg-slate-50' : 'hover:bg-slate-50',
                )}>
                {/* Unread dot */}
                {msg.unread && !isActive && (
                  <div className="absolute left-0 top-4 w-1 h-4 rounded-r bg-blue-500" />
                )}

                <div className="relative shrink-0">
                  <Avatar src={av(msg.avatar)} name={msg.sender || 'U'} size="sm" />
                  <div className={cn('absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 rounded-full flex items-center justify-center border border-white', cfg.dot)}>
                    <span className="text-white" style={{ transform:'scale(0.6)' }}>{cfg.icon}</span>
                  </div>
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-1 mb-0.5">
                    <p className={cn('text-xs font-semibold truncate', isActive ? 'text-white' : msg.unread ? 'text-slate-900' : 'text-slate-700')}>
                      {msg.sender || 'Unknown'}
                    </p>
                    <span className={cn('text-[10px] shrink-0 tabular-nums', isActive ? 'text-slate-300' : 'text-slate-400')}>
                      {timeAgo(msg.timestamp)}
                    </span>
                  </div>
                  {msg.project && (
                    <p className={cn('text-[11px] font-medium truncate mb-0.5', isActive ? 'text-slate-300' : 'text-blue-600')}>
                      {msg.project}
                    </p>
                  )}
                  <p className={cn('text-[11px] truncate leading-relaxed', isActive ? 'text-slate-400' : 'text-slate-500')}>
                    {msg.snippet}
                  </p>
                </div>

                {/* Hover actions */}
                <div className={cn('absolute right-2 top-1/2 -translate-y-1/2 items-center gap-0.5 hidden group-hover:flex', isActive && '!hidden')}>
                  <button onClick={e => handleArchive(String(msg.id), e)}
                    className="w-6 h-6 flex items-center justify-center rounded-md bg-white border border-slate-200 text-slate-400 hover:text-amber-500 shadow-sm">
                    <Archive size={10} />
                  </button>
                  <button onClick={e => handleDelete(String(msg.id), e)}
                    className="w-6 h-6 flex items-center justify-center rounded-md bg-white border border-slate-200 text-slate-400 hover:text-red-400 shadow-sm">
                    <Trash2 size={10} />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* ── Main reading pane ── */}
      {selected ? (
        <div className="flex-1 flex flex-col overflow-hidden">
          {/* Message header */}
          <div className="bg-white border-b border-slate-200 px-6 py-4 shrink-0">
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-start gap-3 min-w-0">
                <Avatar src={av(selected.avatar)} name={selected.sender || 'U'} size="md" />
                <div className="min-w-0">
                  <div className="flex items-center gap-2 mb-0.5">
                    <p className="text-sm font-semibold text-slate-900">{selected.sender || 'Unknown'}</p>
                    {(() => { const cfg = TC[selected.type] ?? fallback; return (
                      <span className={cn('text-[10px] font-semibold px-1.5 py-0.5 rounded-md', cfg.badge)}>
                        {cfg.label}
                      </span>
                    ); })()}
                  </div>
                  <p className="text-xs text-slate-400">
                    {selected.project && <span className="text-blue-600 font-medium mr-2">{selected.project}</span>}
                    {new Date(selected.timestamp).toLocaleDateString('en-US', { weekday:'short', month:'short', day:'numeric', hour:'2-digit', minute:'2-digit' })}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                {selected.ref_card_id && (
                  <button onClick={handleViewTask}
                    className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-900 text-white text-xs font-medium rounded-lg hover:bg-slate-700 transition-colors">
                    <ExternalLink size={11} /> View Task
                  </button>
                )}
                {selected.type === 'meeting' && (
                  <button onClick={() => navigate('/meetings')}
                    className="flex items-center gap-1.5 px-3 py-1.5 bg-indigo-600 text-white text-xs font-medium rounded-lg hover:bg-indigo-700 transition-colors">
                    <Calendar size={11} /> Meetings
                  </button>
                )}
                <button onClick={() => handleArchive(String(selected.id))}
                  className="w-8 h-8 flex items-center justify-center rounded-lg text-slate-400 hover:bg-amber-50 hover:text-amber-500 transition-colors">
                  <Archive size={14} />
                </button>
                <button onClick={() => handleDelete(String(selected.id))}
                  className="w-8 h-8 flex items-center justify-center rounded-lg text-slate-400 hover:bg-red-50 hover:text-red-400 transition-colors">
                  <Trash2 size={14} />
                </button>
              </div>
            </div>
          </div>

          {/* Message body */}
          <div className="flex-1 overflow-y-auto p-6 bg-[#F8F9FA]">
            {/* Thread-like card */}
            <div className="bg-white rounded-xl border border-slate-200 shadow-sm max-w-2xl">
              <div className="p-6">
                <p className="text-sm text-slate-700 leading-relaxed">
                  {selected.snippet || '(No message content)'}
                </p>
              </div>
              {/* Metadata footer */}
              <div className="px-6 py-3 border-t border-slate-100 bg-slate-50/50 rounded-b-xl flex items-center gap-4">
                {selected.project && (
                  <div className="flex items-center gap-1.5">
                    <div className="w-1.5 h-1.5 rounded-full bg-blue-500" />
                    <span className="text-xs text-slate-500 font-medium">{selected.project}</span>
                  </div>
                )}
                <span className="text-xs text-slate-400">
                  {new Date(selected.timestamp).toLocaleString('en-US', { month:'short', day:'numeric', year:'numeric', hour:'2-digit', minute:'2-digit' })}
                </span>
                {!selected.unread && (
                  <span className="ml-auto flex items-center gap-1 text-[11px] text-slate-400">
                    <CheckCheck size={11} /> Read
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Reply composer — Gmail-style */}
          <div className="bg-white border-t border-slate-200 px-6 py-4 shrink-0">
            <div className="border border-slate-200 rounded-xl overflow-hidden shadow-sm focus-within:ring-2 focus-within:ring-slate-900/10 focus-within:border-slate-400 transition-all">
              <div className="px-4 py-2 bg-slate-50 border-b border-slate-100">
                <p className="text-xs text-slate-400">
                  Reply to <span className="font-semibold text-slate-600">{selected.sender}</span>
                </p>
              </div>
              <textarea
                ref={replyRef}
                value={reply}
                onChange={e => setReply(e.target.value)}
                onKeyDown={e => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); handleReply(); } }}
                placeholder="Write your reply..."
                rows={3}
                className="w-full px-4 py-3 text-sm text-slate-700 placeholder:text-slate-400 focus:outline-none resize-none bg-white"
              />
              <div className="flex items-center justify-between px-4 py-2 bg-white border-t border-slate-100">
                <span className="text-[11px] text-slate-400">Ctrl+Enter to send</span>
                <button onClick={handleReply} disabled={!reply.trim() || sending}
                  className="flex items-center gap-1.5 px-4 py-1.5 bg-slate-900 text-white text-xs font-medium rounded-lg hover:bg-slate-700 disabled:opacity-40 transition-colors shadow-sm">
                  <Send size={11} /> {sending ? 'Sending…' : 'Send'}
                </button>
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="flex-1 flex items-center justify-center bg-[#F8F9FA]">
          <div className="text-center">
            <div className="w-16 h-16 rounded-2xl bg-white border border-slate-200 shadow-sm flex items-center justify-center mx-auto mb-4">
              <InboxIcon size={24} className="text-slate-300" />
            </div>
            <p className="text-sm font-medium text-slate-500">Select a message to read</p>
            <p className="text-xs text-slate-400 mt-1">Your conversations appear here</p>
          </div>
        </div>
      )}
    </div>
  );
};

export default Inbox;
