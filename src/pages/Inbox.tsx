import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, Archive, Trash2, Send, CheckCheck, MessageSquare, AtSign, ArrowLeftRight, Paperclip, UserPlus, Calendar, AlertTriangle, Flag, ExternalLink, RefreshCw, Inbox as InboxIcon } from 'lucide-react';
import { inboxApi } from '../api';
import useNotificationStore from '../store/notificationStore';
import type { ApiInboxMessage } from '../api/types';
import { Avatar } from '../components/ui/Avatar';
import { cn } from '../utils/cn';
import useKanbanStore from '../store/kanbanStore';
import toast from 'react-hot-toast';

const BASE_URL = import.meta.env.VITE_API_BASE_URL ?? '';

type Filter = 'All' | 'Unread' | 'Mentions';

const TYPE_ICONS: Record<string, React.ReactNode> = {
  comment:'',  mention:'',  status:'',  file:'',  invite:'',  meeting:'',  due_date:'',  priority:'',
};
Object.assign(TYPE_ICONS, {
  comment:  <MessageSquare  size={13}/>,
  mention:  <AtSign         size={13}/>,
  status:   <ArrowLeftRight size={13}/>,
  file:     <Paperclip      size={13}/>,
  invite:   <UserPlus       size={13}/>,
  meeting:  <Calendar       size={13}/>,
  due_date: <AlertTriangle  size={13}/>,
  priority: <Flag           size={13}/>,
});

const TYPE_COLORS: Record<string, string> = {
  comment:'bg-blue-100 text-blue-600', mention:'bg-purple-100 text-purple-600',
  status:'bg-amber-100 text-amber-600', file:'bg-green-100 text-green-600',
  invite:'bg-pink-100 text-pink-600', meeting:'bg-indigo-100 text-indigo-600',
  due_date:'bg-orange-100 text-orange-600', priority:'bg-red-100 text-red-600',
};

const TYPE_LABELS: Record<string, string> = {
  comment:'Comment', mention:'Mention', status:'Status Update',
  file:'File Upload', invite:'Invitation', meeting:'Meeting',
  due_date:'Due Date', priority:'Priority Change',
};

function timeAgo(ts: string): string {
  if (!ts) return '';
  const diff = Date.now()-new Date(ts).getTime();
  const m = Math.floor(diff/60000);
  if (m<1) return 'Just now'; if (m<60) return `${m}m ago`;
  const h = Math.floor(m/60); if (h<24) return `${h}h ago`;
  const d = Math.floor(h/24); if (d===1) return 'Yesterday';
  return new Date(ts).toLocaleDateString('en-US',{month:'short',day:'numeric'});
}

const resolveAvatar = (src?: string|null) => !src ? null : src.startsWith('/uploads') ? `${BASE_URL}${src}` : src;

