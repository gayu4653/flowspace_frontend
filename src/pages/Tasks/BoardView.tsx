import React, { useEffect, useState, useCallback } from 'react';
import { DragDropContext, type DropResult } from '@hello-pangea/dnd';
import { Plus, X, Check } from 'lucide-react';
import useKanbanStore from '../../store/kanbanStore';
import KanbanColumn from '../../components/tasks/KanbanColumn';
import TaskDetailPanel from '../../components/tasks/TaskDetailPanel';
import TasksHeader from '../../components/tasks/TasksHeader';
import { cardsApi, boardsApi } from '../../api';
import type { ApiCard, ApiUser, ApiTag, ApiAttachment } from '../../api/types';
import useWorkspaceStore from '../../store/workspaceStore';
import type { Task, KanbanData, FileAttachment } from '../../types';

const COLUMN_COLORS = ['#7c3aed', '#3b82f6', '#10b981', '#f59e0b', '#ef4444'];
const BASE_URL = import.meta.env.VITE_API_BASE_URL ?? '';

function hexToRgba(hex: string, alpha: number): string {
  const r = parseInt(hex.slice(1,3),16), g = parseInt(hex.slice(3,5),16), b = parseInt(hex.slice(5,7),16);
  return `rgba(${r},${g},${b},${alpha})`;
}

export const mapApiCard = (c: ApiCard): Task => {
  const assignerObjects = (c.assigners ?? []).filter(a => typeof a === 'object').map(a => a as ApiUser);
  const tagObjects      = (c.tags      ?? []).filter(t => typeof t === 'object').map(t => t as ApiTag);
  const attObjs: FileAttachment[] = (c.attachments ?? []).map((att: ApiAttachment) => ({
    _id:         att._id,
    name:        att.name,
    file_url:    att.file_url,
    filename:    att.filename,
    file_type:   att.file_type,
    file_size:   att.file_size,
    size:        att.file_size,
    document_id: typeof att.document_id === 'object' ? (att.document_id as any)?._id : att.document_id,
  }));

  return {
    id:          c._id,
    _id:         c._id,
    board_id:    c.board_id,
    title:       c.title,
    description: c.description ?? '',
    status:      (c.card_status as any) ?? 'todo',
    priority:    (c.card_priority === 'high' ? 'High' : c.card_priority === 'medium' ? 'Medium' : 'Low') as any,
    date:        c.due_to ? new Date(c.due_to).toLocaleDateString('en-GB', { day:'2-digit', month:'short', year:'numeric' }) : '',
    dueStart:    c.due_from ? new Date(c.due_from).toISOString().split('T')[0] : undefined,
    dueEnd:      c.due_to   ? new Date(c.due_to).toISOString().split('T')[0]   : undefined,
    comments:    c.comments?.length ?? 0,
    links:       0,
    subtasks:    '0/0',
    attachments: attObjs,
    assignees:   assignerObjects.map(a => a.profile_photo ?? '').filter(Boolean),
    assignerObjects: assignerObjects.map(a => ({ _id: a._id, name: a.name, profile_photo: a.profile_photo })),
    tags:        tagObjects.map(t => t.tag_name),
    tagObjects:  tagObjects.map(t => ({ _id: t._id, tag_name: t.tag_name, color: t.color })),
    archived:    c.status === 'archive',
    bookmarked:  c.bookmarked ?? false,
    createdAt:   c.createdAt,
    tabs: {
      Activity: assignerObjects.map((a, i) => ({
        id: `a-${i}`, user: a.name, action: 'is assigned to this task',
        time: c.createdAt ? new Date(c.createdAt).toLocaleDateString('en-US', { month:'short', day:'numeric' }) : '',
        avatar: a.profile_photo ? (a.profile_photo.startsWith('http') ? a.profile_photo : `${BASE_URL}${a.profile_photo}`) : null,
        status: c.card_status ?? 'todo',
      })),
      'My Work': [{ id: 0, title: c.title, status: c.card_status ?? 'todo', due: c.due_to ? new Date(c.due_to).toLocaleDateString('en-US', { month:'short', day:'numeric' }) : 'No due date' }],
      Assigned:  assignerObjects.map((a, i) => ({ id: i, user: a.name, task: c.title, status: c.card_status ?? 'todo', avatar: a.profile_photo ?? null })),
      Comments:  (c.comments ?? []).map((cm, i) => {
        const u = typeof cm.user_id === 'object' ? cm.user_id as ApiUser : null;
        return { id: cm._id ?? i, user: u?.name ?? 'User', text: cm.text, time: new Date(cm.createdAt).toLocaleTimeString('en-US', { hour:'2-digit', minute:'2-digit' }), avatar: u?.profile_photo ?? null };
      }),
    },
  };
};

