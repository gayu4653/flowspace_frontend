import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  X, Flag, Calendar, Tag, Users,
  Bookmark, Edit3, Check, Send, Trash2,
  Archive, ChevronDown, MoreHorizontal, Plus,
  Paperclip, FileText, Image, FileSpreadsheet, File, Download, Loader2,
} from 'lucide-react';
import useKanbanStore from '../../store/kanbanStore';
import { Badge } from '../ui/Badge';
import { Avatar } from '../ui/Avatar';
import type { CommentItem, Priority, FileAttachment } from '../../types';
import type { ApiTag, ApiUser } from '../../api/types';
import { cn } from '../../utils/cn';
import useAuthStore from '../../store/authStore';
import { cardsApi, tagsApi, usersApi } from '../../api';
import toast from 'react-hot-toast';

type TabKey = 'Activity' | 'My Work' | 'Assigned' | 'Comments';
const TABS: TabKey[] = ['Activity', 'My Work', 'Assigned', 'Comments'];
const ALL_PRIORITIES: Priority[] = ['Low', 'Medium', 'High'];
const TAG_COLORS = ['#7B5CFA', '#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#ec4899', '#8b5cf6', '#06b6d4'];
const BASE_URL = import.meta.env.VITE_API_BASE_URL ?? '';

function useOutsideClick(ref: React.RefObject<HTMLElement>, onClose: () => void, active: boolean) {
  useEffect(() => {
    if (!active) return;
    const h = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) onClose(); };
    document.addEventListener('mousedown', h);
    return () => document.removeEventListener('mousedown', h);
  }, [active, onClose, ref]);
}

const Dropdown: React.FC<{ open: boolean; onClose: () => void; title?: string; children: React.ReactNode; className?: string }> = ({ open, onClose, title, children, className }) => {
  const ref = useRef<HTMLDivElement>(null);
  useOutsideClick(ref, onClose, open);
  if (!open) return null;
  return (
    <div ref={ref} className={cn('absolute left-0 top-full mt-1 bg-white border border-slate-100 rounded-xl shadow-xl z-50 overflow-hidden', className)}>
      {title && (
        <div className="flex items-center justify-between px-3 py-2 border-b border-slate-100">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">{title}</span>
          <button onClick={onClose} className="text-slate-300 hover:text-slate-500 w-5 h-5 flex items-center justify-center rounded"><X size={11} /></button>
        </div>
      )}
      {children}
    </div>
  );
};

const fileIcon = (type: string) => {
  if (type === 'image') return <Image size={14} className="text-blue-400" />;
  if (type === 'pdf')   return <FileText size={14} className="text-red-400" />;
  if (type === 'sheet') return <FileSpreadsheet size={14} className="text-green-500" />;
  return <File size={14} className="text-slate-400" />;
};

interface Props { onReload?: () => void; }

