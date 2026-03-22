import { create } from 'zustand';
import type { ApiWorkspace } from '../api/types';
import { workspaceApi } from '../api';

interface WorkspaceStore {
  workspace:      ApiWorkspace | null;
  workspaceId:    string | null;
  allWorkspaces:  ApiWorkspace[];
  loading:        boolean;
  setWorkspace:       (ws: ApiWorkspace) => void;
  loadWorkspace:      () => Promise<void>;
  loadAllWorkspaces:  () => Promise<void>;
  switchWorkspace:    (ws: ApiWorkspace) => void;
}

const useWorkspaceStore = create<WorkspaceStore>()((set, get) => ({
  workspace:     null,
  workspaceId:   null,
  allWorkspaces: [],
  loading:       false,

  setWorkspace: (ws) => set({ workspace: ws, workspaceId: ws._id }),

  loadWorkspace: async () => {
    set({ loading: true });
    try {
      const ws = await workspaceApi.get();
      set({ workspace: ws, workspaceId: ws._id });
    } catch { /* silent */ }
    finally { set({ loading: false }); }
  },

  loadAllWorkspaces: async () => {
    try {
      const all = await workspaceApi.getAll();
      set({ allWorkspaces: all });
      if (!get().workspaceId && all.length > 0)
        set({ workspace: all[0], workspaceId: all[0]._id });
    } catch { /* silent */ }
  },

  switchWorkspace: (ws: ApiWorkspace) => {
    // Import kanbanStore at call-time to avoid circular deps at module load time.
    // Using dynamic import() which works in ESM/Vite.
    import('./kanbanStore').then(({ default: useKanbanStore }) => {
      useKanbanStore.getState().setData({ cards: {}, columns: {}, columnOrder: [] });
      useKanbanStore.getState().closeTask();
    }).catch(() => {/* store not loaded yet, no-op */});

    set({ workspace: ws, workspaceId: ws._id });
  },
}));

export default useWorkspaceStore;
