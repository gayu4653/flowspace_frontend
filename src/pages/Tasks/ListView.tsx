import React, { useState, useRef, useEffect } from 'react';
import { DragDropContext, Droppable, Draggable, type DropResult } from '@hello-pangea/dnd';
import { GripVertical, ChevronDown, X, Calendar, Edit3, Check } from 'lucide-react';
import useKanbanStore from '../../store/kanbanStore';
import TasksHeader from '../../components/tasks/TasksHeader';
import TaskDetailPanel from '../../components/tasks/TaskDetailPanel';
import { Badge } from '../../components/ui/Badge';
import { AvatarGroup } from '../../components/ui/Avatar';
import { RowSkeleton } from '../../components/ui/Skeleton';
import { cardsApi, boardsApi } from '../../api';
import { cn } from '../../utils/cn';
import useWorkspaceStore from '../../store/workspaceStore';
import { mapApiCard } from './BoardView';
import type { KanbanData } from '../../types';
import toast from 'react-hot-toast';

/* ── Inline due-date editor ────────────────────────────────────────────── */
const DueDateCell: React.FC<{ taskId: string; dueEnd?: string; cardId?: string; onReload: () => void }> = ({ taskId, dueEnd, cardId, onReload }) => {
  const { updateTask } = useKanbanStore();
  const [editing, setEditing] = useState(false);
  const [val,     setVal]     = useState(dueEnd ?? '');
  const isOverdue = dueEnd && new Date(dueEnd) < new Date();

  const save = async () => {
    const isoDate = val ? new Date(val).toISOString() : undefined;
    const display = val ? new Date(val).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : '';
    updateTask(taskId, { dueEnd: val || undefined, date: display });
    if (cardId) {
      try { await cardsApi.update(cardId, { due_to: isoDate } as any); onReload(); }
      catch { toast.error('Failed to update due date'); }
    }
    setEditing(false);
  };

  if (editing) return (
    <div className="flex items-center gap-1" onClick={e => e.stopPropagation()}>
      <input type="date" value={val} onChange={e => setVal(e.target.value)}
        onKeyDown={e => { if (e.key === 'Enter') save(); if (e.key === 'Escape') setEditing(false); }}
        className="text-xs border border-primary/30 rounded-lg px-1.5 py-0.5 focus:outline-none w-32" autoFocus />
      <button onClick={save} className="w-5 h-5 flex items-center justify-center rounded bg-primary text-white"><Check size={9} /></button>
      <button onClick={() => setEditing(false)} className="w-5 h-5 flex items-center justify-center rounded bg-slate-100 text-slate-600"><X size={9} /></button>
    </div>
  );

  return (
    <button onClick={e => { e.stopPropagation(); setVal(dueEnd ?? ''); setEditing(true); }}
      className={cn('flex items-center gap-1 text-xs font-medium hover:text-primary transition-colors group/due',
        isOverdue ? 'text-red-500' : 'text-slate-500')}>
      <Calendar size={11} />
      {dueEnd
        ? new Date(dueEnd).toLocaleDateString('en-GB', { day: '2-digit', month: 'short' })
        : <span className="text-slate-400 italic">Set date</span>}
      <Edit3 size={9} className="opacity-0 group-hover/due:opacity-60 transition-opacity" />
    </button>
  );
};

