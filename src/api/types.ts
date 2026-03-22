/* ── Shared wrapper ─────────────────────────────────────────────────────── */
export interface ApiResponse<T> {
  success: boolean;
  message?: string;
  data?: T;
  token?: string;
}

/* ── Auth ───────────────────────────────────────────────────────────────── */
export interface RegisterPayload { name: string; emailid: string; password: string; role?: 'admin' | 'user'; profile_photo?: string; }
export interface LoginPayload { emailid: string; password: string; }
export interface ApiUser {
  _id: string; name: string; emailid: string; role: string;
  profile_photo?: string | null; title?: string; timezone?: string;
  language?: string; two_factor_enabled?: boolean; createdAt?: string;
}
export interface AuthResponse {
  success: boolean; token: string; user: ApiUser; message?: string;
  requiresTwoFactor?: boolean; tempToken?: string;
}

/* ── Boards ─────────────────────────────────────────────────────────────── */
export interface ApiBoard { _id: string; name: string; color: string; status: 'active' | 'deactive' | 'delete'; position?: number; createdAt?: string; updatedAt?: string; }
export interface CreateBoardPayload { name: string; color: string; status?: 'active' | 'deactive' | 'delete'; }
export interface UpdateBoardPayload extends Partial<CreateBoardPayload> {}

/* ── Cards ──────────────────────────────────────────────────────────────── */
export interface ApiAttachment {
  _id?: string; name: string; file_url: string; filename?: string;
  file_type?: string; file_size?: string; document_id?: string | { _id: string };
}

export interface ApiCard {
  _id: string; title: string; description?: string; board_id: string;
  assigners?: (ApiUser | string)[]; tags?: (ApiTag | string)[];
  card_priority: 'low' | 'medium' | 'high';
  card_status: 'todo' | 'in_progress' | 'in_review' | 'done';
  due_from?: string; due_to?: string; status: 'active' | 'archive' | 'delete';
  bookmarked?: boolean; position?: number; comments?: ApiComment[];
  attachments?: ApiAttachment[];
  createdAt?: string; updatedAt?: string;
}
export interface CreateCardPayload {
  title: string; description?: string; board_id: string; assigners?: string[];
  tags?: string[]; card_priority?: 'low' | 'medium' | 'high';
  card_status?: 'todo' | 'in_progress' | 'in_review' | 'done';
  due_from?: string; due_to?: string; status?: 'active' | 'archive' | 'delete';
}
export interface UpdateCardPayload extends Partial<CreateCardPayload> { bookmarked?: boolean; position?: number; }
export interface ApiComment { _id: string; user_id: ApiUser | string; text: string; createdAt: string; }

/* ── Tags ───────────────────────────────────────────────────────────────── */
export interface ApiTag { _id: string; user_id: string; tag_name: string; color: string; status: 'active' | 'deactive' | 'delete'; }
export interface CreateTagPayload { tag_name: string; color: string; status?: 'active' | 'deactive' | 'delete'; }

/* ── Workspace ──────────────────────────────────────────────────────────── */
export interface ApiMember { user_id: ApiUser; role: 'admin' | 'member'; joined_at?: string; }
export interface ApiWorkspace { _id: string; name: string; slug: string; logo?: string | null; visibility: 'team' | 'public' | 'private'; owner_id: string; members: ApiMember[]; plan: 'free' | 'pro'; createdAt?: string; }
export interface InviteMemberPayload { emailid: string; role?: 'admin' | 'member'; name?: string; }

/* ── Meetings ───────────────────────────────────────────────────────────── */
export interface ApiMeeting {
  _id: string; title: string; date: string; time: string; duration: string;
  type: 'video' | 'audio' | 'in-person' | 'standup' | 'client' | 'internal';
  status: 'upcoming' | 'live' | 'done'; link?: string | null; agenda: string[];
  notes: string; notes_mode: 'points' | 'description'; agent_name: string;
  assigners: (ApiUser | string)[]; attendees: (ApiUser | string)[];
  workspace_id?: string | null; created_by: ApiUser | string; createdAt?: string;
}
export interface CreateMeetingPayload {
  title: string; date: string; time: string; duration?: string; type?: string;
  link?: string; agenda?: string[]; attendees?: string[]; assigners?: string[];
  notes?: string; notes_mode?: 'points' | 'description'; agent_name?: string;
}

/* ── Inbox ──────────────────────────────────────────────────────────────── */
export interface ApiInboxMessage {
  id:              string;
  thread_id:       string;
  sender_id:       string;
  sender:          string;
  sender_email:    string;
  avatar:          string | null;
  recipient_id:    string;
  recipient:       string;
  recipient_email: string;
  subject:         string;
  project:         string;
  snippet:         string;
  timestamp:       string;
  unread:          boolean;
  starred:         boolean;
  archived:        boolean;
  trashed:         boolean;
  direction:       'inbox' | 'sent';
  type:            string;
  ref_card_id?:    string | null;
  ref_meeting_id?: string | null;
}

/* ── Notifications ──────────────────────────────────────────────────────── */
export interface ApiNotification {
  id: string; type: string;
  actor: string; avatar: string | null; message: string; project: string;
  time: string; read: boolean; ref_id?: string | null;
  ref_type?: 'card' | 'board' | 'meeting' | 'doc' | null;
}
export interface NotificationPreferences {
  _id?: string; user_id?: string; email_digest: boolean; task_assigned: boolean;
  mentions: boolean; status_change: boolean; new_comment: boolean;
  file_uploads: boolean; weekly_report: boolean;
}

/* ── Documents ──────────────────────────────────────────────────────────── */
export interface ApiDocument {
  _id: string; name: string; file_url: string; filename: string;
  file_type: 'pdf' | 'doc' | 'sheet' | 'image' | 'other'; file_size: string;
  workspace_id?: string | null; uploaded_by: ApiUser | string; tags: string[];
  status: 'active' | 'delete'; createdAt?: string;
}

/* ── Dashboard ──────────────────────────────────────────────────────────── */
export interface DashboardStats { total: number; in_progress: number; completed: number; overdue: number; }
export interface VelocityWeek { week: string; created: number; completed: number; }
export interface ActivityDay { day: string; tasks: number; }

/* ── Support ────────────────────────────────────────────────────────────── */
export interface ApiSupportMessage {
  _id: string; user_id?: string | null; name: string; emailid: string;
  subject: string; category: string; message: string; status: 'open' | 'closed'; createdAt?: string;
}
export interface CreateSupportPayload { name: string; emailid: string; subject: string; category?: string; message: string; }
