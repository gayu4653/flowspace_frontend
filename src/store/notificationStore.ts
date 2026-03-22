/**
 * notificationStore — polls for unread counts every 15s.
 * Only fetches full notifications/inbox when the count increases
 * (i.e., a new item was inserted), not on every render.
 */
import { create } from 'zustand';
import { notificationsApi, inboxApi } from '../api';
import type { ApiNotification, ApiInboxMessage } from '../api/types';

interface NotificationStore {
  notifications:  ApiNotification[];
  inbox:          ApiInboxMessage[];
  unreadNotif:    number;
  unreadInbox:    number;
  loading:        boolean;
  lastFetched:    string | null;   // ISO timestamp of newest notification seen
  lastFetchedInbox: string | null; // ISO timestamp of newest inbox seen
  workspaceId:    string | null;

  setWorkspaceId: (id: string | null) => void;
  // Full fetch — called on page open or workspace switch
  fetchAll:       () => Promise<void>;
  // Poll — called every 15s; only does full fetch if count increased
  poll:           () => Promise<void>;
  // Optimistic mark-read
  markNotifRead:  (id: string) => void;
  markAllNotifRead: () => Promise<void>;
  markInboxRead:  (id: string) => void;
  markAllInboxRead: () => Promise<void>;
  deleteNotif:    (id: string) => Promise<void>;
  archiveInbox:   (id: string) => Promise<void>;
  deleteInbox:    (id: string) => Promise<void>;
}

const useNotificationStore = create<NotificationStore>()((set, get) => ({
  notifications:   [],
  inbox:           [],
  unreadNotif:     0,
  unreadInbox:     0,
  loading:         false,
  lastFetched:     null,
  lastFetchedInbox: null,
  workspaceId:     null,

  setWorkspaceId: (id) => {
    if (id === get().workspaceId) return;
    set({ workspaceId: id, notifications: [], inbox: [], unreadNotif: 0, unreadInbox: 0, lastFetched: null, lastFetchedInbox: null });
    // Fetch fresh data for the new workspace
    get().fetchAll();
  },

  fetchAll: async () => {
    const { workspaceId } = get();
    set({ loading: true });
    try {
      const params = workspaceId ? { workspace_id: workspaceId } : {};
      const [notifs, msgs] = await Promise.all([
        notificationsApi.getAll(params as any),
        inboxApi.getAll(params as any),
      ]);
      const unreadN = notifs.filter(n => !n.read).length;
      const unreadI = msgs.filter(m => m.unread).length;
      const latestN = notifs[0] ? String((notifs[0] as any).time ?? (notifs[0] as any).createdAt ?? '') : null;
      const latestI = msgs[0]   ? String((msgs[0]   as any).timestamp ?? '') : null;
      set({
        notifications: notifs,
        inbox:         msgs,
        unreadNotif:   unreadN,
        unreadInbox:   unreadI,
        lastFetched:   latestN,
        lastFetchedInbox: latestI,
        loading:       false,
      });
    } catch {
      set({ loading: false });
    }
  },

  poll: async () => {
    const { workspaceId } = get();
    try {
      const params: any = {};
      if (workspaceId) params.workspace_id = workspaceId;

      // Fetch just the counts — very cheap
      const [nRes, iRes] = await Promise.all([
        notificationsApi.getCount(params),
        inboxApi.getCount(params),
      ]);

      const prevN = get().unreadNotif;
      const prevI = get().unreadInbox;
      const newN  = nRes ?? 0;
      const newI  = iRes ?? 0;

      set({ unreadNotif: newN, unreadInbox: newI });

      // Only do a full fetch if something new arrived
      if (newN > prevN || newI > prevI) {
        await get().fetchAll();
      }
    } catch { /* silent — poll failures are non-fatal */ }
  },

  markNotifRead: (id) => {
    set(s => ({
      notifications: s.notifications.map(n => n.id === id ? { ...n, read: true } : n),
      unreadNotif:   Math.max(0, s.unreadNotif - (s.notifications.find(n => n.id === id)?.read ? 0 : 1)),
    }));
    notificationsApi.markRead(id).catch(() => {});
  },

  markAllNotifRead: async () => {
    const { workspaceId } = get();
    try {
      await notificationsApi.markAllRead(workspaceId ? { workspace_id: workspaceId } as any : undefined);
      set(s => ({ notifications: s.notifications.map(n => ({ ...n, read: true })), unreadNotif: 0 }));
    } catch {}
  },

  markInboxRead: (id) => {
    set(s => ({
      inbox:       s.inbox.map(m => m.id === id ? { ...m, unread: false } : m),
      unreadInbox: Math.max(0, s.unreadInbox - (s.inbox.find(m => m.id === id)?.unread ? 1 : 0)),
    }));
    inboxApi.markRead(id).catch(() => {});
  },

  markAllInboxRead: async () => {
    const { workspaceId } = get();
    try {
      await inboxApi.markAllRead(workspaceId ? { workspace_id: workspaceId } as any : undefined);
      set(s => ({ inbox: s.inbox.map(m => ({ ...m, unread: false })), unreadInbox: 0 }));
    } catch {}
  },

  deleteNotif: async (id) => {
    try {
      await notificationsApi.delete(id);
      set(s => ({
        notifications: s.notifications.filter(n => n.id !== id),
        unreadNotif:   s.unreadNotif - (s.notifications.find(n => n.id === id && !n.read) ? 1 : 0),
      }));
    } catch {}
  },

  archiveInbox: async (id) => {
    try {
      await inboxApi.archive(id);
      set(s => ({
        inbox:       s.inbox.filter(m => m.id !== id),
        unreadInbox: s.unreadInbox - (s.inbox.find(m => m.id === id && m.unread) ? 1 : 0),
      }));
    } catch {}
  },

  deleteInbox: async (id) => {
    try {
      await inboxApi.delete(id);
      set(s => ({
        inbox:       s.inbox.filter(m => m.id !== id),
        unreadInbox: s.unreadInbox - (s.inbox.find(m => m.id === id && m.unread) ? 1 : 0),
      }));
    } catch {}
  },
}));

export default useNotificationStore;