const TaskDetailPanel: React.FC<Props> = ({ onReload }) => {
  const { isModalOpen, selectedTask, closeTask, updateTask, refreshTask, deleteTask, archiveTask, bookmarkTask, addComment, data } = useKanbanStore();
  const { user } = useAuthStore();

  const [activeTab,    setActiveTab]    = useState<TabKey>('Activity');
  const [menuOpen,     setMenuOpen]     = useState(false);
  const [editTitle,    setEditTitle]    = useState(false);
  const [editDesc,     setEditDesc]     = useState(false);
  const [titleVal,     setTitleVal]     = useState('');
  const [descVal,      setDescVal]      = useState('');
  const [commentText,  setCommentText]  = useState('');
  const [prioOpen,     setPrioOpen]     = useState(false);
  const [tagOpen,      setTagOpen]      = useState(false);
  const [allTags,      setAllTags]      = useState<ApiTag[]>([]);
  const [allUsers,     setAllUsers]     = useState<ApiUser[]>([]);
  const [assignOpen,   setAssignOpen]   = useState(false);
  const [newTagName,   setNewTagName]   = useState('');
  const [newTagColor,  setNewTagColor]  = useState(TAG_COLORS[0]);
  const [creatingTag,  setCreatingTag]  = useState(false);
  const [editingTagId, setEditingTagId] = useState<string | null>(null);
  const [editTagName,  setEditTagName]  = useState('');
  const [editTagColor, setEditTagColor] = useState(TAG_COLORS[0]);
  const [commentSaving, setCommentSaving] = useState(false);
  // Due date editing
  const [editDue,      setEditDue]      = useState(false);
  const [dueVal,       setDueVal]       = useState('');
  // File upload
  const [uploading,    setUploading]    = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const titleRef = useRef<HTMLInputElement>(null);
  const descRef  = useRef<HTMLTextAreaElement>(null);
  const menuRef  = useRef<HTMLDivElement>(null);
  useOutsideClick(menuRef, () => setMenuOpen(false), menuOpen);

  const closeAll = useCallback(() => { setPrioOpen(false); setTagOpen(false); setAssignOpen(false); setEditDue(false); }, []);

  useEffect(() => {
    if (isModalOpen) {
      tagsApi.getAll().then(setAllTags).catch(() => {});
      usersApi.getAll().then(setAllUsers).catch(() => {});
    }
  }, [isModalOpen]);

  if (!isModalOpen || !selectedTask) return null;
  const task = selectedTask;

  // ── Title / Desc save ────────────────────────────────────────────────────
  const saveTitle = () => {
    if (!titleVal.trim()) { setEditTitle(false); return; }
    updateTask(task.id, { title: titleVal.trim() });
    setEditTitle(false);
  };
  const saveDesc = () => { updateTask(task.id, { description: descVal.trim() }); setEditDesc(false); };

  // ── Due date save ────────────────────────────────────────────────────────
  const saveDue = async () => {
    const newDue = dueVal ? new Date(dueVal).toISOString().split('T')[0] : undefined;
    updateTask(task.id, { dueEnd: newDue, date: newDue ? new Date(newDue).toLocaleDateString('en-GB', { day:'2-digit', month:'short', year:'numeric' }) : '' });
    if (task._id) {
      try { await cardsApi.update(task._id, { due_to: dueVal ? new Date(dueVal).toISOString() : undefined }); }
      catch { toast.error('Failed to update due date'); }
    }
    setEditDue(false);
    onReload?.(); // Refresh calendar/timeline
  };

  // ── Comments ─────────────────────────────────────────────────────────────
  const handleAddComment = async () => {
    if (!commentText.trim()) return;
    setCommentSaving(true);
    try {
      const newComment = task._id ? await cardsApi.addComment(task._id, commentText.trim()) : null;
      const commentItem: CommentItem = { id: newComment?._id ?? Date.now(), user: user?.name ?? 'You', text: commentText.trim(), time: 'Just now', avatar: user?.avatar ?? null };
      addComment(task.id, commentItem);
      setCommentText('');
      setActiveTab('Comments');
      // Refresh full task to get server-side comment with id
      if (task._id) await refreshTask(task.id);
    } catch { toast.error('Failed to add comment'); }
    finally { setCommentSaving(false); }
  };

  const handleDeleteComment = async (commentId: string | number) => {
    if (!task._id) return;
    try {
      await cardsApi.deleteComment(task._id, String(commentId));
      await refreshTask(task.id);
      toast.success('Comment deleted');
    } catch { toast.error('Failed to delete comment'); }
  };

  // ── Priority ─────────────────────────────────────────────────────────────
  const handlePriorityChange = (p: Priority) => {
    updateTask(task.id, { priority: p }); setPrioOpen(false);
  };

  // ── Tags ─────────────────────────────────────────────────────────────────
  const handleToggleTag = async (tag: ApiTag) => {
    const currentTagIds = task.tagObjects?.map(t => t._id) ?? [];
    const isSelected    = currentTagIds.includes(tag._id);
    const newTagIds     = isSelected ? currentTagIds.filter(id => id !== tag._id) : [...currentTagIds, tag._id];
    const newTagObjects = allTags.filter(t => newTagIds.includes(t._id));
    updateTask(task.id, { tags: newTagObjects.map(t => t.tag_name), tagObjects: newTagObjects.map(t => ({ _id: t._id, tag_name: t.tag_name, color: t.color })) });
    if (task._id) { try { await cardsApi.update(task._id, { tags: newTagIds }); } catch {} }
  };

  const handleCreateTag = async () => {
    if (!newTagName.trim()) return;
    setCreatingTag(true);
    try {
      const tag = await tagsApi.create({ tag_name: newTagName.trim(), color: newTagColor });
      setAllTags(prev => [...prev, tag]);
      await handleToggleTag(tag);
      setNewTagName('');
      toast.success('Tag created');
    } catch { toast.error('Failed to create tag'); }
    finally { setCreatingTag(false); }
  };

  const handleEditTag = async (tag: ApiTag) => {
    if (!editTagName.trim()) return;
    try {
      const updated = await tagsApi.update(tag._id, { tag_name: editTagName.trim(), color: editTagColor });
      setAllTags(prev => prev.map(t => t._id === tag._id ? updated : t));
      const updatedTaskTags = (task.tagObjects ?? []).map(t => t._id === tag._id ? { _id: updated._id, tag_name: updated.tag_name, color: updated.color } : t);
      updateTask(task.id, { tags: updatedTaskTags.map(t => t.tag_name), tagObjects: updatedTaskTags });
      setEditingTagId(null);
      toast.success('Tag updated');
    } catch { toast.error('Failed to update tag'); }
  };

  const handleDeleteTag = async (tagId: string) => {
    try {
      await tagsApi.delete(tagId);
      setAllTags(prev => prev.filter(t => t._id !== tagId));
      const updatedTaskTags = (task.tagObjects ?? []).filter(t => t._id !== tagId);
      updateTask(task.id, { tags: updatedTaskTags.map(t => t.tag_name), tagObjects: updatedTaskTags });
      toast.success('Tag deleted');
    } catch { toast.error('Failed to delete tag'); }
  };

  // ── Assignees ────────────────────────────────────────────────────────────
  const handleToggleAssigner = async (u: ApiUser) => {
    const currentIds = task.assignerObjects?.map(a => a._id) ?? [];
    const isSelected = currentIds.includes(u._id);
    const newIds     = isSelected ? currentIds.filter(id => id !== u._id) : [...currentIds, u._id];
    const newObjs    = allUsers.filter(x => newIds.includes(x._id));
    updateTask(task.id, { assignees: newObjs.map(x => x.profile_photo ?? '').filter(Boolean), assignerObjects: newObjs.map(x => ({ _id: x._id, name: x.name, profile_photo: x.profile_photo })) });
    if (task._id) {
      try {
        await cardsApi.update(task._id, { assigners: newIds });
        await refreshTask(task.id); // update Activity + Assigned tabs
      } catch {}
    }
  };

  // ── File attachments ─────────────────────────────────────────────────────
  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !task._id) return;
    setUploading(true);
    try {
      await cardsApi.addAttachment(task._id, file, file.name);
      await refreshTask(task.id);
      setActiveTab('Activity');
      toast.success(`"${file.name}" attached`);
    } catch { toast.error('Failed to upload file'); }
    finally { setUploading(false); if (fileInputRef.current) fileInputRef.current.value = ''; }
  };

  const handleRemoveAttachment = async (attId: string) => {
    if (!task._id || !confirm('Remove this attachment?')) return;
    try {
      await cardsApi.removeAttachment(task._id, attId);
      await refreshTask(task.id);
      toast.success('Attachment removed');
    } catch { toast.error('Failed to remove attachment'); }
  };

  // Board name acts as the "status" label
  const boardName = task.board_id ? (data.columns[task.board_id]?.title ?? 'Unknown') : 'Unknown';

  return (
    <>
      <div className="fixed inset-0 bg-black/25 z-40 backdrop-blur-[2px]" onClick={closeTask} />
      <div className="fixed top-0 right-0 h-screen w-[520px] bg-white shadow-2xl z-50 flex flex-col overflow-hidden animate-slide-in border-l border-slate-100">

        {/* Header */}
        <div className="flex items-center justify-between px-6 py-3.5 border-b border-slate-100 shrink-0">
          <button onClick={closeTask} className="w-8 h-8 flex items-center justify-center rounded-xl text-slate-400 hover:bg-slate-100 transition-colors"><X size={16} /></button>
          <div className="flex items-center gap-1">
            {/* File attach button */}
            <button
              onClick={() => fileInputRef.current?.click()}
              disabled={uploading}
              title="Attach file"
              className="w-8 h-8 flex items-center justify-center rounded-xl text-slate-400 hover:bg-slate-100 transition-colors disabled:opacity-50">
              {uploading ? <Loader2 size={15} className="animate-spin" /> : <Paperclip size={15} />}
            </button>
            <input ref={fileInputRef} type="file" className="hidden" onChange={handleFileUpload} />
            <button onClick={() => bookmarkTask(task.id)}
              className={cn('w-8 h-8 flex items-center justify-center rounded-xl transition-colors', task.bookmarked ? 'text-amber-500 bg-amber-50' : 'text-slate-400 hover:bg-slate-100')}>
              <Bookmark size={15} fill={task.bookmarked ? 'currentColor' : 'none'} />
            </button>
            <div className="relative" ref={menuRef}>
              <button onClick={() => setMenuOpen(p => !p)} className="w-8 h-8 flex items-center justify-center rounded-xl text-slate-400 hover:bg-slate-100 transition-colors">
                <MoreHorizontal size={15} />
              </button>
              {menuOpen && (
                <div className="absolute right-0 top-full mt-1 bg-white border border-slate-100 rounded-xl shadow-xl z-10 w-44 overflow-hidden">
                  <div className="flex items-center justify-between px-3 py-2 border-b border-slate-100">
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Actions</span>
                    <button onClick={() => setMenuOpen(false)} className="text-slate-300 hover:text-slate-500"><X size={11} /></button>
                  </div>
                  <button onClick={() => { setEditTitle(true); setTitleVal(task.title); setMenuOpen(false); setTimeout(() => titleRef.current?.focus(), 50); }}
                    className="w-full flex items-center gap-2.5 px-4 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"><Edit3 size={13} /> Edit Title</button>
                  <button onClick={() => { archiveTask(task.id); setMenuOpen(false); }}
                    className="w-full flex items-center gap-2.5 px-4 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"><Archive size={13} /> Archive</button>
                  <div className="h-px bg-slate-100 mx-3" />
                  <button onClick={() => { deleteTask(task.id); setMenuOpen(false); }}
                    className="w-full flex items-center gap-2.5 px-4 py-2.5 text-xs font-semibold text-red-500 hover:bg-red-50"><Trash2 size={13} /> Delete Task</button>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-6 py-5" onClick={() => closeAll()}>

          {/* Title */}
          {editTitle ? (
            <div className="flex gap-2 mb-5" onClick={e => e.stopPropagation()}>
              <input ref={titleRef} value={titleVal} onChange={e => setTitleVal(e.target.value)}
                onKeyDown={e => { if (e.key === 'Enter') saveTitle(); if (e.key === 'Escape') setEditTitle(false); }}
                className="flex-1 text-lg font-bold text-slate-900 border-b-2 border-primary focus:outline-none bg-transparent" />
              <button onClick={saveTitle} className="w-7 h-7 flex items-center justify-center rounded-lg bg-primary text-white"><Check size={13} /></button>
              <button onClick={() => setEditTitle(false)} className="w-7 h-7 flex items-center justify-center rounded-lg bg-slate-100 text-slate-600"><X size={13} /></button>
            </div>
          ) : (
            <div className="group flex items-start gap-2 mb-5 cursor-pointer"
              onClick={e => { e.stopPropagation(); setEditTitle(true); setTitleVal(task.title); setTimeout(() => titleRef.current?.focus(), 50); }}>
              <h1 className="text-lg font-bold text-slate-900 flex-1 leading-snug hover:text-primary transition-colors">{task.title}</h1>
              <Edit3 size={13} className="text-slate-300 group-hover:text-primary shrink-0 mt-1 transition-colors" />
            </div>
          )}

          {/* Props */}
          <div className="space-y-3 mb-5" onClick={e => e.stopPropagation()}>

            {/* Board / Status — board name IS the status */}
            <PropRow icon={<Flag size={14}/>} label="Board">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold" style={{ backgroundColor: `${data.columns[task.board_id ?? '']?.color ?? '#7c3aed'}20`, color: data.columns[task.board_id ?? '']?.color ?? '#7c3aed' }}>
                <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: data.columns[task.board_id ?? '']?.color ?? '#7c3aed' }} />
                {boardName}
              </span>
            </PropRow>

            {/* Priority */}
            <PropRow icon={<Flag size={14}/>} label="Priority">
              <div className="relative">
                <button onClick={() => { setPrioOpen(p => !p); setTagOpen(false); setAssignOpen(false); setEditDue(false); }} className="flex items-center gap-1.5 hover:opacity-80 transition-opacity">
                  <Badge label={task.priority} type="priority" /><ChevronDown size={11} className="text-slate-400" />
                </button>
                <Dropdown open={prioOpen} onClose={() => setPrioOpen(false)} title="Priority" className="w-32">
                  {ALL_PRIORITIES.map(p => (
                    <button key={p} onClick={() => handlePriorityChange(p)} className="w-full flex items-center px-3 py-2 hover:bg-slate-50 transition-colors">
                      <Badge label={p} type="priority" />
                    </button>
                  ))}
                </Dropdown>
              </div>
            </PropRow>

            {/* Due date — editable, no created date */}
            <PropRow icon={<Calendar size={14}/>} label="Due Date">
              <div className="relative" onClick={e => e.stopPropagation()}>
                {editDue ? (
                  <div className="flex items-center gap-2">
                    <input type="date" value={dueVal} onChange={e => setDueVal(e.target.value)}
                      className="text-xs border border-slate-200 rounded-lg px-2 py-1 focus:outline-none focus:ring-2 focus:ring-primary/25"
                      onKeyDown={e => { if (e.key === 'Enter') saveDue(); if (e.key === 'Escape') setEditDue(false); }} />
                    <button onClick={saveDue} className="w-6 h-6 flex items-center justify-center rounded-lg bg-primary text-white"><Check size={11} /></button>
                    <button onClick={() => setEditDue(false)} className="w-6 h-6 flex items-center justify-center rounded-lg bg-slate-100 text-slate-600"><X size={11} /></button>
                  </div>
                ) : (
                  <button
                    onClick={() => { setDueVal(task.dueEnd ?? ''); setEditDue(true); setPrioOpen(false); setTagOpen(false); setAssignOpen(false); }}
                    className={cn('flex items-center gap-1.5 text-xs font-medium hover:text-primary transition-colors group/due',
                      task.dueEnd && new Date(task.dueEnd) < new Date() && task.status !== 'done' ? 'text-red-500' : 'text-slate-600')}>
                    {task.dueEnd
                      ? new Date(task.dueEnd).toLocaleDateString('en-GB', { day:'2-digit', month:'short', year:'numeric' })
                      : <span className="text-slate-400 italic">Set due date...</span>}
                    <Edit3 size={10} className="opacity-0 group-hover/due:opacity-60 transition-opacity" />
                  </button>
                )}
              </div>
            </PropRow>

            {/* Tags — cleaner UI */}
            <PropRow icon={<Tag size={14}/>} label="Tags">
              <div className="relative">
                <div className="flex flex-wrap gap-1 items-center">
                  {(task.tagObjects ?? []).map(t => (
                    <span key={t._id} className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold text-white" style={{ backgroundColor: t.color }}>
                      {t.tag_name}
                    </span>
                  ))}
                  <button onClick={() => { setTagOpen(p => !p); setAssignOpen(false); setPrioOpen(false); setEditDue(false); }}
                    className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-slate-100 text-slate-500 hover:bg-slate-200 transition-colors">
                    <Plus size={10} /> Tag
                  </button>
                </div>

                {/* Tag dropdown — cleaner layout */}
                <Dropdown open={tagOpen} onClose={() => setTagOpen(false)} title="Manage Tags" className="w-72">
                  <div className="p-3">
                    {/* Existing tags */}
                    <div className="space-y-0.5 max-h-44 overflow-y-auto mb-3">
                      {allTags.length === 0 && <p className="text-xs text-slate-400 py-3 text-center">No tags yet — create one below</p>}
                      {allTags.map(t => {
                        const isSelected = (task.tagObjects ?? []).some(x => x._id === t._id);
                        const isEditing  = editingTagId === t._id;
                        return (
                          <div key={t._id} className={cn('rounded-lg transition-colors', isSelected ? 'bg-primary/5' : 'hover:bg-slate-50')}>
                            {isEditing ? (
                              <div className="p-2 space-y-2">
                                <input value={editTagName} onChange={e => setEditTagName(e.target.value)}
                                  onKeyDown={e => { if (e.key === 'Enter') handleEditTag(t); if (e.key === 'Escape') setEditingTagId(null); }}
                                  className="w-full text-xs px-2.5 py-1.5 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/25" autoFocus />
                                <div className="flex gap-1.5 flex-wrap">
                                  {TAG_COLORS.map(c => (
                                    <button key={c} onClick={() => setEditTagColor(c)}
                                      className={cn('w-5 h-5 rounded-full transition-all hover:scale-110', editTagColor === c ? 'ring-2 ring-offset-1 ring-slate-500 scale-110' : '')}
                                      style={{ backgroundColor: c }} />
                                  ))}
                                </div>
                                <div className="flex gap-1.5">
                                  <button onClick={() => handleEditTag(t)} className="flex-1 py-1.5 bg-primary text-white text-[11px] rounded-lg font-semibold hover:bg-primary/90">Save</button>
                                  <button onClick={() => setEditingTagId(null)} className="flex-1 py-1.5 bg-slate-100 text-slate-600 text-[11px] rounded-lg font-semibold hover:bg-slate-200">Cancel</button>
                                </div>
                              </div>
                            ) : (
                              <div className="flex items-center gap-2 px-2 py-1.5 group/tag">
                                <button onClick={() => handleToggleTag(t)} className="flex items-center gap-2 flex-1 min-w-0">
                                  <span className="w-3.5 h-3.5 rounded-full shrink-0 shadow-sm" style={{ backgroundColor: t.color }} />
                                  <span className="flex-1 text-left text-xs font-semibold text-slate-700 truncate">{t.tag_name}</span>
                                  {isSelected && <Check size={11} className="text-primary shrink-0" />}
                                </button>
                                <div className="flex gap-0.5 opacity-0 group-hover/tag:opacity-100 transition-opacity shrink-0">
                                  <button onClick={() => { setEditingTagId(t._id); setEditTagName(t.tag_name); setEditTagColor(t.color); }}
                                    className="w-6 h-6 flex items-center justify-center rounded-lg text-slate-400 hover:bg-blue-50 hover:text-blue-500 transition-colors" title="Edit">
                                    <Edit3 size={10} />
                                  </button>
                                  <button onClick={() => handleDeleteTag(t._id)}
                                    className="w-6 h-6 flex items-center justify-center rounded-lg text-slate-400 hover:bg-red-50 hover:text-red-400 transition-colors" title="Delete">
                                    <Trash2 size={10} />
                                  </button>
                                </div>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>

                    {/* Create new tag — clean layout */}
                    <div className="border-t border-slate-100 pt-3">
                      <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-2">New Tag</p>
                      <div className="flex gap-1.5 mb-2 flex-wrap">
                        {TAG_COLORS.map(c => (
                          <button key={c} onClick={() => setNewTagColor(c)}
                            className={cn('w-6 h-6 rounded-full transition-all hover:scale-110', newTagColor === c ? 'ring-2 ring-offset-1 ring-slate-500 scale-110' : '')}
                            style={{ backgroundColor: c }} />
                        ))}
                      </div>
                      <div className="flex gap-1.5">
                        <input value={newTagName} onChange={e => setNewTagName(e.target.value)}
                          onKeyDown={e => { if (e.key === 'Enter') handleCreateTag(); }}
                          placeholder="Tag name..."
                          className="flex-1 text-xs px-2.5 py-1.5 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/25" />
                        <div className="w-7 h-7 rounded-lg shrink-0 border border-slate-200" style={{ backgroundColor: newTagColor }} />
                        <button onClick={handleCreateTag} disabled={creatingTag || !newTagName.trim()}
                          className="px-3 py-1.5 bg-primary text-white text-xs rounded-lg hover:bg-primary/90 disabled:opacity-50 font-semibold transition-colors">
                          {creatingTag ? '...' : 'Add'}
                        </button>
                      </div>
                    </div>
                  </div>
                </Dropdown>
              </div>
            </PropRow>

            {/* Assignees */}
            <PropRow icon={<Users size={14}/>} label="Assignees">
              <div className="relative">
                <div className="flex items-center gap-1 flex-wrap">
                  {(task.assignerObjects ?? []).map(a => (
                    <div key={a._id} className="flex items-center gap-1 bg-slate-100 rounded-full px-2 py-0.5">
                      <Avatar src={a.profile_photo ? `${BASE_URL}${a.profile_photo}` : null} name={a.name} size="xs" />
                      <span className="text-[11px] font-semibold text-slate-700">{a.name.split(' ')[0]}</span>
                    </div>
                  ))}
                  <button onClick={() => { setAssignOpen(p => !p); setTagOpen(false); setPrioOpen(false); setEditDue(false); }}
                    className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-slate-100 text-slate-500 hover:bg-slate-200 transition-colors">
                    <Plus size={10} /> Assign
                  </button>
                </div>
                <Dropdown open={assignOpen} onClose={() => setAssignOpen(false)} title="Assign Members" className="w-56 p-3">
                  <div className="space-y-0.5 max-h-48 overflow-y-auto mt-1">
                    {allUsers.length === 0 && <p className="text-xs text-slate-400 py-2 text-center">No users found</p>}
                    {allUsers.map(u => {
                      const selected = (task.assignerObjects ?? []).some(a => a._id === u._id);
                      return (
                        <button key={u._id} onClick={() => handleToggleAssigner(u)}
                          className={cn('w-full flex items-center gap-2 px-2 py-2 rounded-lg text-xs font-semibold transition-colors', selected ? 'bg-primary/5' : 'hover:bg-slate-50')}>
                          <Avatar src={u.profile_photo ? `${BASE_URL}${u.profile_photo}` : null} name={u.name} size="xs" />
                          <div className="flex-1 text-left">
                            <p className="text-slate-700">{u.name}</p>
                            <p className="text-[10px] text-slate-400">{u.emailid}</p>
                          </div>
                          {selected && <Check size={11} className="text-primary shrink-0" />}
                        </button>
                      );
                    })}
                  </div>
                </Dropdown>
              </div>
            </PropRow>
          </div>

          {/* Description */}
          <div className="bg-slate-50 rounded-xl p-4 mb-5 border border-slate-100 group" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-2">
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Description</p>
              {!editDesc && (
                <button onClick={() => { setEditDesc(true); setDescVal(task.description ?? ''); setTimeout(() => descRef.current?.focus(), 50); }}
                  className="opacity-0 group-hover:opacity-100 transition-opacity">
                  <Edit3 size={12} className="text-slate-400 hover:text-primary" />
                </button>
              )}
            </div>
            {editDesc ? (
              <div className="space-y-2">
                <textarea ref={descRef} value={descVal} onChange={e => setDescVal(e.target.value)} rows={4}
                  className="w-full text-sm text-slate-700 bg-white border border-primary/30 rounded-xl px-3 py-2 resize-none focus:outline-none focus:ring-2 focus:ring-primary/20" />
                <div className="flex gap-2">
                  <button onClick={saveDesc} className="flex items-center gap-1 px-3 py-1.5 bg-primary text-white text-xs rounded-lg hover:bg-primary/90"><Check size={11} /> Save</button>
                  <button onClick={() => setEditDesc(false)} className="flex items-center gap-1 px-3 py-1.5 bg-slate-100 text-slate-600 text-xs rounded-lg"><X size={11} /> Cancel</button>
                </div>
              </div>
            ) : (
              <p className="text-sm text-slate-600 leading-relaxed cursor-text min-h-[40px]"
                onClick={() => { setEditDesc(true); setDescVal(task.description ?? ''); }}>
                {task.description || <span className="text-slate-400 italic text-xs">Click to add description...</span>}
              </p>
            )}
          </div>

          {/* Attachments section */}
          {(task.attachments?.length ?? 0) > 0 && (
            <div className="mb-5" onClick={e => e.stopPropagation()}>
              <div className="flex items-center justify-between mb-2">
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Attachments ({task.attachments!.length})</p>
                <button onClick={() => fileInputRef.current?.click()} className="text-[10px] font-semibold text-primary hover:underline">+ Attach</button>
              </div>
              <div className="space-y-1.5">
                {task.attachments!.map(att => (
                  <div key={att._id ?? att.filename} className="flex items-center gap-2.5 p-2.5 bg-slate-50 rounded-xl border border-slate-100 group/att hover:border-slate-200 transition-colors">
                    <div className="w-8 h-8 rounded-lg bg-white border border-slate-100 flex items-center justify-center shrink-0">
                      {fileIcon(att.file_type ?? '')}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-semibold text-slate-700 truncate">{att.name}</p>
                      <p className="text-[10px] text-slate-400">{att.file_size}</p>
                    </div>
                    <div className="flex gap-1 opacity-0 group-hover/att:opacity-100 transition-opacity shrink-0">
                      <a href={`${BASE_URL}${att.file_url}`} target="_blank" rel="noopener noreferrer"
                        onClick={e => e.stopPropagation()}
                        className="w-6 h-6 flex items-center justify-center rounded-lg text-slate-400 hover:bg-slate-200 hover:text-slate-600 transition-colors">
                        <Download size={11} />
                      </a>
                      {att._id && (
                        <button onClick={() => handleRemoveAttachment(att._id!)}
                          className="w-6 h-6 flex items-center justify-center rounded-lg text-slate-400 hover:bg-red-50 hover:text-red-400 transition-colors">
                          <Trash2 size={11} />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Tabs */}
          <div className="border-b border-slate-100 mb-4" onClick={e => e.stopPropagation()}>
            <div className="flex">
              {TABS.map(tab => (
                <button key={tab} onClick={() => setActiveTab(tab)}
                  className={cn('px-4 py-2 text-xs font-bold border-b-2 transition-colors',
                    activeTab === tab ? 'border-primary text-primary' : 'border-transparent text-slate-400 hover:text-slate-600')}>
                  {tab}
                  {tab === 'Comments' && task.tabs.Comments.length > 0 && (
                    <span className="ml-1.5 bg-primary/10 text-primary text-[10px] font-bold px-1.5 py-0.5 rounded-full">{task.tabs.Comments.length}</span>
                  )}
                </button>
              ))}
            </div>
          </div>

          <div onClick={e => e.stopPropagation()}>
            {activeTab === 'Activity' && <ActivityTabC items={task.tabs.Activity} />}
            {activeTab === 'My Work'  && <MyWorkTabC   items={task.tabs['My Work']} />}
            {activeTab === 'Assigned' && <AssignedTabC items={task.tabs.Assigned} />}
            {activeTab === 'Comments' && (
              <CommentsTabC
                items={task.tabs.Comments}
                commentText={commentText}
                setCommentText={setCommentText}
                onAdd={handleAddComment}
                onDelete={handleDeleteComment}
                saving={commentSaving}
                userName={user?.name ?? 'You'}
                userAvatar={user?.avatar}
              />
            )}
          </div>
        </div>
      </div>
    </>
  );
};

/* ── Sub-components ──────────────────────────────────────────────────────────── */
const PropRow: React.FC<{ icon: React.ReactNode; label: string; children: React.ReactNode }> = ({ icon, label, children }) => (
  <div className="flex items-start gap-3">
    <div className="flex items-center gap-2 w-28 shrink-0 pt-0.5">
      <span className="text-slate-400 shrink-0">{icon}</span>
      <span className="text-xs font-semibold text-slate-400">{label}</span>
    </div>
    <div className="flex-1">{children}</div>
  </div>
);

const TLine: React.FC<{ avatar?: string | null; isLast: boolean; children: React.ReactNode }> = ({ avatar, isLast, children }) => (
  <div className="flex gap-3">
    <div className="flex flex-col items-center">
      {avatar ? <img src={avatar} className="w-7 h-7 rounded-full object-cover shrink-0" alt="" /> : <div className="w-7 h-7 rounded-full bg-slate-100 flex items-center justify-center shrink-0 text-slate-500 text-xs font-bold">U</div>}
      {!isLast && <div className="w-px flex-1 bg-slate-100 my-1" />}
    </div>
    <div className="flex-1 pb-4">{children}</div>
  </div>
);

const ActivityTabC: React.FC<{ items: import('../../types').ActivityItem[] }> = ({ items }) => {
  if (!items.length) return <EmptyTabC label="No activity yet" />;
  return (
    <div>
      <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-3">Recent</p>
      {items.map((item, i) => (
        <TLine key={item.id} avatar={item.avatar} isLast={i === items.length - 1}>
          {item.type === 'file' && item.file ? (
            <div className="flex items-center gap-2">
              <p className="text-sm text-slate-700"><span className="font-semibold">{item.user}</span> <span className="text-slate-500">attached</span></p>
              <a href={`${import.meta.env.VITE_API_BASE_URL ?? ''}${item.file.file_url ?? item.file.url ?? ''}`} target="_blank" rel="noopener noreferrer"
                className="text-xs font-semibold text-primary hover:underline flex items-center gap-1">
                <Paperclip size={10} />{item.file.name}
              </a>
            </div>
          ) : (
            <p className="text-sm text-slate-700"><span className="font-semibold">{item.user}</span> <span className="text-slate-500">{item.action}</span></p>
          )}
          <span className="text-[11px] text-slate-400 mt-0.5 block">{item.time}</span>
        </TLine>
      ))}
    </div>
  );
};

const MyWorkTabC: React.FC<{ items: import('../../types').WorkItem[] }> = ({ items }) => {
  if (!items.length) return <EmptyTabC label="No work items" />;
  return <div className="space-y-2">{items.map(item => (<div key={item.id} className="flex items-center justify-between p-3 bg-slate-50 rounded-xl border border-slate-100"><p className="text-sm font-semibold text-slate-700">{item.title}</p><div className="flex items-center gap-2"><Badge label={item.status} type="status" /><span className="text-xs text-slate-400">{item.due}</span></div></div>))}</div>;
};

const AssignedTabC: React.FC<{ items: import('../../types').AssignedItem[] }> = ({ items }) => {
  if (!items.length) return <EmptyTabC label="No assigned tasks" />;
  return <div className="space-y-2">{items.map(item => (<div key={item.id} className="flex items-center gap-3 p-3 bg-slate-50 rounded-xl border border-slate-100"><div className="flex-1"><p className="text-sm text-slate-700"><span className="font-semibold">{item.user}</span> → {item.task}</p></div><Badge label={item.status} type="status" /></div>))}</div>;
};

const CommentsTabC: React.FC<{ items: CommentItem[]; commentText: string; setCommentText: (v: string) => void; onAdd: () => void; onDelete: (id: string | number) => void; saving: boolean; userName: string; userAvatar?: string | null }> = ({ items, commentText, setCommentText, onAdd, onDelete, saving, userName, userAvatar }) => (
  <div>
    <div className="flex gap-3 mb-5">
      <Avatar src={userAvatar} name={userName} size="sm" />
      <div className="flex-1 relative">
        <textarea rows={3} value={commentText} onChange={e => setCommentText(e.target.value)}
          placeholder="Write a comment... (Ctrl+Enter to send)"
          className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-700 placeholder:text-slate-400 resize-none focus:outline-none focus:ring-2 focus:ring-primary/25 focus:border-primary"
          onKeyDown={e => { if (e.key === 'Enter' && e.ctrlKey) onAdd(); }} />
        <button onClick={onAdd} disabled={!commentText.trim() || saving}
          className="absolute bottom-2 right-2 w-7 h-7 flex items-center justify-center bg-primary text-white rounded-lg hover:bg-primary/90 disabled:opacity-40 transition-colors">
          <Send size={12} />
        </button>
      </div>
    </div>
    {items.length === 0 ? <EmptyTabC label="No comments yet" /> : (
      <div className="space-y-4">
        {items.map(item => (
          <div key={item.id} className="flex gap-3 group">
            <Avatar src={item.avatar ?? undefined} name={item.user} size="sm" />
            <div className="flex-1">
              <div className="flex items-center justify-between mb-1">
                <div className="flex items-center gap-2">
                  <p className="text-xs font-bold text-slate-800">{item.user}</p>
                  <span className="text-[11px] text-slate-400">{item.time}</span>
                </div>
                <button onClick={() => onDelete(item.id)} className="w-6 h-6 flex items-center justify-center rounded-lg text-slate-300 hover:bg-red-50 hover:text-red-400 transition-colors opacity-0 group-hover:opacity-100">
                  <Trash2 size={11} />
                </button>
              </div>
              <div className="bg-slate-50 rounded-xl px-3 py-2.5 text-sm text-slate-600 border border-slate-100 leading-relaxed">{item.text}</div>
            </div>
          </div>
        ))}
      </div>
    )}
  </div>
);

const EmptyTabC: React.FC<{ label: string }> = ({ label }) => (
  <div className="flex flex-col items-center py-12 text-slate-400">
    <div className="w-12 h-12 bg-slate-100 rounded-2xl flex items-center justify-center mb-3"><Calendar size={20} className="opacity-40" /></div>
    <p className="text-sm font-medium">{label}</p>
  </div>
);

export default TaskDetailPanel;
