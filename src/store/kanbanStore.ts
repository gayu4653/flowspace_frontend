import { create } from 'zustand';
import type { KanbanData, Task, BoardFilters, TaskStatus } from '../types';
import { cardsApi } from '../api';

// Virtual group column — not stored in data.columns, computed on the fly
export interface GroupedColumn {
  id:       string;
  title:    string;
  color:    string;
  cardIds:  string[];
  isVirtual?: boolean; // true for priority/status groups
}

interface KanbanStore {
  data:         KanbanData;
  selectedTask: Task | null;
  isModalOpen:  boolean;
  loading:      boolean;
  filters:      BoardFilters;
  setData:           (data: KanbanData) => void;
  setLoading:        (v: boolean) => void;
  openTask:          (task: Task) => void;
  closeTask:         () => void;
  addColumn:         (title: string, color: string) => void;
  moveCard:          (srcCol: string, dstCol: string, srcIdx: number, dstIdx: number, cardId: string) => void;
  updateTask:        (taskId: string, updates: Partial<Task>) => void;
  refreshTask:       (taskId: string) => Promise<void>;
  deleteTask:        (taskId: string) => void;
  archiveTask:       (taskId: string) => void;
  bookmarkTask:      (taskId: string) => void;
  addComment:        (taskId: string, comment: import('../types').CommentItem) => void;
  setFilter:         (f: Partial<BoardFilters>) => void;
  // Returns cards for a column, handles both real and virtual group IDs
  getFilteredCards:  (columnId: string, virtualCardIds?: string[]) => Task[];
  getGroupedColumns: () => GroupedColumn[];
}

const DEFAULT_FILTERS: BoardFilters = {
  search: '', priority: 'All', status: '', sortField: 'date', sortDir: 'asc', groupBy: 'board',
};

const PRIO_RANK: Record<string, number> = { high: 3, medium: 2, low: 1, High: 3, Medium: 2, Low: 1 };

const sortCards = (cards: Task[], sortField: string, sortDir: 'asc' | 'desc'): Task[] =>
  [...cards].sort((a, b) => {
    if (sortField === 'priority') { const d = (PRIO_RANK[a.priority] ?? 0) - (PRIO_RANK[b.priority] ?? 0); return sortDir === 'asc' ? d : -d; }
    if (sortField === 'title')    { const d = a.title.localeCompare(b.title); return sortDir === 'asc' ? d : -d; }
    if (sortField === 'date')     { const da = a.dueEnd ? new Date(a.dueEnd).getTime() : 0; const db = b.dueEnd ? new Date(b.dueEnd).getTime() : 0; return sortDir === 'asc' ? da - db : db - da; }
    return 0;
  });

