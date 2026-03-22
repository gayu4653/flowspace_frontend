import React, { useState, useRef, useEffect } from 'react';
import { Draggable } from '@hello-pangea/dnd';
import { MessageSquare, Paperclip, Calendar, Bookmark, MoreHorizontal, Edit3, Trash2, Archive } from 'lucide-react';
import type { Task } from '../../types';
import { Badge } from '../ui/Badge';
import { AvatarGroup } from '../ui/Avatar';
import { cn } from '../../utils/cn';
import useKanbanStore from '../../store/kanbanStore';

interface Props { task: Task; index: number; onClick: () => void }
const BASE_URL = import.meta.env.VITE_API_BASE_URL ?? '';

const TaskCard: React.FC<Props> = ({ task, index, onClick }) => {
  const { bookmarkTask, deleteTask, archiveTask } = useKanbanStore();
  const [menuOpen, setMenuOpen] = useState(false);
  const [menuPos,  setMenuPos]  = useState({ top: 0, left: 0 });
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!menuOpen) return;
    const handle = (e: MouseEvent) => { if (menuRef.current && !menuRef.current.contains(e.target as Node)) setMenuOpen(false); };
    document.addEventListener('mousedown', handle);
    return () => document.removeEventListener('mousedown', handle);
  }, [menuOpen]);

  const avatarUrls = task.assignerObjects && task.assignerObjects.length > 0
    ? task.assignerObjects.map(a => a.profile_photo ? (a.profile_photo.startsWith('/uploads') ? `${BASE_URL}${a.profile_photo}` : a.profile_photo) : '').filter(Boolean)
    : task.assignees.filter(Boolean);

  const avatarNames = task.assignerObjects?.map(a => a.name) ?? [];

  // Due date display — shows if overdue in red
  const isOverdue = task.dueEnd && new Date(task.dueEnd) < new Date() && task.status !== 'done';

  return (
    <Draggable draggableId={task.id} index={index}>
      {(provided, snapshot) => (
        <div
          ref={provided.innerRef}
          {...provided.draggableProps}
          {...provided.dragHandleProps}
          style={provided.draggableProps.style}
          onClick={onClick}
          className={cn(
            'bg-white rounded-xl p-3.5 mb-2.5 border border-slate-100 group',
            'hover:shadow-md hover:border-primary/20 transition-all select-none cursor-pointer',
            snapshot.isDragging && 'shadow-xl rotate-1 border-primary/30 scale-[1.02]',
            task.bookmarked && 'border-l-2 border-l-amber-400',
          )}
        >
          {/* Header: priority badge + actions */}
          <div className="flex items-start justify-between gap-2 mb-2">
            <Badge label={task.priority} type="priority" />
            <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
              <button
                onClick={e => { e.stopPropagation(); bookmarkTask(task.id); }}
                className={cn('w-6 h-6 flex items-center justify-center rounded-lg transition-colors',
                  task.bookmarked ? 'text-amber-500' : 'text-slate-300 hover:text-amber-400')}>
                <Bookmark size={13} fill={task.bookmarked ? 'currentColor' : 'none'} />
              </button>
              <div className="relative" ref={menuRef}>
                <button
                  onClick={e => {
                    e.stopPropagation();
                    const rect = (e.currentTarget as HTMLButtonElement).getBoundingClientRect();
                    setMenuPos({ top: rect.bottom + 4, left: rect.left - 120 });
                    setMenuOpen(p => !p);
                  }}
                  className="w-6 h-6 flex items-center justify-center rounded-lg text-slate-300 hover:text-slate-600 hover:bg-slate-100 transition-colors">
                  <MoreHorizontal size={13} />
                </button>
                {menuOpen && (
                  <div className="fixed bg-white border border-slate-100 rounded-xl shadow-xl z-[9999] w-44 overflow-hidden" style={{ top: menuPos.top, left: menuPos.left }}>
                    <button onClick={e => { e.stopPropagation(); onClick(); setMenuOpen(false); }} className="w-full flex items-center gap-2 px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"><Edit3 size={12} /> Edit Task</button>
                    <button onClick={e => { e.stopPropagation(); archiveTask(task.id); setMenuOpen(false); }} className="w-full flex items-center gap-2 px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"><Archive size={12} /> Archive</button>
                    <div className="h-px bg-slate-100 mx-2" />
                    <button onClick={e => { e.stopPropagation(); deleteTask(task.id); setMenuOpen(false); }} className="w-full flex items-center gap-2 px-3 py-2 text-xs font-semibold text-red-500 hover:bg-red-50"><Trash2 size={12} /> Delete</button>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Title */}
          <h4 className="text-sm font-semibold text-slate-800 mb-1 line-clamp-2 leading-snug">{task.title}</h4>

          {/* Description */}
          {task.description && (
            <p className="text-[11px] text-slate-400 mb-2.5 line-clamp-2 leading-relaxed">{task.description}</p>
          )}

          {/* Tags */}
          {(task.tagObjects && task.tagObjects.length > 0) && (
            <div className="flex flex-wrap gap-1 mb-2.5">
              {task.tagObjects.slice(0, 3).map(t => (
                <span key={t._id} className="text-[10px] font-semibold text-white px-2 py-0.5 rounded-full" style={{ backgroundColor: t.color }}>
                  {t.tag_name}
                </span>
              ))}
              {task.tagObjects.length > 3 && <span className="text-[10px] font-semibold bg-slate-100 text-slate-400 px-1.5 py-0.5 rounded-md">+{task.tagObjects.length - 3}</span>}
            </div>
          )}

          {/* Assignees + due date */}
          <div className="flex items-center justify-between mb-2.5">
            {avatarUrls.length > 0
              ? <AvatarGroup images={avatarUrls} names={avatarNames} limit={3} size="xs" />
              : <div className="h-5" />}
            {/* Due date — show instead of created date, highlight if overdue */}
            {task.dueEnd && (
              <div className={cn('flex items-center gap-1 text-[11px] font-medium', isOverdue ? 'text-red-500' : 'text-slate-400')}>
                <Calendar size={11} />
                {new Date(task.dueEnd).toLocaleDateString('en-GB', { day: '2-digit', month: 'short' })}
              </div>
            )}
          </div>

          {/* Footer stats */}
          <div className="flex items-center gap-3 text-[11px] text-slate-400">
            <span className="flex items-center gap-1"><MessageSquare size={11} />{task.comments}</span>
            {(task.attachments?.length ?? 0) > 0 && (
              <span className="flex items-center gap-1"><Paperclip size={11} />{task.attachments!.length}</span>
            )}
          </div>
        </div>
      )}
    </Draggable>
  );
};

export default TaskCard;
