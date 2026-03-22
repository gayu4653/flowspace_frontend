import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Search, Archive, Trash2, Send, CheckCheck, RefreshCw, Edit3,
  MessageSquare, AtSign, ArrowLeftRight, Paperclip, UserPlus,
  Calendar, AlertTriangle, Flag, ExternalLink,
  Inbox as InboxIcon, Star, X, Plus, RotateCcw, ChevronDown, ChevronUp,
} from 'lucide-react';
import { inboxApi } from '../api';
import useNotificationStore from '../store/notificationStore';
import useWorkspaceStore from '../store/workspaceStore';
import useAuthStore from '../store/authStore';
import type { ApiInboxMessage } from '../api/types';
import { Avatar } from '../components/ui/Avatar';
import { cn } from '../utils/cn';
import useKanbanStore from '../store/kanbanStore';
import toast from 'react-hot-toast';

const BASE_URL = import.meta.env.VITE_API_BASE_URL ?? '';

// ── Type badge config ─────────────────────────────────────────────────────────
const TC: Record<string, { icon: React.ReactNode; dot: string; badge: string; label: string }> = {
  direct:   { icon:<MessageSquare  size={11}/>, dot:'bg-primary',      badge:'bg-primary/10 text-primary border-primary/20',       label:'Message' },
  comment:  { icon:<MessageSquare  size={11}/>, dot:'bg-blue-500',     badge:'bg-blue-50 text-blue-700 border-blue-100',            label:'Comment' },
  mention:  { icon:<AtSign         size={11}/>, dot:'bg-violet-500',   badge:'bg-violet-50 text-violet-700 border-violet-100',      label:'Mention' },
  status:   { icon:<ArrowLeftRight size={11}/>, dot:'bg-amber-400',    badge:'bg-amber-50 text-amber-700 border-amber-100',         label:'Status'  },
  file:     { icon:<Paperclip      size={11}/>, dot:'bg-emerald-500',  badge:'bg-emerald-50 text-emerald-700 border-emerald-100',   label:'File'    },
  invite:   { icon:<UserPlus       size={11}/>, dot:'bg-pink-500',     badge:'bg-pink-50 text-pink-700 border-pink-100',            label:'Invite'  },
  meeting:  { icon:<Calendar       size={11}/>, dot:'bg-indigo-500',   badge:'bg-indigo-50 text-indigo-700 border-indigo-100',      label:'Meeting' },
  due_date: { icon:<AlertTriangle  size={11}/>, dot:'bg-orange-400',   badge:'bg-orange-50 text-orange-700 border-orange-100',      label:'Due Date'},
  priority: { icon:<Flag           size={11}/>, dot:'bg-rose-500',     badge:'bg-rose-50 text-rose-700 border-rose-100',            label:'Priority'},
};
const getTC = (t: string) => TC[t] ?? TC.direct;

// ── Folder definitions ────────────────────────────────────────────────────────
type Folder = 'inbox' | 'unread' | 'starred' | 'sent' | 'archived' | 'trash';

const FOLDERS: { id: Folder; label: string; icon: React.ReactNode }[] = [
  { id: 'inbox',    label: 'Inbox',    icon: <InboxIcon size={15}/> },
  { id: 'unread',   label: 'Unread',   icon: <MessageSquare size={15}/> },
  { id: 'starred',  label: 'Starred',  icon: <Star size={15}/> },
  { id: 'sent',     label: 'Sent',     icon: <Send size={15}/> },
  { id: 'archived', label: 'Archived', icon: <Archive size={15}/> },
  { id: 'trash',    label: 'Trash',    icon: <Trash2 size={15}/> },
];