const Inbox: React.FC = () => {
  const navigate = useNavigate();
  const { data: kanbanData, openTask } = useKanbanStore();
  const { inbox, unreadInbox, fetchAll, markInboxRead, markAllInboxRead, archiveInbox, deleteInbox } = useNotificationStore();

  const [filter,   setFilter]   = useState<Filter>('All');
  const [search,   setSearch]   = useState('');
  const [selected, setSelected] = useState<ApiInboxMessage | null>(null);
  const [reply,    setReply]    = useState('');
  const [loading,  setLoading]  = useState(false);

  // Full refresh when page opens
  useEffect(() => {
    setLoading(true);
    fetchAll().finally(() => setLoading(false));
  }, []);

  // Auto-select first message
  useEffect(() => {
    if (inbox.length > 0 && !selected) setSelected(inbox[0]);
  }, [inbox]);

  const handleSelect = (msg: ApiInboxMessage) => {
    setSelected(msg);
    if (msg.unread) markInboxRead(String(msg.id));
  };

  const handleMarkAllRead = async () => {
    try { await markAllInboxRead(); toast.success('All marked as read'); } catch { toast.error('Failed'); }
  };

  const handleArchive = async (id: string) => {
    try {
      await archiveInbox(id);
      if (String(selected?.id) === id) setSelected(inbox.find(m => String(m.id) !== id) ?? null);
      toast.success('Archived');
    } catch { toast.error('Failed to archive'); }
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteInbox(id);
      if (String(selected?.id) === id) setSelected(inbox.find(m => String(m.id) !== id) ?? null);
      toast.success('Deleted');
    } catch { toast.error('Failed to delete'); }
  };

  const handleViewTask = () => {
    if (!selected?.ref_card_id) return;
    const task = Object.values(kanbanData.cards).find(c => c._id === selected.ref_card_id || c.id === selected.ref_card_id);
    if (task) { navigate('/tasks/board'); setTimeout(() => openTask(task), 100); }
    else navigate('/tasks/board');
  };

  const handleReply = async () => {
    if (!reply.trim() || !selected) return;
    try {
      await inboxApi.reply({ recipient_id: String(selected.id), project: selected.project, snippet: reply });
      setReply(''); toast.success('Reply sent');
    } catch { toast.error('Failed to send reply'); }
  };

  const filtered = inbox.filter(m => {
    if (filter === 'Unread')   return m.unread;
    if (filter === 'Mentions') return m.type === 'mention';
    if (search) { const q = search.toLowerCase(); return (m.sender??'').toLowerCase().includes(q)||(m.snippet??'').toLowerCase().includes(q)||(m.project??'').toLowerCase().includes(q); }
    return true;
  });

  return (
    <div className="flex h-full overflow-hidden">
      {/* Left panel */}
      <div className="w-80 border-r border-slate-100 bg-white flex flex-col shrink-0">
        <div className="px-5 pt-5 pb-3 border-b border-slate-100">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <h1 className="text-base font-bold text-slate-900">Inbox</h1>
              {unreadInbox > 0 && <span className="bg-primary text-white text-[10px] font-bold px-2 py-0.5 rounded-full">{unreadInbox}</span>}
            </div>
            <div className="flex items-center gap-1">
              {unreadInbox > 0 && <button onClick={handleMarkAllRead} title="Mark all read" className="w-7 h-7 flex items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-primary transition-colors"><CheckCheck size={14}/></button>}
              <button onClick={() => { setLoading(true); fetchAll().finally(() => setLoading(false)); }} title="Refresh" className="w-7 h-7 flex items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 transition-colors"><RefreshCw size={13} className={loading?'animate-spin':''}/></button>
            </div>
          </div>
          <div className="relative mb-3">
            <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"/>
            <input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search messages..." className="w-full pl-8 pr-3 py-2 bg-slate-100 rounded-xl text-xs text-slate-700 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-primary/25"/>
          </div>
          <div className="flex gap-1">
            {(['All','Unread','Mentions'] as Filter[]).map(f=>(
              <button key={f} onClick={()=>setFilter(f)} className={cn('flex-1 py-1.5 text-xs font-bold rounded-lg transition-colors', filter===f?'bg-primary text-white':'text-slate-500 hover:bg-slate-100')}>{f}</button>
            ))}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto">
          {loading && inbox.length===0 ? (
            <div className="flex flex-col gap-2 p-4">{[1,2,3,4].map(i=>(<div key={i} className="animate-pulse flex gap-3 p-3"><div className="w-9 h-9 rounded-full bg-slate-100 shrink-0"/><div className="flex-1 space-y-1.5"><div className="h-3 bg-slate-100 rounded w-3/4"/><div className="h-2.5 bg-slate-100 rounded w-1/2"/></div></div>))}</div>
          ) : filtered.length===0 ? (
            <div className="flex flex-col items-center justify-center py-16 text-slate-400"><InboxIcon size={36} className="mb-3 opacity-20"/><p className="text-sm font-medium">{inbox.length===0?'No messages yet':'No messages match filter'}</p></div>
          ) : filtered.map(msg=>(
            <div key={String(msg.id)} onClick={()=>handleSelect(msg)}
              className={cn('flex gap-3 px-4 py-3.5 cursor-pointer border-b border-slate-50 hover:bg-slate-50 transition-colors', String(selected?.id)===String(msg.id)&&'bg-primary/5 border-l-2 border-l-primary')}>
              <div className="relative shrink-0">
                <Avatar src={resolveAvatar(msg.avatar)} name={msg.sender||'User'} size="sm"/>
                {msg.unread && <span className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 bg-primary rounded-full border-2 border-white"/>}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-start justify-between gap-1 mb-0.5">
                  <p className={cn('text-xs truncate', msg.unread?'font-bold text-slate-900':'font-semibold text-slate-700')}>{msg.sender||'Unknown'}</p>
                  <span className="text-[10px] text-slate-400 shrink-0">{timeAgo(msg.timestamp)}</span>
                </div>
                <div className="flex items-center gap-1.5 mb-0.5">
                  <span className={cn('text-[9px] font-bold px-1.5 py-0.5 rounded-full', TYPE_COLORS[msg.type]??'bg-slate-100 text-slate-500')}>{TYPE_LABELS[msg.type]??msg.type}</span>
                  {msg.project && <p className="text-[11px] font-semibold text-primary truncate">{msg.project}</p>}
                </div>
                <p className="text-[11px] text-slate-400 truncate">{msg.snippet}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Right panel */}
      {selected ? (
        <div className="flex-1 flex flex-col overflow-hidden bg-[#F6F5F8]">
          <div className="bg-white border-b border-slate-100 px-6 py-3.5 flex items-center justify-between shrink-0">
            <div className="flex items-center gap-3">
              <Avatar src={resolveAvatar(selected.avatar)} name={selected.sender||'User'} size="md"/>
              <div>
                <p className="text-sm font-bold text-slate-900">{selected.sender||'Unknown'}</p>
                <div className="flex items-center gap-1.5">
                  <span className={cn('text-[10px] font-bold px-1.5 py-0.5 rounded-full', TYPE_COLORS[selected.type]??'bg-slate-100 text-slate-500')}>{TYPE_LABELS[selected.type]??selected.type}</span>
                  {selected.project && <p className="text-xs text-primary font-semibold">{selected.project}</p>}
                </div>
              </div>
            </div>
            <div className="flex items-center gap-1">
              <button onClick={()=>handleArchive(String(selected.id))} title="Archive" className="w-8 h-8 flex items-center justify-center rounded-xl text-slate-400 hover:bg-amber-50 hover:text-amber-500 transition-colors"><Archive size={15}/></button>
              <button onClick={()=>handleDelete(String(selected.id))} title="Delete" className="w-8 h-8 flex items-center justify-center rounded-xl text-slate-400 hover:bg-red-50 hover:text-red-400 transition-colors"><Trash2 size={15}/></button>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-6">
            <div className="bg-white rounded-2xl p-6 border border-slate-100 shadow-sm max-w-xl">
              <div className="flex items-center justify-between mb-5">
                <div className="flex items-center gap-3">
                  <div className={cn('w-10 h-10 rounded-xl flex items-center justify-center shrink-0', TYPE_COLORS[selected.type]??'bg-slate-100 text-slate-500')}>{TYPE_ICONS[selected.type]??<MessageSquare size={13}/>}</div>
                  <div>
                    <p className="text-sm font-bold text-slate-900">{selected.sender||'Unknown'}</p>
                    <p className="text-xs text-slate-400">{TYPE_LABELS[selected.type]??selected.type} · {timeAgo(selected.timestamp)}</p>
                  </div>
                </div>
                {!selected.unread && <span className="text-[10px] font-semibold text-slate-400 bg-slate-100 px-2 py-1 rounded-full">Read</span>}
              </div>
              {selected.project && <div className="mb-4"><span className="text-xs font-bold text-primary bg-primary/10 px-3 py-1 rounded-full">{selected.project}</span></div>}
              <p className="text-sm text-slate-700 leading-relaxed mb-6 bg-slate-50 rounded-xl px-4 py-3 border border-slate-100">{selected.snippet||'(No message content)'}</p>
              <div className="flex items-center gap-2 flex-wrap">
                {selected.ref_card_id && (
                  <button onClick={handleViewTask} className="flex items-center gap-1.5 px-4 py-2 bg-primary text-white text-xs font-bold rounded-xl hover:bg-primary/90 transition-colors shadow-sm shadow-primary/20">
                    <ExternalLink size={13}/> View Task
                  </button>
                )}
                {selected.type === 'meeting' && (
                  <button onClick={()=>navigate('/meetings')} className="flex items-center gap-1.5 px-4 py-2 bg-indigo-500 text-white text-xs font-bold rounded-xl hover:bg-indigo-600 transition-colors">
                    <Calendar size={13}/> View Meetings
                  </button>
                )}
                <button onClick={()=>handleArchive(String(selected.id))} className="flex items-center gap-1.5 px-4 py-2 border border-slate-200 text-xs font-bold text-slate-600 rounded-xl hover:bg-slate-50 transition-colors"><Archive size={13}/> Archive</button>
                <button onClick={()=>handleDelete(String(selected.id))} className="flex items-center gap-1.5 px-4 py-2 border border-red-200 text-xs font-bold text-red-500 rounded-xl hover:bg-red-50 transition-colors"><Trash2 size={13}/> Delete</button>
              </div>
            </div>
          </div>

          <div className="bg-white border-t border-slate-100 px-6 py-4 shrink-0">
            <div className="flex items-center gap-3">
              <input value={reply} onChange={e=>setReply(e.target.value)}
                onKeyDown={e=>{if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();handleReply();}}}
                placeholder="Write a reply... (Enter to send)"
                className="flex-1 px-4 py-2.5 bg-slate-100 rounded-xl text-sm text-slate-700 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-primary/25"/>
              <button onClick={handleReply} disabled={!reply.trim()} className="w-10 h-10 bg-primary text-white rounded-xl flex items-center justify-center hover:bg-primary/90 transition-colors shadow-sm shrink-0 disabled:opacity-40"><Send size={16}/></button>
            </div>
          </div>
        </div>
      ) : (
        <div className="flex-1 flex items-center justify-center bg-[#F6F5F8] text-slate-400">
          <div className="text-center"><InboxIcon size={48} className="mx-auto mb-3 opacity-20"/><p className="text-sm font-medium">Select a message to read</p></div>
        </div>
      )}
    </div>
  );
};

export default Inbox;