const BoardView: React.FC = () => {
  const { data, setData, moveCard, addColumn, getGroupedColumns } = useKanbanStore();
  const { workspaceId } = useWorkspaceStore();

  // Subscribe to filters.groupBy directly so any change triggers a re-render
  const groupBy = useKanbanStore(s => s.filters.groupBy);
  const filters = useKanbanStore(s => s.filters);

  const [loading,   setLoading]   = useState(false);
  const [addingCol, setAddingCol] = useState(false);
  const [colTitle,  setColTitle]  = useState('');
  const [colColor,  setColColor]  = useState(COLUMN_COLORS[0]);

  // Re-compute columns on every render — they depend on data + filters (both subscribed above)
  const columns = getGroupedColumns();

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [boards, cards] = await Promise.all([
        boardsApi.getAll(workspaceId ?? undefined),
        cardsApi.getAll(workspaceId ? { workspace_id: workspaceId } : {}),
      ]);
      if (!boards.length) { setLoading(false); return; }
      const newData: KanbanData = { cards: {}, columns: {}, columnOrder: [] };
      boards.forEach((b, i) => {
        newData.columns[b._id] = {
          id: b._id, title: b.name,
          color: b.color || COLUMN_COLORS[i % COLUMN_COLORS.length],
          cardIds: [],
        };
        newData.columnOrder.push(b._id);
      });
      cards.filter(c => c.status !== 'delete').forEach(c => {
        const task = mapApiCard(c);
        newData.cards[task.id] = task;
        const col = newData.columns[c.board_id];
        if (col && !col.cardIds.includes(task.id)) col.cardIds.push(task.id);
      });
      setData(newData);
    } catch { /* silent */ }
    finally { setLoading(false); }
  }, [workspaceId]);

  useEffect(() => { loadData(); }, [workspaceId]);

  const onDragEnd = async (result: DropResult) => {
    const { source, destination, draggableId } = result;
    if (!destination) return;
    if (source.droppableId === destination.droppableId && source.index === destination.index) return;
    // Disallow DnD on virtual group columns
    if (!data.columns[source.droppableId] || !data.columns[destination.droppableId]) return;
    moveCard(source.droppableId, destination.droppableId, source.index, destination.index, draggableId);
    const card = data.cards[draggableId];
    if (card?._id && source.droppableId !== destination.droppableId) {
      try { await cardsApi.update(card._id, { board_id: destination.droppableId }); } catch {}
    }
  };

  const handleAddColumn = async () => {
    if (!colTitle.trim()) return;
    try {
      const board = await boardsApi.create({ name: colTitle.trim(), color: colColor, workspace_id: workspaceId ?? undefined });
      const d = useKanbanStore.getState().data;
      const updated = { ...d };
      updated.columns[board._id] = { id: board._id, title: board.name, color: board.color, cardIds: [] };
      if (!updated.columnOrder.includes(board._id)) updated.columnOrder = [...updated.columnOrder, board._id];
      setData(updated);
    } catch { addColumn(colTitle.trim(), colColor); }
    setColTitle(''); setAddingCol(false);
  };

  return (
    <div className="flex flex-col h-full overflow-hidden bg-white">
      <TasksHeader onReload={loadData} />
      <div className="flex-1 overflow-x-auto overflow-y-hidden bg-slate-50/70">
        <DragDropContext onDragEnd={onDragEnd}>
          <div className="flex gap-4 p-5 h-full min-h-0">
            {columns.map(col => (
              <KanbanColumn
                key={col.id}
                column={{ id: col.id, title: col.title, color: col.color, cardIds: col.cardIds }}
                loading={loading}
                bgColor={hexToRgba(col.color.startsWith('#') ? col.color : '#7c3aed', 0.04)}
                onReload={loadData}
                virtualCardIds={(col as any).isVirtual ? col.cardIds : undefined}
                isVirtual={!!(col as any).isVirtual}
              />
            ))}

            {/* Add column — only in board view */}
            {groupBy === 'board' && (
              <div className="w-[280px] shrink-0">
                {addingCol ? (
                  <div className="bg-white rounded-xl p-3 border border-primary/30 shadow-sm">
                    <input autoFocus value={colTitle} onChange={e => setColTitle(e.target.value)}
                      onKeyDown={e => {
                        if (e.key === 'Enter') handleAddColumn();
                        if (e.key === 'Escape') { setAddingCol(false); setColTitle(''); }
                      }}
                      placeholder="Status / column name..."
                      className="w-full text-sm text-slate-700 placeholder:text-slate-400 focus:outline-none mb-2 border-b border-slate-200 pb-1" />
                    <div className="flex gap-1.5 mb-2">
                      {COLUMN_COLORS.map(c => (
                        <button key={c} onClick={() => setColColor(c)}
                          className={`w-5 h-5 rounded-full border-2 transition-transform hover:scale-110 ${colColor === c ? 'border-slate-700 scale-110' : 'border-transparent'}`}
                          style={{ background: c }} />
                      ))}
                    </div>
                    <div className="flex gap-1.5">
                      <button onClick={handleAddColumn} className="flex items-center gap-1 px-2.5 py-1 bg-primary text-white text-xs rounded-lg hover:bg-primary/90">
                        <Check size={11} /> Add
                      </button>
                      <button onClick={() => { setAddingCol(false); setColTitle(''); }} className="flex items-center gap-1 px-2.5 py-1 bg-slate-100 text-slate-600 text-xs rounded-lg hover:bg-slate-200">
                        <X size={11} /> Cancel
                      </button>
                    </div>
                  </div>
                ) : (
                  <button onClick={() => setAddingCol(true)}
                    className="w-full flex items-center gap-2 px-4 py-3 rounded-xl border-2 border-dashed border-slate-200 text-slate-400 text-xs font-semibold hover:border-primary hover:text-primary transition-colors">
                    <Plus size={15} /> Add Status Column
                  </button>
                )}
              </div>
            )}
          </div>
        </DragDropContext>
      </div>
      <TaskDetailPanel onReload={loadData} />
    </div>
  );
};

export default BoardView;