/* ── Board / Status cell — board name acts as status ───────────────────── */
const BoardCell: React.FC<{ taskId: string; boardId?: string; cardId?: string; onReload: () => void }> = ({ taskId, boardId, cardId, onReload }) => {
  const { data, updateTask } = useKanbanStore();
  const [open, setOpen] = useState(false);
  const [pos,  setPos]  = useState({ top: 0, left: 0 });
  const btnRef  = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const h = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node) &&
          btnRef.current  && !btnRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', h);
    return () => document.removeEventListener('mousedown', h);
  }, [open]);

  const col = boardId ? data.columns[boardId] : null;

  const handleMove = async (newBoardId: string) => {
    // Optimistic update
    updateTask(taskId, { board_id: newBoardId });
    // Sync columns
    const d = useKanbanStore.getState().data;
    const oldCol = boardId ? d.columns[boardId] : null;
    const newCol = d.columns[newBoardId];
    if (oldCol && newCol) {
      useKanbanStore.getState().setData({
        ...d,
        columns: {
          ...d.columns,
          [boardId!]:   { ...oldCol, cardIds: oldCol.cardIds.filter(id => id !== taskId) },
          [newBoardId]: { ...newCol, cardIds: [...newCol.cardIds, taskId] },
        },
      });
    }
    if (cardId) {
      try { await cardsApi.update(cardId, { board_id: newBoardId }); onReload(); }
      catch { toast.error('Failed to move card'); }
    }
    setOpen(false);
  };

  return (
    <div className="relative">
      <button ref={btnRef} onClick={e => {
        e.stopPropagation();
        const r = btnRef.current!.getBoundingClientRect();
        setPos({ top: r.bottom + 4, left: r.left });
        setOpen(p => !p);
      }} className="flex items-center gap-1 hover:opacity-80 transition-opacity">
        {col ? (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold"
            style={{ backgroundColor: `${col.color}20`, color: col.color }}>
            <span className="w-1.5 h-1.5 rounded-full shrink-0" style={{ backgroundColor: col.color }} />
            {col.title}
          </span>
        ) : <span className="text-xs text-slate-400">—</span>}
        <ChevronDown size={11} className="text-slate-400" />
      </button>

      {open && (
        <div ref={menuRef}
          style={{ position: 'fixed', top: pos.top, left: pos.left, zIndex: 9999 }}
          className="bg-white border border-slate-100 rounded-xl shadow-xl w-48 overflow-hidden">
          <div className="flex items-center justify-between px-3 py-2 border-b border-slate-100">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Move to Board</span>
            <button onClick={() => setOpen(false)} className="text-slate-300 hover:text-slate-500"><X size={11} /></button>
          </div>
          {data.columnOrder.map(id => {
            const c = data.columns[id];
            if (!c) return null;
            return (
              <button key={id} onClick={() => handleMove(id)}
                className={cn('w-full flex items-center gap-2 px-3 py-2.5 hover:bg-slate-50 transition-colors', boardId === id && 'bg-primary/5')}>
                <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: c.color }} />
                <span className="text-xs font-semibold text-slate-700 flex-1 text-left">{c.title}</span>
                {boardId === id && <Check size={11} className="text-primary shrink-0" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};

/* ── ListView ───────────────────────────────────────────────────────────── */
const ListView: React.FC = () => {
  const { data, openTask, loading, setData } = useKanbanStore();
  const { workspaceId } = useWorkspaceStore();
  const allTasks = Object.values(data.cards).filter(t => !t.archived);

  const loadData = async () => {
    try {
      const COLORS = ['#7c3aed', '#3b82f6', '#10b981', '#f59e0b', '#ef4444'];
      const [boards, cards] = await Promise.all([
        boardsApi.getAll(workspaceId ?? undefined),
        cardsApi.getAll(workspaceId ? { workspace_id: workspaceId } : {}),
      ]);
      if (!boards.length) return;
      const newData: KanbanData = { cards: {}, columns: {}, columnOrder: [] };
      boards.forEach((b, i) => {
        newData.columns[b._id] = { id: b._id, title: b.name, color: b.color || COLORS[i % COLORS.length], cardIds: [] };
        newData.columnOrder.push(b._id);
      });
      cards.filter(c => c.status !== 'delete').forEach(c => {
        const t = mapApiCard(c);
        newData.cards[t.id] = t;
        const col = newData.columns[c.board_id];
        if (col && !col.cardIds.includes(t.id)) col.cardIds.push(t.id);
      });
      setData(newData);
    } catch { /* silent */ }
  };

  useEffect(() => { loadData(); }, [workspaceId]);

  const onDragEnd = (_result: DropResult) => { /* cosmetic only in list view */ };

  return (
    <div className="flex flex-col h-full overflow-hidden bg-white">
      <TasksHeader onReload={loadData} />
      <div className="flex-1 overflow-y-auto p-5 bg-slate-50/70">
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm">
          {/* Table header */}
          <div className="grid grid-cols-[24px_2.5fr_1fr_1fr_1fr_1.5fr_40px] gap-3 px-4 py-3 bg-slate-50 border-b border-slate-100 text-[10px] font-bold text-slate-400 uppercase tracking-wider rounded-t-2xl">
            <span /><span>Task Name</span><span>Assignee</span><span>Due Date</span><span>Priority</span><span>Board / Status</span><span />
          </div>

          <DragDropContext onDragEnd={onDragEnd}>
            <Droppable droppableId="list-view">
              {(provided) => (
                <div ref={provided.innerRef} {...provided.droppableProps}>
                  {loading
                    ? [1, 2, 3, 4].map(i => <RowSkeleton key={i} />)
                    : allTasks.map((task, index) => (
                      <Draggable key={task.id} draggableId={`list-${task.id}`} index={index}>
                        {(drag, snap) => (
                          <div ref={drag.innerRef} {...drag.draggableProps} style={drag.draggableProps.style}
                            className={cn(
                              'grid grid-cols-[24px_2.5fr_1fr_1fr_1fr_1.5fr_40px] gap-3 px-4 py-3.5 border-b border-slate-50 items-center group transition-colors',
                              snap.isDragging ? 'bg-primary/5 shadow-lg rounded-xl' : 'hover:bg-slate-50',
                            )}>
                            <div {...drag.dragHandleProps} className="flex items-center justify-center text-slate-300 opacity-0 group-hover:opacity-100 transition-opacity cursor-grab">
                              <GripVertical size={14} />
                            </div>

                            {/* Task name + description */}
                            <div className="flex items-center gap-3 min-w-0 cursor-pointer" onClick={() => openTask(task)}>
                              <div className="w-8 h-8 rounded-xl flex items-center justify-center shrink-0"
                                style={{ backgroundColor: `${data.columns[task.board_id ?? '']?.color ?? '#7c3aed'}18` }}>
                                <span className="text-xs font-bold" style={{ color: data.columns[task.board_id ?? '']?.color ?? '#7c3aed' }}>
                                  {task.title[0]?.toUpperCase()}
                                </span>
                              </div>
                              <div className="min-w-0">
                                <p className="text-sm font-semibold text-slate-800 truncate">{task.title}</p>
                                {task.description && <p className="text-xs text-slate-400 truncate">{task.description}</p>}
                              </div>
                            </div>

                            {/* Assignee */}
                            <div onClick={() => openTask(task)} className="cursor-pointer">
                              <AvatarGroup images={task.assignees} names={task.assignerObjects?.map(a => a.name) ?? []} limit={3} size="xs" />
                            </div>

                            {/* Due date — editable inline */}
                            <DueDateCell taskId={task.id} dueEnd={task.dueEnd} cardId={task._id} onReload={loadData} />

                            {/* Priority */}
                            <div onClick={() => openTask(task)} className="cursor-pointer">
                              <Badge label={task.priority} type="priority" />
                            </div>

                            {/* Board / Status — board name IS the status */}
                            <BoardCell taskId={task.id} boardId={task.board_id} cardId={task._id} onReload={loadData} />

                            <div />
                          </div>
                        )}
                      </Draggable>
                    ))}
                  {provided.placeholder}
                  {!loading && allTasks.length === 0 && (
                    <div className="py-16 text-center text-sm text-slate-400">
                      No tasks yet — create one from the Board view.
                    </div>
                  )}
                </div>
              )}
            </Droppable>
          </DragDropContext>
        </div>
      </div>
      <TaskDetailPanel onReload={loadData} />
    </div>
  );
};

export default ListView;