// ── Helpers ───────────────────────────────────────────────────────────────────
function formatTime(ts: string): string {
  if (!ts) return '';
  const d   = new Date(ts);
  const now = new Date();
  if (d.toDateString() === now.toDateString())
    return d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
  const days = Math.floor((now.getTime() - d.getTime()) / 86400000);
  if (days < 7) return d.toLocaleDateString('en-US', { weekday: 'short' });
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

function formatFullTime(ts: string): string {
  return new Date(ts).toLocaleDateString('en-US', {
    weekday: 'long', month: 'long', day: 'numeric',
    hour: '2-digit', minute: '2-digit',
  });
}

const av = (s?: string | null) => !s ? null : s.startsWith('/uploads') ? `${BASE_URL}${s}` : s;

// ── Compose Modal ─────────────────────────────────────────────────────────────
interface ComposeModalProps { onClose: () => void; defaultTo?: string; defaultSubject?: string; }

const ComposeModal: React.FC<ComposeModalProps> = ({ onClose, defaultTo = '', defaultSubject = '' }) => {
  const { workspaceId } = useWorkspaceStore();
  const [to,      setTo]      = useState(defaultTo);
  const [subject, setSubject] = useState(defaultSubject);
  const [body,    setBody]    = useState('');
  const [sending, setSending] = useState(false);
  const [minimized, setMinimized] = useState(false);

  const send = async () => {
    if (!to.trim())   { toast.error('Enter recipient email'); return; }
    if (!body.trim()) { toast.error('Message body is required'); return; }
    setSending(true);
    try {
      await inboxApi.compose({ to_email: to.trim(), subject, body, workspace_id: workspaceId ?? undefined });
      toast.success('Message sent');
      onClose();
    } catch (err: any) {
      toast.error(err?.response?.data?.message ?? err?.message ?? 'Failed to send');
    } finally { setSending(false); }
  };

  return (
    <div className={cn(
      'fixed bottom-0 right-6 z-50 w-[520px] bg-white rounded-t-xl shadow-2xl border border-slate-200 flex flex-col overflow-hidden transition-all',
      minimized ? 'h-12' : 'h-[480px]',
    )}>
      {/* Compose header */}
      <div
        className="flex items-center justify-between px-4 py-3 bg-slate-800 cursor-pointer shrink-0"
        onClick={() => setMinimized(m => !m)}>
        <span className="text-sm font-semibold text-white">New Message</span>
        <div className="flex items-center gap-1">
          <button onClick={e => { e.stopPropagation(); setMinimized(m => !m); }}
            className="w-6 h-6 flex items-center justify-center rounded text-slate-300 hover:text-white hover:bg-slate-700 transition-colors">
            {minimized ? <ChevronUp size={14}/> : <ChevronDown size={14}/>}
          </button>
          <button onClick={e => { e.stopPropagation(); onClose(); }}
            className="w-6 h-6 flex items-center justify-center rounded text-slate-300 hover:text-white hover:bg-slate-700 transition-colors">
            <X size={14}/>
          </button>
        </div>
      </div>

      {!minimized && (
        <>
          {/* To */}
          <div className="flex items-center gap-3 px-4 py-2.5 border-b border-slate-100">
            <span className="text-xs text-slate-400 w-14 shrink-0">To</span>
            <input
              value={to} onChange={e => setTo(e.target.value)}
              placeholder="recipient@email.com"
              className="flex-1 text-sm text-slate-700 placeholder:text-slate-300 focus:outline-none"
            />
          </div>
          {/* Subject */}
          <div className="flex items-center gap-3 px-4 py-2.5 border-b border-slate-100">
            <span className="text-xs text-slate-400 w-14 shrink-0">Subject</span>
            <input
              value={subject} onChange={e => setSubject(e.target.value)}
              placeholder="Subject"
              className="flex-1 text-sm text-slate-700 placeholder:text-slate-300 focus:outline-none"
            />
          </div>
          {/* Body */}
          <textarea
            value={body} onChange={e => setBody(e.target.value)}
            onKeyDown={e => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) send(); }}
            placeholder="Write your message..."
            className="flex-1 px-4 py-3 text-sm text-slate-700 placeholder:text-slate-300 focus:outline-none resize-none"
          />
          {/* Footer */}
          <div className="flex items-center justify-between px-4 py-3 border-t border-slate-100 bg-slate-50/50 shrink-0">
            <span className="text-[11px] text-slate-400">Ctrl+Enter to send</span>
            <div className="flex items-center gap-2">
              <button onClick={onClose} className="text-xs text-slate-500 hover:text-slate-700 transition-colors px-3 py-1.5">
                Discard
              </button>
              <button onClick={send} disabled={sending}
                className="flex items-center gap-2 px-5 py-2 bg-primary text-white text-sm font-semibold rounded-lg hover:bg-primary/90 disabled:opacity-50 transition-colors shadow-sm shadow-primary/20">
                <Send size={13}/> {sending ? 'Sending…' : 'Send'}
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
};

// ── Thread / Reply view ───────────────────────────────────────────────────────
interface ThreadViewProps {
  message:    ApiInboxMessage;
  onArchive:  () => void;
  onDelete:   () => void;
  onStar:     () => void;
  onViewTask: () => void;
  onClose:    () => void;
}

const ThreadView: React.FC<ThreadViewProps> = ({ message, onArchive, onDelete, onStar, onViewTask }) => {
  const { workspaceId }    = useWorkspaceStore();
  const { user }           = useAuthStore();
  const [thread, setThread]         = useState<ApiInboxMessage[]>([]);
  const [replyOpen, setReplyOpen]   = useState(false);
  const [replyText, setReplyText]   = useState('');
  const [sending,   setSending]     = useState(false);
  const [expanded,  setExpanded]    = useState<Set<string>>(new Set([message.id]));
  const bottomRef = useRef<HTMLDivElement>(null);

  const loadThread = useCallback(async () => {
    try {
      const msgs = await inboxApi.getThread(message.thread_id || message.id);
      setThread(msgs.length ? msgs : [message]);
      // expand last message by default
      if (msgs.length) setExpanded(new Set([msgs[msgs.length - 1].id]));
    } catch {
      setThread([message]);
    }
  }, [message.thread_id, message.id]);

  useEffect(() => { loadThread(); }, [loadThread]);

  const handleReply = async () => {
    if (!replyText.trim()) return;
    setSending(true);
    try {
      await inboxApi.reply({ message_id: message.id, body: replyText, workspace_id: workspaceId ?? undefined });
      setReplyText('');
      setReplyOpen(false);
      toast.success('Reply sent');
      loadThread();
    } catch (err: any) {
      toast.error(err?.response?.data?.message ?? 'Failed to send reply');
    } finally { setSending(false); }
  };

  useEffect(() => {
    if (replyOpen) setTimeout(() => bottomRef.current?.scrollIntoView({ behavior: 'smooth' }), 100);
  }, [replyOpen]);

  const toggleExpand = (id: string) => {
    setExpanded(prev => {
      const n = new Set(prev);
      n.has(id) ? n.delete(id) : n.add(id);
      return n;
    });
  };

  const cfg = getTC(message.type);

  return (
    <div className="flex flex-col h-full overflow-hidden bg-white">
      {/* Header */}
      <div className="border-b border-slate-200 px-6 py-4 shrink-0">
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 mb-1">
              <span className={cn('inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full border', cfg.badge)}>
                {cfg.icon} {cfg.label}
              </span>
              {thread.length > 1 && (
                <span className="text-[11px] text-slate-400 bg-slate-100 px-1.5 py-0.5 rounded-full">
                  {thread.length} messages
                </span>
              )}
            </div>
            <h2 className="text-lg font-bold text-slate-900 truncate">
              {message.subject || message.project || '(no subject)'}
            </h2>
          </div>

          {/* Action buttons */}
          <div className="flex items-center gap-1 shrink-0">
            {message.ref_card_id && (
              <button onClick={onViewTask}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-primary text-white text-xs font-semibold rounded-lg hover:bg-primary/90 transition-colors shadow-sm shadow-primary/20">
                <ExternalLink size={11}/> View Task
              </button>
            )}
            {message.type === 'meeting' && (
              <button onClick={() => {}}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-indigo-600 text-white text-xs font-semibold rounded-lg hover:bg-indigo-700 transition-colors">
                <Calendar size={11}/> Meeting
              </button>
            )}
            <button onClick={onStar}
              className="w-8 h-8 flex items-center justify-center rounded-lg text-slate-400 hover:bg-amber-50 hover:text-amber-500 transition-colors">
              <Star size={15} className={message.starred ? 'fill-amber-400 text-amber-400' : ''}/>
            </button>
            {!message.archived ? (
              <button onClick={onArchive} title="Archive"
                className="w-8 h-8 flex items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 transition-colors">
                <Archive size={15}/>
              </button>
            ) : (
              <button onClick={onArchive} title="Move to inbox"
                className="w-8 h-8 flex items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 transition-colors">
                <RotateCcw size={15}/>
              </button>
            )}
            <button onClick={onDelete} title="Delete"
              className="w-8 h-8 flex items-center justify-center rounded-lg text-slate-400 hover:bg-red-50 hover:text-red-400 transition-colors">
              <Trash2 size={15}/>
            </button>
          </div>
        </div>
      </div>

      {/* Thread messages */}
      <div className="flex-1 overflow-y-auto px-6 py-4 space-y-2 bg-slate-50/30">
        {thread.map((msg, idx) => {
          const isExpanded  = expanded.has(msg.id);
          const isMe        = msg.sender_id === user?.id;
          const isLast      = idx === thread.length - 1;

          return (
            <div key={msg.id} className={cn(
              'bg-white rounded-xl border transition-all',
              isExpanded ? 'border-slate-200 shadow-sm' : 'border-slate-100',
            )}>
              {/* Message header — always visible */}
              <div
                className="flex items-center gap-3 px-4 py-3 cursor-pointer select-none"
                onClick={() => toggleExpand(msg.id)}>
                <Avatar src={av(msg.avatar)} name={msg.sender || 'U'} size="sm"/>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-semibold text-slate-900 truncate">
                      {isMe ? 'Me' : msg.sender}
                    </p>
                    <span className="text-[11px] text-slate-400 shrink-0 tabular-nums">
                      {formatFullTime(msg.timestamp)}
                    </span>
                  </div>
                  {!isExpanded && (
                    <p className="text-xs text-slate-400 truncate mt-0.5">{msg.snippet}</p>
                  )}
                </div>
                <div className="text-slate-400 shrink-0">
                  {isExpanded ? <ChevronUp size={14}/> : <ChevronDown size={14}/>}
                </div>
              </div>

              {/* Message body — collapsible */}
              {isExpanded && (
                <div className="px-6 pb-5">
                  {/* To/From line */}
                  <p className="text-xs text-slate-400 mb-4">
                    {isMe
                      ? <>To <span className="font-medium text-slate-600">{msg.recipient_email || msg.recipient}</span></>
                      : <>From <span className="font-medium text-slate-600">{msg.sender_email || msg.sender}</span></>
                    }
                  </p>
                  {/* Body */}
                  <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-wrap">
                    {msg.snippet || '(empty message)'}
                  </p>
                  {/* Project tag */}
                  {msg.project && (
                    <div className="mt-4 flex items-center gap-2">
                      <div className="w-2 h-2 rounded-full bg-primary"/>
                      <span className="text-xs font-semibold text-primary">{msg.project}</span>
                    </div>
                  )}
                  {/* Reply button inline */}
                  {isLast && !replyOpen && (
                    <button
                      onClick={() => setReplyOpen(true)}
                      className="mt-4 flex items-center gap-2 px-4 py-2 border border-slate-200 text-xs font-semibold text-slate-600 rounded-full hover:border-primary hover:text-primary transition-colors">
                      <Send size={11}/> Reply
                    </button>
                  )}
                </div>
              )}
            </div>
          );
        })}

        {/* Inline reply composer */}
        {replyOpen && (
          <div ref={bottomRef} className="bg-white rounded-xl border border-primary/30 shadow-sm overflow-hidden">
            {/* Reply to indicator */}
            <div className="flex items-center gap-3 px-4 py-2.5 bg-primary/5 border-b border-primary/10">
              <Send size={12} className="text-primary shrink-0"/>
              <p className="text-xs text-slate-500">
                Reply to <span className="font-semibold text-slate-700">
                  {thread[thread.length - 1]?.sender === 'Me'
                    ? thread[thread.length - 1]?.recipient
                    : thread[thread.length - 1]?.sender}
                </span>
              </p>
              <button onClick={() => setReplyOpen(false)} className="ml-auto text-slate-400 hover:text-slate-600">
                <X size={12}/>
              </button>
            </div>
            <textarea
              autoFocus
              value={replyText}
              onChange={e => setReplyText(e.target.value)}
              onKeyDown={e => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) handleReply(); }}
              placeholder="Write your reply..."
              rows={4}
              className="w-full px-4 py-3 text-sm text-slate-700 placeholder:text-slate-400 focus:outline-none resize-none"
            />
            <div className="flex items-center justify-between px-4 py-2.5 border-t border-slate-100 bg-slate-50/50">
              <span className="text-[11px] text-slate-400">Ctrl+Enter to send</span>
              <div className="flex items-center gap-2">
                <button onClick={() => { setReplyOpen(false); setReplyText(''); }}
                  className="text-xs text-slate-500 hover:text-slate-700 transition-colors">
                  Cancel
                </button>
                <button onClick={handleReply} disabled={!replyText.trim() || sending}
                  className="flex items-center gap-1.5 px-4 py-1.5 bg-primary text-white text-xs font-semibold rounded-lg hover:bg-primary/90 disabled:opacity-40 transition-colors shadow-sm shadow-primary/20">
                  <Send size={11}/> {sending ? 'Sending…' : 'Send'}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

// ── Main Inbox component ──────────────────────────────────────────────────────
const Inbox: React.FC = () => {
  const navigate      = useNavigate();
  const { workspaceId } = useWorkspaceStore();
  const { data: kanbanData, openTask } = useKanbanStore();
  const { unreadInbox, fetchAll, loading } = useNotificationStore();

  const [folder,    setFolder]    = useState<Folder>('inbox');
  const [search,    setSearch]    = useState('');
  const [messages,  setMessages]  = useState<ApiInboxMessage[]>([]);
  const [selected,  setSelected]  = useState<ApiInboxMessage | null>(null);
  const [compose,   setCompose]   = useState(false);
  const [loadingMsgs, setLoadingMsgs] = useState(false);

  const loadFolder = useCallback(async () => {
    setLoadingMsgs(true);
    try {
      let msgs: ApiInboxMessage[];
      if (search.trim()) {
        msgs = await inboxApi.search(search.trim(), workspaceId ?? undefined);
      } else {
        msgs = await inboxApi.getAll({ folder, workspace_id: workspaceId ?? undefined });
      }
      setMessages(msgs);
      // Auto-select first message if none selected; keep current selection if still in list
      setSelected(prev => {
        if (prev && msgs.find(m => m.id === prev.id)) return prev; // keep
        return msgs.length > 0 ? msgs[0] : null; // pick first or clear
      });
    } catch { toast.error('Failed to load messages'); }
    finally { setLoadingMsgs(false); }
  }, [folder, workspaceId, search]);

  useEffect(() => { loadFolder(); }, [loadFolder]);

  // Folder counts from messages
  const folderCount = (f: Folder) => {
    if (f === 'unread') return unreadInbox;
    if (f === 'inbox')  return unreadInbox; // show unread count on inbox
    return 0;
  };

  const handleSelect = async (msg: ApiInboxMessage) => {
    setSelected(msg);
    if (msg.unread) {
      try { await inboxApi.markRead(msg.id); } catch {}
      setMessages(prev => prev.map(m => m.id === msg.id ? { ...m, unread: false } : m));
    }
  };

  const handleStar = async (msg: ApiInboxMessage) => {
    try {
      const starred = await inboxApi.toggleStar(msg.id);
      setMessages(prev => prev.map(m => m.id === msg.id ? { ...m, starred } : m));
      if (selected?.id === msg.id) setSelected(s => s ? { ...s, starred } : s);
    } catch { toast.error('Failed'); }
  };

  const handleArchive = async (msg: ApiInboxMessage) => {
    try {
      if (msg.archived) {
        await inboxApi.unarchive(msg.id);
        toast.success('Moved to inbox');
      } else {
        await inboxApi.archive(msg.id);
        toast.success('Archived');
      }
      loadFolder();
      if (selected?.id === msg.id) {
        const next = messages.find(m => m.id !== msg.id);
        setSelected(next ?? null);
      }
    } catch { toast.error('Failed'); }
  };

  const handleDelete = async (msg: ApiInboxMessage) => {
    try {
      await inboxApi.delete(msg.id);
      toast.success(msg.trashed ? 'Permanently deleted' : 'Moved to trash');
      loadFolder();
      if (selected?.id === msg.id) {
        const next = messages.find(m => m.id !== msg.id);
        setSelected(next ?? null);
      }
    } catch { toast.error('Failed'); }
  };

  const handleViewTask = () => {
    if (!selected?.ref_card_id) return;
    const task = Object.values(kanbanData.cards).find(c =>
      c._id === selected.ref_card_id || c.id === selected.ref_card_id);
    if (task) { navigate('/tasks/board'); setTimeout(() => openTask(task), 100); }
    else navigate('/tasks/board');
  };

  return (
    <div className="flex h-full overflow-hidden bg-surface">

      {/* ── Folder sidebar ───────────────────────────────────────────────── */}
      <div className="w-52 flex flex-col bg-white border-r border-slate-200 shrink-0 py-3">
        {/* Compose button */}
        <div className="px-3 mb-4">
          <button onClick={() => setCompose(true)}
            className="w-full flex items-center gap-2.5 px-4 py-2.5 bg-primary text-white rounded-2xl text-sm font-semibold hover:bg-primary/90 transition-colors shadow-md shadow-primary/25">
            <Edit3 size={15}/> Compose
          </button>
        </div>

        {/* Folders */}
        <nav className="flex-1 px-2 space-y-0.5">
          {FOLDERS.map(f => {
            const cnt    = folderCount(f.id);
            const active = folder === f.id;
            return (
              <button key={f.id} onClick={() => { setFolder(f.id); setSelected(null); setSearch(''); }}
                className={cn(
                  'w-full flex items-center justify-between gap-2.5 px-3 py-2 rounded-xl text-sm font-medium transition-all',
                  active ? 'bg-primary/10 text-primary font-semibold' : 'text-slate-600 hover:bg-slate-50',
                )}>
                <div className="flex items-center gap-2.5">
                  <span className={cn(active ? 'text-primary' : 'text-slate-400')}>{f.icon}</span>
                  {f.label}
                </div>
                {cnt > 0 && (
                  <span className={cn('text-[10px] font-bold px-1.5 py-0.5 rounded-full min-w-[20px] text-center',
                    active ? 'bg-primary text-white' : 'bg-slate-100 text-slate-500')}>
                    {cnt > 99 ? '99+' : cnt}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Bottom toolbar */}
        <div className="px-3 pt-3 border-t border-slate-100 space-y-0.5">
          <button onClick={loadFolder}
            className="w-full flex items-center gap-2 px-3 py-1.5 text-xs text-slate-500 hover:bg-slate-50 rounded-lg transition-colors">
            <RefreshCw size={12} className={loadingMsgs ? 'animate-spin text-primary' : ''}/> Refresh
          </button>
          {unreadInbox > 0 && (
            <button onClick={async () => { await inboxApi.markAllRead({ workspace_id: workspaceId ?? undefined }); loadFolder(); fetchAll(); toast.success('All read'); }}
              className="w-full flex items-center gap-2 px-3 py-1.5 text-xs text-primary hover:bg-primary/5 rounded-lg font-medium transition-colors">
              <CheckCheck size={12}/> Mark all read
            </button>
          )}
        </div>
      </div>

      {/* ── Message list ─────────────────────────────────────────────────── */}
      <div className="w-80 flex flex-col bg-white border-r border-slate-200 shrink-0">
        {/* Search + header */}
        <div className="px-4 pt-4 pb-3 border-b border-slate-100">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-bold text-slate-900 capitalize">{folder}</h2>
            <span className="text-xs text-slate-400">{messages.length} messages</span>
          </div>
          <div className="relative">
            <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"/>
            <input
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search messages..."
              className="w-full pl-8 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-700 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary/40 transition-all"
            />
          </div>
        </div>

        {/* Message rows */}
        <div className="flex-1 overflow-y-auto divide-y divide-slate-50">
          {loadingMsgs && messages.length === 0 ? (
            <div className="p-3 space-y-1">
              {[1,2,3,4,5].map(i => (
                <div key={i} className="animate-pulse flex gap-3 px-2 py-3">
                  <div className="w-9 h-9 rounded-full bg-slate-100 shrink-0"/>
                  <div className="flex-1 space-y-1.5">
                    <div className="h-2.5 bg-slate-100 rounded w-3/4"/>
                    <div className="h-2 bg-slate-100 rounded w-1/2"/>
                    <div className="h-2 bg-slate-100 rounded w-full"/>
                  </div>
                </div>
              ))}
            </div>
          ) : messages.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 px-4 text-center">
              <div className="w-12 h-12 rounded-2xl bg-slate-50 border border-slate-100 flex items-center justify-center mb-3">
                <InboxIcon size={20} className="text-slate-300"/>
              </div>
              <p className="text-xs font-semibold text-slate-500">No messages</p>
              <p className="text-[11px] text-slate-400 mt-0.5">
                {folder === 'inbox' ? 'Your inbox is empty' : `No messages in ${folder}`}
              </p>
            </div>
          ) : messages.map(msg => {
            const cfg      = getTC(msg.type);
            const isActive = selected?.id === msg.id;
            const displayName = folder === 'sent' ? (msg.recipient || msg.recipient_email) : (msg.sender || msg.sender_email);

            return (
              <div key={msg.id} onClick={() => handleSelect(msg)}
                className={cn(
                  'group relative flex gap-3 px-4 py-3 cursor-pointer transition-all',
                  isActive ? 'bg-primary/8 border-l-2 border-l-primary' : 'hover:bg-slate-50/80',
                  msg.unread && !isActive && 'bg-white',
                )}>
                {/* Unread indicator */}
                {msg.unread && !isActive && (
                  <div className="absolute left-0 top-0 bottom-0 w-0.5 bg-primary rounded-r"/>
                )}

                {/* Avatar */}
                <div className="relative shrink-0 mt-0.5">
                  <Avatar src={av(msg.avatar)} name={displayName || 'U'} size="sm"/>
                  <div className={cn('absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 rounded-full flex items-center justify-center border-2 border-white', cfg.dot)}>
                    <span className="text-white" style={{ transform:'scale(0.6)' }}>{cfg.icon}</span>
                  </div>
                </div>

                {/* Content */}
                <div className="flex-1 min-w-0 pr-5">
                  <div className="flex items-center justify-between gap-1 mb-0.5">
                    <p className={cn('text-xs truncate', msg.unread ? 'font-bold text-slate-900' : 'font-medium text-slate-700')}>
                      {displayName || 'Unknown'}
                    </p>
                    <span className="text-[10px] text-slate-400 shrink-0 tabular-nums">{formatTime(msg.timestamp)}</span>
                  </div>
                  <p className={cn('text-[11px] font-medium truncate mb-0.5', msg.unread ? 'text-slate-800' : 'text-slate-600')}>
                    {msg.subject || msg.project || '(no subject)'}
                  </p>
                  <p className="text-[11px] text-slate-400 truncate">{msg.snippet}</p>
                </div>

                {/* Star */}
                <button onClick={e => { e.stopPropagation(); handleStar(msg); }}
                  className="absolute right-2 top-2.5 opacity-0 group-hover:opacity-100 transition-opacity">
                  <Star size={12} className={msg.starred ? 'fill-amber-400 text-amber-400' : 'text-slate-300'}/>
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* ── Reading pane ─────────────────────────────────────────────────── */}
      {selected ? (
        <div className="flex-1 overflow-hidden">
          <ThreadView
            message={selected}
            onArchive={() => handleArchive(selected)}
            onDelete={() => handleDelete(selected)}
            onStar={() => handleStar(selected)}
            onViewTask={handleViewTask}
            onClose={() => setSelected(null)}
          />
        </div>
      ) : (
        <div className="flex-1 flex items-center justify-center bg-slate-50/50">
          <div className="text-center">
            <div className="w-20 h-20 rounded-3xl bg-white border border-slate-200 shadow-sm flex items-center justify-center mx-auto mb-5">
              <InboxIcon size={32} className="text-slate-200"/>
            </div>
            <p className="text-sm font-semibold text-slate-500">No message selected</p>
            <p className="text-xs text-slate-400 mt-1">Select a message or compose a new one</p>
            <button onClick={() => setCompose(true)}
              className="mt-4 flex items-center gap-2 px-4 py-2 bg-primary text-white text-xs font-semibold rounded-lg hover:bg-primary/90 transition-colors mx-auto shadow-sm shadow-primary/20">
              <Plus size={12}/> Compose
            </button>
          </div>
        </div>
      )}

      {/* Compose modal */}
      {compose && <ComposeModal onClose={() => { setCompose(false); loadFolder(); }}/>}
    </div>
  );
};

export default Inbox;
