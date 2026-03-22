export type Priority   = 'Low' | 'Medium' | 'High';
export type TaskStatus = 'todo' | 'in_progress' | 'in_review' | 'done';
export type SortField  = 'date' | 'priority' | 'title';
export type GroupBy    = 'board' | 'priority' | 'status';

export interface FileAttachment { _id?: string; name: string; size: string; file_url: string; filename: string; file_type: string; document_id?: string; }

export interface ActivityItem  { id: number | string; user: string; action?: string; time?: string; avatar?: string | null; status?: string; type?: 'file'; file?: FileAttachment; }
export interface WorkItem      { id: number; title: string; status: string; due: string }
export interface AssignedItem  { id: number; user: string; task: string; status: string; avatar?: string }
export interface CommentItem   { id: number | string; user: string; text: string; time: string; avatar?: string | null }

export interface TaskTabs {
  Activity:  ActivityItem[];
  'My Work': WorkItem[];
  Assigned:  AssignedItem[];
  Comments:  CommentItem[];
}

export interface Task {
  id: string;
  _id?: string;
  title: string;
  description: string;
  status: TaskStatus;
  priority: Priority;
  date: string;           // display string
  dueStart?: string;      // ISO date string yyyy-mm-dd
  dueEnd?: string;        // ISO date string yyyy-mm-dd
  comments: number;
  links: number;
  subtasks: string;
  assignees: string[];
  assignerObjects?: { _id: string; name: string; profile_photo?: string | null }[];
  tags?: string[];
  tagObjects?: { _id: string; tag_name: string; color: string }[];
  attachments?: FileAttachment[];
  createdAt?: string;
  bookmarked?: boolean;
  board_id?: string;
  archived?: boolean;
  tabs: TaskTabs;
}

export interface KanbanColumn { id: string; title: string; cardIds: string[]; color: string; }
export interface KanbanData   { cards: Record<string, Task>; columns: Record<string, KanbanColumn>; columnOrder: string[]; }

export interface BoardFilters {
  search: string;
  priority: Priority | 'All';
  status: string;
  sortField: SortField;
  sortDir: 'asc' | 'desc';
  groupBy: GroupBy;
}

export interface User      { id: string; name: string; email: string; avatar?: string | null; role?: string; }
export interface AuthState { user: User | null; token: string | null; setAuth: (user: User, token: string) => void; logout: () => void; }

export interface InboxMessage  { id: string; sender: string; avatar: string | null; project: string; snippet: string; timestamp: string; unread: boolean; type: 'comment' | 'mention' | 'status' | 'file' | 'invite'; ref_card_id?: string | null; }
export interface CalendarEvent { id: string; title: string; date: string; color: string; status: TaskStatus; }
export interface StatCard      { label: string; value: number; trend: string; trendUp: boolean; icon: string; color: string; }