const useKanbanStore = create<KanbanStore>()((set, get) => ({
  data:         { cards: {}, columns: {}, columnOrder: [] },
  selectedTask: null,
  isModalOpen:  false,
  loading:      false,
  filters:      DEFAULT_FILTERS,

  setData:    (data)    => set({ data }),
  setLoading: (loading) => set({ loading }),
  openTask:   (task)    => set({ selectedTask: task, isModalOpen: true }),
  closeTask:  ()        => set({ selectedTask: null, isModalOpen: false }),
  setFilter:  (f)       => set((s) => ({ filters: { ...s.filters, ...f } })),

  // Works for both real column IDs and virtual group IDs.
  // Pass virtualCardIds when the column is a virtual group (priority/status).
  getFilteredCards: (columnId, virtualCardIds) => {
    const { data, filters } = get();

    // For virtual groups, use the provided cardIds list
    // For real columns, read from data.columns
    let cards: Task[];
    if (virtualCardIds !== undefined) {
      cards = virtualCardIds.map(id => data.cards[id]).filter(Boolean).filter(c => !c.archived);
    } else {
      const col = data.columns[columnId];
      if (!col) return [];
      cards = col.cardIds.map(id => data.cards[id]).filter(Boolean).filter(c => !c.archived);
    }

    if (filters.search)             cards = cards.filter(c => c.title.toLowerCase().includes(filters.search.toLowerCase()));
    if (filters.priority !== 'All') cards = cards.filter(c => c.priority.toLowerCase() === filters.priority.toLowerCase());
    return sortCards(cards, filters.sortField, filters.sortDir);
  },

  getGroupedColumns: (): GroupedColumn[] => {
    const { data, filters } = get();
    const groupBy = filters.groupBy ?? 'board';

    // ── Board grouping (default) ───────────────────────────────────────────
    if (groupBy === 'board') {
      return data.columnOrder
        .map(id => data.columns[id])
        .filter(Boolean)
        .map(col => ({ id: col.id, title: col.title, color: col.color, cardIds: col.cardIds, isVirtual: false }));
    }

    // ── Priority grouping ─────────────────────────────────────────────────
    if (groupBy === 'priority') {
      const groups: GroupedColumn[] = [
        { id: 'g-high',   title: 'High Priority',   color: '#ef4444', cardIds: [], isVirtual: true },
        { id: 'g-medium', title: 'Medium Priority',  color: '#f59e0b', cardIds: [], isVirtual: true },
        { id: 'g-low',    title: 'Low Priority',     color: '#3b82f6', cardIds: [], isVirtual: true },
      ];
      Object.values(data.cards)
        .filter(c => !c.archived)
        .forEach(card => {
          const key = `g-${card.priority.toLowerCase()}`;
          const g = groups.find(x => x.id === key);
          if (g) g.cardIds.push(card.id);
        });
      return groups;
    }

    // Default fallback
    return data.columnOrder.map(id => data.columns[id]).filter(Boolean)
      .map(col => ({ id: col.id, title: col.title, color: col.color, cardIds: col.cardIds, isVirtual: false }));
  },

  addColumn: (title, color) => {
    const { data } = get();
    const id = `column-${Date.now()}`;
    set({
      data: {
        ...data,
        columns:     { ...data.columns, [id]: { id, title, color, cardIds: [] } },
        columnOrder: [...data.columnOrder, id],
      },
    });
  },

  moveCard: (srcCol, dstCol, srcIdx, dstIdx, cardId) => {
    const { data } = get();

    // For virtual groups, only reorder within the same group (no cross-group DnD)
    const src = data.columns[srcCol];
    const dst = data.columns[dstCol];
    if (!src || !dst) return; // virtual group columns don't exist in data.columns — skip DnD

    const srcIds = [...src.cardIds];
    srcIds.splice(srcIdx, 1);
    if (srcCol === dstCol) {
      srcIds.splice(dstIdx, 0, cardId);
      set({ data: { ...data, columns: { ...data.columns, [srcCol]: { ...src, cardIds: srcIds } } } });
    } else {
      const dstIds = [...dst.cardIds];
      dstIds.splice(dstIdx, 0, cardId);
      const updatedCard = { ...data.cards[cardId], board_id: dstCol };
      set({
        data: {
          ...data,
          cards:   { ...data.cards, [cardId]: updatedCard },
          columns: { ...data.columns, [srcCol]: { ...src, cardIds: srcIds }, [dstCol]: { ...dst, cardIds: dstIds } },
        },
      });
    }
  },

  updateTask: (taskId, updates) => {
    const { data, selectedTask } = get();
    const existing = data.cards[taskId];
    if (!existing) return;
    const updated = { ...existing, ...updates };
    set({
      data:         { ...data, cards: { ...data.cards, [taskId]: updated } },
      selectedTask: selectedTask?.id === taskId ? { ...selectedTask, ...updates } : selectedTask,
    });
    if (existing._id) {
      const apiUpdates: any = {};
      if (updates.title       !== undefined) apiUpdates.title         = updates.title;
      if (updates.description !== undefined) apiUpdates.description   = updates.description;
      if (updates.dueEnd      !== undefined) apiUpdates.due_to        = updates.dueEnd || null;
      if (updates.dueStart    !== undefined) apiUpdates.due_from      = updates.dueStart || null;
      if (updates.priority    !== undefined) apiUpdates.card_priority = updates.priority.toLowerCase();
      if (updates.bookmarked  !== undefined) { cardsApi.toggleBookmark(existing._id).catch(() => {}); return; }
      if (Object.keys(apiUpdates).length)    cardsApi.update(existing._id, apiUpdates).catch(() => {});
    }
  },

  refreshTask: async (taskId) => {
    const { data, selectedTask } = get();
    const card = data.cards[taskId];
    if (!card?._id) return;
    try {
      const fresh = await cardsApi.getById(card._id);
      const BASE  = (import.meta as any).env?.VITE_API_BASE_URL ?? '';
      const assignerObjects = (fresh.assigners ?? []).filter(a => typeof a === 'object').map(a => a as any);
      const tagObjects      = (fresh.tags      ?? []).filter(t => typeof t === 'object').map(t => t as any);
      const attObjs         = (fresh.attachments ?? []).map((att: any) => ({
        _id: att._id, name: att.name, file_url: att.file_url,
        filename: att.filename, file_type: att.file_type, file_size: att.file_size,
        document_id: typeof att.document_id === 'object' ? att.document_id?._id : att.document_id,
        size: att.file_size,
      }));
      const updated: Task = {
        ...card,
        title:           fresh.title,
        description:     fresh.description ?? '',
        dueStart:        fresh.due_from ? new Date(fresh.due_from).toISOString().split('T')[0] : undefined,
        dueEnd:          fresh.due_to   ? new Date(fresh.due_to).toISOString().split('T')[0]   : undefined,
        date:            fresh.due_to   ? new Date(fresh.due_to).toLocaleDateString('en-GB', { day:'2-digit', month:'short', year:'numeric' }) : '',
        bookmarked:      fresh.bookmarked ?? false,
        comments:        fresh.comments?.length ?? 0,
        attachments:     attObjs,
        assignerObjects: assignerObjects.map((a: any) => ({ _id: a._id, name: a.name, profile_photo: a.profile_photo })),
        tagObjects:      tagObjects.map((t: any) => ({ _id: t._id, tag_name: t.tag_name, color: t.color })),
        tags:            tagObjects.map((t: any) => t.tag_name),
        tabs: {
          ...card.tabs,
          Activity: assignerObjects.map((a: any, i: number) => ({
            id: `a-${i}`, user: a.name, action: 'is assigned to this task',
            time: fresh.createdAt ? new Date(fresh.createdAt).toLocaleDateString('en-US', { month:'short', day:'numeric' }) : '',
            avatar: a.profile_photo ? (a.profile_photo.startsWith('http') ? a.profile_photo : `${BASE}${a.profile_photo}`) : null,
            status: fresh.card_status ?? 'todo',
          })),
          'My Work': [{ id: 0, title: fresh.title, status: fresh.card_status ?? 'todo', due: fresh.due_to ? new Date(fresh.due_to).toLocaleDateString('en-US', { month:'short', day:'numeric' }) : 'No due date' }],
          Assigned:  assignerObjects.map((a: any, i: number) => ({ id: i, user: a.name, task: fresh.title, status: fresh.card_status ?? 'todo', avatar: a.profile_photo ?? null })),
          Comments:  (fresh.comments ?? []).map((cm: any, i: number) => {
            const u = typeof cm.user_id === 'object' ? cm.user_id : null;
            return { id: cm._id ?? i, user: u?.name ?? 'User', text: cm.text, time: new Date(cm.createdAt).toLocaleTimeString('en-US', { hour:'2-digit', minute:'2-digit' }), avatar: u?.profile_photo ?? null };
          }),
        },
      };
      set({
        data:         { ...get().data, cards: { ...get().data.cards, [taskId]: updated } },
        selectedTask: selectedTask?.id === taskId ? updated : selectedTask,
      });
    } catch { /* silent */ }
  },

  deleteTask: (taskId) => {
    const { data } = get();
    const card = data.cards[taskId];
    if (card?._id) cardsApi.delete(card._id).catch(() => {});
    const newCards = { ...data.cards };
    delete newCards[taskId];
    const newCols = Object.fromEntries(
      Object.entries(data.columns).map(([k, col]) => [k, { ...col, cardIds: col.cardIds.filter(id => id !== taskId) }]),
    );
    set({ data: { ...data, cards: newCards, columns: newCols }, isModalOpen: false, selectedTask: null });
  },

  archiveTask: (taskId) => {
    const { data } = get();
    const card = data.cards[taskId];
    if (card?._id) cardsApi.archive(card._id).catch(() => {});
    const updated = { ...data.cards[taskId], archived: true };
    set({ data: { ...data, cards: { ...data.cards, [taskId]: updated } }, isModalOpen: false, selectedTask: null });
  },

  bookmarkTask: (taskId) => {
    const card = get().data.cards[taskId];
    if (!card) return;
    if (card._id) cardsApi.toggleBookmark(card._id).catch(() => {});
    get().updateTask(taskId, { bookmarked: !card.bookmarked });
  },

  addComment: (taskId, comment) => {
    const { data } = get();
    const card = data.cards[taskId];
    if (!card) return;
    const updated: Task = {
      ...card,
      comments: card.comments + 1,
      tabs: { ...card.tabs, Comments: [...card.tabs.Comments, comment] },
    };
    set({
      data:         { ...data, cards: { ...data.cards, [taskId]: updated } },
      selectedTask: get().selectedTask?.id === taskId ? updated : get().selectedTask,
    });
  },
}));

export default useKanbanStore;
