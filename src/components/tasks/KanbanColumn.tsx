import React, { useState, useRef, useEffect } from 'react';
import { Droppable } from '@hello-pangea/dnd';
import { Plus, Check, X, MoreHorizontal, Edit3, Trash2, Calendar } from 'lucide-react';
import type { KanbanColumn as ColType } from '../../types';
import TaskCard from './TaskCard';
import { CardSkeleton } from '../ui/Skeleton';
import useKanbanStore from '../../store/kanbanStore';
import { cardsApi, boardsApi } from '../../api';
import { mapApiCard } from '../../pages/Tasks/BoardView';
import toast from 'react-hot-toast';

interface Props {
  column:          ColType;
  loading?:        boolean;
  bgColor?:        string;
  onReload:        () => void;
  // When groupBy !== 'board', these are passed in from BoardView so
  // getFilteredCards knows which card IDs belong to this virtual group.
  virtualCardIds?: string[];
  isVirtual?:      boolean;
}

function cn(...c: (string | boolean | undefined | null)[]) { return c.filter(Boolean).join(' '); }

const KanbanColumn: React.FC<Props> = ({
  column, loading, bgColor, onReload, virtualCardIds, isVirtual,
}) => {
  const { openTask, getFilteredCards, data, setData } = useKanbanStore();
  const [adding,      setAdding]      = useState(false);
  const [title,       setTitle]       = useState('');
  const [description, setDescription] = useState('');
  const [dueDate,     setDueDate]     = useState('');
  const [saving,      setSaving]      = useState(false);
  const [menuOpen,    setMenuOpen]    = useState(false);
  const [editMode,    setEditMode]    = useState(false);
  const [colName,     setColName]     = useState(column.title);
  const menuRef  = useRef<HTMLDivElement>(null);
  const titleRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!menuOpen) return;
    const h = (e: MouseEvent) => { if (menuRef.current && !menuRef.current.contains(e.target as Node)) setMenuOpen(false); };
    document.addEventListener('mousedown', h);
    return () => document.removeEventListener('mousedown', h);
  }, [menuOpen]);

  useEffect(() => { if (adding) setTimeout(() => titleRef.current?.focus(), 50); }, [adding]);

  // KEY FIX: pass virtualCardIds when this is a virtual group column
  const tasks = getFilteredCards(column.id, virtualCardIds);

  const handleAdd = async () => {
    if (!title.trim()) return;
    // For virtual groups we don't know which real board to add to — disable
    if (isVirtual) { toast.error('Switch to Board view to add cards'); return; }
    setSaving(true);
    try {
      const payload: any = {
        title:         title.trim(),
        board_id:      column.id,
        card_priority: 'low',
        card_status:   'todo',
      };
      if (description.trim()) payload.description = description.trim();
      if (dueDate)            payload.due_to      = new Date(dueDate).toISOString();
      const card    = await cardsApi.create(payload);
      const newTask = mapApiCard(card);
      const col     = data.columns[column.id];
      setData({
        ...data,
        cards:   { ...data.cards, [newTask.id]: newTask },
        columns: { ...data.columns, [column.id]: { ...col, cardIds: [...col.cardIds, newTask.id] } },
      });
      openTask(newTask);
    } catch { toast.error('Failed to create card'); }
    finally { setSaving(false); setTitle(''); setDescription(''); setDueDate(''); setAdding(false); }
  };

  const handleRenameColumn = async () => {
    if (!colName.trim() || colName === column.title) { setEditMode(false); return; }
    try {
      await boardsApi.update(column.id, { name: colName.trim() });
      const d = useKanbanStore.getState().data;
      setData({ ...d, columns: { ...d.columns, [column.id]: { ...d.columns[column.id], title: colName.trim() } } });
      toast.success('Column renamed');
    } catch { toast.error('Failed to rename'); setColName(column.title); }
    setEditMode(false); setMenuOpen(false);
  };

  const handleDeleteColumn = async () => {
    if (!confirm(`Delete column "${column.title}"? Cards will be removed.`)) return;
    try { await boardsApi.archive(column.id); onReload(); toast.success('Column deleted'); }
    catch { toast.error('Failed to delete column'); }
    setMenuOpen(false);
  };

  return (
    <div className="flex flex-col w-[280px] shrink-0">
      {/* Header */}
      <div className="flex items-center gap-2 mb-3 px-1">
        <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: column.color }} />
        {editMode && !isVirtual ? (
          <input autoFocus value={colName} onChange={e => setColName(e.target.value)}
            onKeyDown={e => { if (e.key === 'Enter') handleRenameColumn(); if (e.key === 'Escape') { setEditMode(false); setColName(column.title); } }}
            className="flex-1 text-xs font-bold text-slate-700 bg-white border-b border-primary focus:outline-none uppercase tracking-widest" />
        ) : (
          <h3 className="text-xs font-bold text-slate-600 flex-1 uppercase tracking-widest truncate">{column.title}</h3>
        )}
        <span className="bg-slate-100 text-slate-500 text-[10px] font-bold px-1.5 py-0.5 rounded-full min-w-[20px] text-center shrink-0">
          {tasks.length}
        </span>

        {/* Only show add/menu on real columns */}
        {!isVirtual && (
          <>
            <button onClick={() => setAdding(true)}
              className="w-6 h-6 flex items-center justify-center rounded-lg text-slate-400 hover:bg-slate-200 hover:text-slate-700 transition-colors">
              <Plus size={13} />
            </button>
            <div className="relative" ref={menuRef}>
              <button onClick={() => setMenuOpen(p => !p)}
                className="w-6 h-6 flex items-center justify-center rounded-lg text-slate-400 hover:bg-slate-200 transition-colors">
                <MoreHorizontal size={13} />
              </button>
              {menuOpen && (
                <div className="absolute right-0 top-full mt-1 bg-white border border-slate-100 rounded-xl shadow-lg z-30 w-44 overflow-hidden">
                  <div className="flex items-center justify-between px-3 py-2 border-b border-slate-100">
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Column</span>
                    <button onClick={() => setMenuOpen(false)} className="text-slate-300 hover:text-slate-500"><X size={11} /></button>
                  </div>
                  <button onClick={() => { setEditMode(true); setMenuOpen(false); }}
                    className="w-full flex items-center gap-2 px-3 py-2.5 text-xs font-semibold text-slate-600 hover:bg-slate-50 transition-colors">
                    <Edit3 size={12} /> Rename
                  </button>
                  <div className="h-px bg-slate-100 mx-2" />
                  <button onClick={handleDeleteColumn}
                    className="w-full flex items-center gap-2 px-3 py-2.5 text-xs font-semibold text-red-500 hover:bg-red-50 transition-colors">
                    <Trash2 size={12} /> Delete Column
                  </button>
                </div>
              )}
            </div>
          </>
        )}
      </div>

      <Droppable droppableId={column.id} isDropDisabled={!!isVirtual}>
        {(provided, snapshot) => (
          <div
            ref={provided.innerRef}
            {...provided.droppableProps}
            style={{ backgroundColor: snapshot.isDraggingOver ? undefined : bgColor }}
            className={cn(
              'flex-1 min-h-[60px] rounded-xl p-2 transition-colors',
              snapshot.isDraggingOver ? 'bg-primary/8 ring-1 ring-primary/25' : '',
            )}
          >
            {loading
              ? [1, 2].map(i => <CardSkeleton key={i} />)
              : tasks.map((task, i) => (
                  <TaskCard key={task.id} task={task} index={i} onClick={() => openTask(task)} />
                ))}
            {provided.placeholder}

            {/* Add card form — only for real columns */}
            {adding && !isVirtual && (
              <div className="bg-white rounded-xl p-3 border border-primary/30 shadow-sm mb-2 space-y-2">
                <input
                  ref={titleRef}
                  value={title}
                  onChange={e => setTitle(e.target.value)}
                  onKeyDown={e => {
                    if (e.key === 'Enter' && !e.shiftKey) handleAdd();
                    if (e.key === 'Escape') { setAdding(false); setTitle(''); setDescription(''); setDueDate(''); }
                  }}
                  placeholder="Card name..."
                  className="w-full text-sm font-semibold text-slate-700 placeholder:text-slate-400 focus:outline-none border-b border-slate-100 pb-1.5" />

                <textarea
                  value={description}
                  onChange={e => setDescription(e.target.value)}
                  placeholder="Description (optional)..."
                  rows={2}
                  className="w-full text-xs text-slate-600 placeholder:text-slate-400 focus:outline-none resize-none bg-slate-50 rounded-lg px-2 py-1.5 border border-slate-100" />

                <div className="flex items-center gap-1.5">
                  <Calendar size={12} className="text-slate-400 shrink-0" />
                  <input
                    type="date"
                    value={dueDate}
                    onChange={e => setDueDate(e.target.value)}
                    className="flex-1 text-xs text-slate-600 focus:outline-none bg-transparent border-b border-slate-100 pb-0.5" />
                </div>

                <div className="flex gap-1.5 pt-1">
                  <button onClick={handleAdd} disabled={saving || !title.trim()}
                    className="flex items-center gap-1 px-2.5 py-1 bg-primary text-white text-xs rounded-lg hover:bg-primary/90 transition-colors disabled:opacity-60">
                    <Check size={11} /> {saving ? '...' : 'Add'}
                  </button>
                  <button onClick={() => { setAdding(false); setTitle(''); setDescription(''); setDueDate(''); }}
                    className="flex items-center gap-1 px-2.5 py-1 bg-slate-100 text-slate-600 text-xs rounded-lg hover:bg-slate-200 transition-colors">
                    <X size={11} /> Cancel
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </Droppable>
    </div>
  );
};

export default KanbanColumn;
