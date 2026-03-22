import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  Video, Phone, Users as UsersIcon, MapPin, Layers, Briefcase, Layout,
  Plus, Clock, Calendar, Link2, MoreHorizontal,
  CheckCircle2, Circle, ChevronLeft, ChevronRight,
  Trash2, Edit3, X, Check, AlignLeft, List,
} from 'lucide-react';
import { cn } from '../utils/cn';
import { meetingsApi, workspaceApi } from '../api';
import useWorkspaceStore from '../store/workspaceStore';
import type { ApiMeeting, ApiMember, CreateMeetingPayload } from '../api/types';
import { Avatar, AvatarGroup } from '../components/ui/Avatar';
import toast from 'react-hot-toast';

const TYPE_ICONS: Record<string, React.ReactNode> = {
  video:       <Video    size={14} />,
  audio:       <Phone    size={14} />,
  'in-person': <MapPin   size={14} />,
  standup:     <Layers   size={14} />,
  client:      <Briefcase size={14} />,
  internal:    <Layout   size={14} />,
};

const TYPE_LABELS: Record<string, string> = {
  video: 'Video Call', audio: 'Audio Call', 'in-person': 'In Person',
  standup: 'Standup', client: 'Client Meeting', internal: 'Internal',
};

const STATUS_STYLE: Record<string, { label: string; cls: string }> = {
  upcoming: { label: 'Upcoming',  cls: 'bg-amber-100 text-amber-700' },
  done:     { label: 'Completed', cls: 'bg-slate-100 text-slate-500' },
};

function formatDate(dateStr: string, time: string): string {
  try {
    const d = new Date(dateStr);
    const today = new Date(); today.setHours(0,0,0,0);
    const tomorrow = new Date(today); tomorrow.setDate(tomorrow.getDate() + 1);
    d.setHours(0,0,0,0);
    if (d.getTime() === today.getTime()) return `Today · ${time}`;
    if (d.getTime() === tomorrow.getTime()) return `Tomorrow · ${time}`;
    return `${d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} · ${time}`;
  } catch { return `${dateStr} · ${time}`; }
}

function getAttendeeUser(a: any) {
  if (typeof a === 'object' && a !== null) return a;
  return null;
}

const Meeting: React.FC = () => {
  const { workspaceId } = useWorkspaceStore();
  const [meetings,  setMeetings]  = useState<ApiMeeting[]>([]);
  const [members,   setMembers]   = useState<ApiMember[]>([]);
  const [selected,  setSelected]  = useState<ApiMeeting | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [editModal, setEditModal] = useState<ApiMeeting | null>(null);
  const [loading,   setLoading]   = useState(true);
  const [tab,       setTab]       = useState<'upcoming' | 'done'>('upcoming');

  const load = useCallback(async () => {
    try {
      setLoading(true);
      const [m, mem] = await Promise.all([meetingsApi.getAll(workspaceId ?? undefined), workspaceApi.getMembers().catch(() => [])]);
      setMeetings(m);
      setMembers(mem);
      if (m.length && !selected) {
        const upcoming = m.find(x => x.status !== 'done') ?? m[0];
        setSelected(upcoming);
      }
    } catch { toast.error('Failed to load meetings'); }
    finally { setLoading(false); }
  }, [workspaceId]);

  useEffect(() => { load(); }, [load]);

  // Auto-sync: mark past meetings as done when page opens
  useEffect(() => {
    if (!workspaceId) return;
    meetingsApi.syncStatuses(workspaceId).then(updated => {
      if (updated > 0) load(); // reload if any were updated
    }).catch(() => {});
  }, [workspaceId]);



  const handleDelete = async (id: string) => {
    if (!confirm('Delete this meeting?')) return;
    try {
      await meetingsApi.delete(id);
      setMeetings(prev => prev.filter(m => m._id !== id));
      if (selected?._id === id) setSelected(null);
      toast.success('Meeting deleted');
    } catch { toast.error('Failed to delete'); }
  };

  const upcoming = meetings.filter(m => m.status !== 'done');
  const past     = meetings.filter(m => m.status === 'done');
  const displayed = tab === 'upcoming' ? upcoming : past;

  return (
    <div className="flex h-full overflow-hidden">
      {/* Left: list */}
      <div className="w-80 border-r border-slate-100 bg-white flex flex-col shrink-0 overflow-y-auto">
        <div className="px-5 pt-5 pb-3 border-b border-slate-100">
          <div className="flex items-center justify-between mb-4">
            <h1 className="text-base font-bold text-slate-900">Meetings</h1>
            <button onClick={() => setShowModal(true)}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-primary text-white text-xs font-semibold rounded-xl hover:bg-primary/90 transition-colors shadow-sm">
              <Plus size={13} /> New
            </button>
          </div>
          <div className="flex gap-1 bg-slate-100 rounded-xl p-1">
            {(['upcoming', 'done'] as const).map(t => (
              <button key={t} onClick={() => setTab(t)}
                className={cn('flex-1 py-1.5 text-xs font-bold rounded-lg transition-colors capitalize',
                  tab === t ? 'bg-white text-slate-800 shadow-sm' : 'text-slate-500')}>
                {t === 'upcoming' ? `Upcoming (${upcoming.length})` : `Past (${past.length})`}
              </button>
            ))}
          </div>
        </div>

        <div className="px-4 pt-3 pb-4 space-y-2 flex-1">
          {loading ? (
            [1,2,3].map(i => (
              <div key={i} className="animate-pulse p-3 rounded-xl border border-slate-100">
                <div className="h-3 bg-slate-100 rounded w-3/4 mb-2" />
                <div className="h-2.5 bg-slate-100 rounded w-1/2" />
              </div>
            ))
          ) : displayed.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-slate-400">
              <Calendar size={28} className="mb-2 opacity-30" />
              <p className="text-xs font-medium">No {tab} meetings</p>
            </div>
          ) : displayed.map(m => (
            <MeetingListItem key={m._id} meeting={m} active={selected?._id === m._id} onClick={() => setSelected(m)} />
          ))}
        </div>
      </div>

      {/* Right: detail */}
      <div className="flex-1 overflow-y-auto bg-[#F6F5F8] p-6">
        {selected ? (
          <div className="max-w-2xl mx-auto space-y-5">
            <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
              <div className={cn('h-1.5', selected.status === 'upcoming' ? 'bg-primary' : 'bg-slate-300')} />
              <div className="p-6">
                <div className="flex items-start justify-between gap-4 mb-5">
                  <div>
                    <span className={cn('text-[11px] font-bold px-2 py-0.5 rounded-full inline-block mb-2', STATUS_STYLE[selected.status]?.cls ?? 'bg-slate-100 text-slate-500')}>
                      {STATUS_STYLE[selected.status]?.label ?? selected.status}
                    </span>
                    <h2 className="text-lg font-bold text-slate-900">{selected.title}</h2>
                    {selected.agent_name && (
                      <p className="text-xs text-slate-400 mt-0.5">Agent: <span className="font-semibold text-slate-600">{selected.agent_name}</span></p>
                    )}
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button onClick={() => setEditModal(selected)} className="w-8 h-8 flex items-center justify-center rounded-xl text-slate-400 hover:bg-slate-100 transition-colors">
                      <Edit3 size={15} />
                    </button>
                    <button onClick={() => handleDelete(selected._id)} className="w-8 h-8 flex items-center justify-center rounded-xl text-slate-400 hover:bg-red-50 hover:text-red-400 transition-colors">
                      <Trash2 size={15} />
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 mb-5">
                  <MetaItem icon={<Calendar size={14}/>} label="Date & Time" value={formatDate(selected.date, selected.time)} />
                  <MetaItem icon={<Clock size={14}/>} label="Duration" value={selected.duration} />
                  <MetaItem icon={TYPE_ICONS[selected.type] ?? <Video size={14}/>} label="Type" value={TYPE_LABELS[selected.type] ?? selected.type} />
                  <MetaItem icon={<UsersIcon size={14}/>} label="Attendees" value={
                    <div className="flex items-center gap-1">
                      <AvatarGroup
                        images={selected.attendees.map(a => getAttendeeUser(a)?.profile_photo).filter(Boolean) as string[]}
                        names={selected.attendees.map(a => getAttendeeUser(a)?.name ?? '?')}
                        limit={4} size="xs"
                      />
                      {selected.attendees.length === 0 && <span className="text-xs text-slate-400">None</span>}
                    </div>
                  } />
                </div>

                {selected.status !== 'done' && (
                  <div className="flex gap-3 mb-5">
                    <a href={selected.link ?? '#'} target="_blank" rel="noreferrer"
                      className="flex items-center gap-2 px-5 py-2.5 bg-primary text-white text-sm font-semibold rounded-xl hover:bg-primary/90 transition-colors shadow-md shadow-primary/20">
                      <Video size={16} /> Join Meeting
                    </a>
                    {selected.link && (
                      <button onClick={() => { navigator.clipboard.writeText(selected.link!); toast.success('Link copied!'); }}
                        className="flex items-center gap-2 px-4 py-2.5 border border-slate-200 text-sm font-semibold text-slate-600 rounded-xl hover:bg-slate-50 transition-colors">
                        <Link2 size={14} /> Copy Link
                      </button>
                    )}
                  </div>
                )}

                {selected.agenda.length > 0 && (
                  <div className="mb-4">
                    <h3 className="text-sm font-bold text-slate-700 mb-3">Agenda</h3>
                    <ul className="space-y-2">
                      {selected.agenda.map((item, i) => (
                        <li key={i} className="flex items-center gap-3">
                          {selected.status === 'done'
                            ? <CheckCircle2 size={15} className="text-green-500 shrink-0" />
                            : <Circle size={15} className="text-slate-300 shrink-0" />}
                          <span className={cn('text-sm', selected.status === 'done' ? 'text-slate-400 line-through' : 'text-slate-700')}>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {selected.notes && (
                  <div className="bg-slate-50 rounded-xl p-4 border border-slate-100">
                    <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-2">Notes</h3>
                    {selected.notes_mode === 'points' ? (
                      <ul className="space-y-1">
                        {selected.notes.split('\n').filter(Boolean).map((line, i) => (
                          <li key={i} className="flex items-start gap-2 text-sm text-slate-600">
                            <span className="w-1.5 h-1.5 rounded-full bg-primary mt-1.5 shrink-0" />
                            {line.replace(/^[-•*]\s*/, '')}
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="text-sm text-slate-600 leading-relaxed">{selected.notes}</p>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
        ) : (
          <div className="flex items-center justify-center h-full text-slate-400">
            <div className="text-center">
              <Calendar size={48} className="mx-auto mb-3 opacity-20" />
              <p className="text-sm font-medium">Select a meeting or create one</p>
            </div>
          </div>
        )}
      </div>

      {showModal && <MeetingFormModal members={members} onClose={() => setShowModal(false)} onSaved={m => { setMeetings(prev => [m, ...prev]); setSelected(m); setShowModal(false); }} />}
      {editModal && <MeetingFormModal members={members} meeting={editModal} onClose={() => setEditModal(null)} onSaved={m => { setMeetings(prev => prev.map(x => x._id === m._id ? m : x)); setSelected(m); setEditModal(null); }} />}
    </div>
  );
};

const MeetingListItem: React.FC<{ meeting: ApiMeeting; active: boolean; onClick: () => void }> = ({ meeting, active, onClick }) => (
  <div onClick={onClick}
    className={cn('p-3 rounded-xl cursor-pointer transition-all border', active ? 'bg-primary/5 border-primary/20' : 'bg-white border-slate-100 hover:bg-slate-50')}>
    <div className="flex items-start justify-between gap-2 mb-1">
      <p className={cn('text-xs font-bold truncate', active ? 'text-primary' : 'text-slate-800')}>{meeting.title}</p>
    </div>
    <div className="flex items-center gap-1.5 text-[11px] text-slate-400">
      <Clock size={11} /><span>{formatDate(meeting.date, meeting.time)}</span>
    </div>
    <div className="flex items-center gap-1.5 mt-1 text-[11px] text-slate-400">
      {TYPE_ICONS[meeting.type] && <span className="text-slate-400">{TYPE_ICONS[meeting.type]}</span>}
      <span>{TYPE_LABELS[meeting.type] ?? meeting.type}</span>
    </div>
  </div>
);

const MetaItem: React.FC<{ icon: React.ReactNode; label: string; value: React.ReactNode }> = ({ icon, label, value }) => (
  <div className="flex items-start gap-2.5 bg-slate-50 rounded-xl px-3 py-2.5">
    <span className="text-slate-400 shrink-0 mt-0.5">{icon}</span>
    <div className="min-w-0">
      <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">{label}</p>
      <div className="text-xs font-semibold text-slate-700 mt-0.5">{value}</div>
    </div>
  </div>
);

interface MeetingFormModalProps {
  members: ApiMember[];
  meeting?: ApiMeeting;
  onClose: () => void;
  onSaved: (m: ApiMeeting) => void;
}

const MEETING_TYPES = ['video', 'audio', 'in-person', 'standup', 'client', 'internal'] as const;
const DURATIONS = ['15 min', '30 min', '45 min', '60 min', '90 min', '2 hours'];

const MeetingFormModal: React.FC<MeetingFormModalProps> = ({ members, meeting, onClose, onSaved }) => {
  const isEdit = !!meeting;
  const [title,       setTitle]       = useState(meeting?.title ?? '');
  const [date,        setDate]        = useState(meeting?.date ? new Date(meeting.date).toISOString().split('T')[0] : '');
  const [time,        setTime]        = useState(meeting?.time ?? '');
  const [duration,    setDuration]    = useState(meeting?.duration ?? '30 min');
  const [type,        setType]        = useState<string>(meeting?.type ?? 'video');
  const [link,        setLink]        = useState(meeting?.link ?? '');
  const [agendaInput, setAgendaInput] = useState('');
  const [agenda,      setAgenda]      = useState<string[]>(meeting?.agenda ?? []);
  const [notes,       setNotes]       = useState(meeting?.notes ?? '');
  const [notesMode,   setNotesMode]   = useState<'points' | 'description'>(meeting?.notes_mode ?? 'points');
  const [agentName,   setAgentName]   = useState(meeting?.agent_name ?? '');
  const [attendeeIds, setAttendeeIds] = useState<string[]>(
    meeting ? meeting.attendees.map(a => typeof a === 'object' ? (a as any)._id : a) : []
  );
  const [saving, setSaving] = useState(false);

  const addAgenda = () => {
    if (!agendaInput.trim()) return;
    setAgenda(prev => [...prev, agendaInput.trim()]);
    setAgendaInput('');
  };

  const toggleAttendee = (id: string) => {
    setAttendeeIds(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);
  };

  const handleSave = async () => {
    if (!title.trim() || !date || !time) { toast.error('Title, date and time are required'); return; }
    setSaving(true);
    try {
      const payload: CreateMeetingPayload = {
        title, date, time, duration, type, link: link || undefined,
        agenda, notes, notes_mode: notesMode, agent_name: agentName,
        attendees: attendeeIds,
        assigners: [],   // backend still accepts it, just empty
      };
      const result = isEdit ? await meetingsApi.update(meeting!._id, payload) : await meetingsApi.create(payload);
      toast.success(isEdit ? 'Meeting updated' : 'Meeting created');
      onSaved(result);
    } catch { toast.error('Failed to save meeting'); }
    finally { setSaving(false); }
  };

  return (
    <>
      <div className="fixed inset-0 bg-black/30 z-40 backdrop-blur-sm" onClick={onClose} />
      <div className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-50 bg-white rounded-2xl shadow-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
        <div className="sticky top-0 bg-white px-6 pt-6 pb-4 border-b border-slate-100 flex items-center justify-between z-10">
          <h2 className="text-base font-bold text-slate-900">{isEdit ? 'Edit Meeting' : 'Schedule New Meeting'}</h2>
          <button onClick={onClose} className="w-8 h-8 flex items-center justify-center rounded-xl text-slate-400 hover:bg-slate-100 transition-colors">
            <X size={16} />
          </button>
        </div>

        <div className="px-6 py-5 space-y-4">
          <Field label="Meeting Title *">
            <input value={title} onChange={e => setTitle(e.target.value)} placeholder="e.g. Sprint Planning" className={inputCls} />
          </Field>

          <div className="grid grid-cols-2 gap-3">
            <Field label="Date *">
              <input type="date" value={date} onChange={e => setDate(e.target.value)} className={inputCls} />
            </Field>
            <Field label="Time *">
              <input type="time" value={time} onChange={e => setTime(e.target.value)} className={inputCls} />
            </Field>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <Field label="Duration">
              <select value={duration} onChange={e => setDuration(e.target.value)} className={inputCls}>
                {DURATIONS.map(d => <option key={d}>{d}</option>)}
              </select>
            </Field>
            <Field label="Meeting Type">
              <select value={type} onChange={e => setType(e.target.value)} className={inputCls}>
                {MEETING_TYPES.map(t => <option key={t} value={t}>{TYPE_LABELS[t]}</option>)}
              </select>
            </Field>
          </div>

          <Field label="Meeting Link">
            <input value={link} onChange={e => setLink(e.target.value)} placeholder="https://meet.google.com/..." className={inputCls} />
          </Field>

          <Field label="Agent Name">
            <input value={agentName} onChange={e => setAgentName(e.target.value)} placeholder="Agent or facilitator name" className={inputCls} />
          </Field>

          {/* Attendees only (no assigners) */}
          {members.length > 0 && (
            <Field label="Attendees">
              <div className="flex flex-wrap gap-2 p-3 rounded-xl border border-slate-200 bg-slate-50 min-h-[48px]">
                {members.map(m => {
                  const uid = m.user_id._id;
                  const sel = attendeeIds.includes(uid);
                  return (
                    <button key={uid} type="button" onClick={() => toggleAttendee(uid)}
                      className={cn('flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold transition-colors border',
                        sel ? 'bg-primary text-white border-primary' : 'bg-white text-slate-600 border-slate-200 hover:border-primary hover:text-primary')}>
                      <span>{m.user_id.name}</span>
                      {sel && <Check size={10} />}
                    </button>
                  );
                })}
              </div>
            </Field>
          )}

          <Field label="Agenda Items">
            <div className="space-y-2">
              {agenda.map((item, i) => (
                <div key={i} className="flex items-center gap-2 bg-slate-50 rounded-lg px-3 py-2 border border-slate-100">
                  <Circle size={12} className="text-slate-300 shrink-0" />
                  <span className="text-sm text-slate-700 flex-1">{item}</span>
                  <button onClick={() => setAgenda(prev => prev.filter((_, j) => j !== i))} className="text-slate-300 hover:text-red-400 transition-colors">
                    <X size={12} />
                  </button>
                </div>
              ))}
              <div className="flex gap-2">
                <input value={agendaInput} onChange={e => setAgendaInput(e.target.value)}
                  onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); addAgenda(); } }}
                  placeholder="Add agenda item..." className={cn(inputCls, 'flex-1')} />
                <button onClick={addAgenda} className="px-3 py-2 bg-slate-100 text-slate-600 rounded-xl text-xs font-semibold hover:bg-slate-200 transition-colors">
                  Add
                </button>
              </div>
            </div>
          </Field>

          <Field label="Notes">
            <div className="flex gap-2 mb-2">
              <button onClick={() => setNotesMode('points')}
                className={cn('flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors border',
                  notesMode === 'points' ? 'bg-primary text-white border-primary' : 'bg-white text-slate-600 border-slate-200 hover:border-primary')}>
                <List size={12} /> Points
              </button>
              <button onClick={() => setNotesMode('description')}
                className={cn('flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors border',
                  notesMode === 'description' ? 'bg-primary text-white border-primary' : 'bg-white text-slate-600 border-slate-200 hover:border-primary')}>
                <AlignLeft size={12} /> Description
              </button>
            </div>
            <textarea value={notes} onChange={e => setNotes(e.target.value)} rows={3}
              placeholder={notesMode === 'points' ? '• Add bullet points, one per line' : 'Enter meeting description or notes...'}
              className={cn(inputCls, 'resize-none')} />
          </Field>
        </div>

        <div className="sticky bottom-0 bg-white px-6 pb-6 pt-3 border-t border-slate-100 flex gap-3">
          <button onClick={onClose} className="flex-1 py-2.5 border border-slate-200 text-sm font-semibold text-slate-600 rounded-xl hover:bg-slate-50 transition-colors">
            Cancel
          </button>
          <button onClick={handleSave} disabled={saving}
            className="flex-1 py-2.5 bg-primary text-white text-sm font-semibold rounded-xl hover:bg-primary/90 disabled:opacity-60 transition-colors shadow-md shadow-primary/20">
            {saving ? 'Saving...' : isEdit ? 'Save Changes' : 'Create Meeting'}
          </button>
        </div>
      </div>
    </>
  );
};

const Field: React.FC<{ label: string; children: React.ReactNode }> = ({ label, children }) => (
  <div>
    <label className="text-xs font-bold text-slate-600 block mb-1.5">{label}</label>
    {children}
  </div>
);

const inputCls = 'w-full px-4 py-2.5 border border-slate-200 rounded-xl text-sm text-slate-700 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-primary/30 bg-white';

export default Meeting;
