import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  FileText, Upload, Search, MoreHorizontal, Download,
  ExternalLink, Trash2, FilePlus, File, FileImage, FileSpreadsheet,
  Clock, User, X, Edit2, Check, Tag,
} from 'lucide-react';
import { cn } from '../utils/cn';
import { documentsApi } from '../api';
import type { ApiDocument } from '../api/types';
import useWorkspaceStore from '../store/workspaceStore';
import toast from 'react-hot-toast';

const FILE_ICON: Record<string, React.ReactNode> = {
  pdf:   <FileText   size={18} className="text-red-500" />,
  doc:   <File       size={18} className="text-blue-500" />,
  sheet: <FileSpreadsheet size={18} className="text-green-500" />,
  image: <FileImage  size={18} className="text-purple-500" />,
  other: <File       size={18} className="text-slate-400" />,
};
const FILE_BG: Record<string, string> = {
  pdf: 'bg-red-50', doc: 'bg-blue-50', sheet: 'bg-green-50', image: 'bg-purple-50', other: 'bg-slate-50',
};
const TYPE_FILTERS = [
  { label: 'All', value: 'All' }, { label: 'PDF', value: 'pdf' },
  { label: 'Docs', value: 'doc' }, { label: 'Sheets', value: 'sheet' }, { label: 'Images', value: 'image' },
];

const Docs: React.FC = () => {
  const { workspaceId } = useWorkspaceStore();
  const [docs, setDocs]       = useState<ApiDocument[]>([]);
  const [search, setSearch]   = useState('');
  const [activeMenu, setActiveMenu] = useState<string | null>(null);
  const [menuPos, setMenuPos] = useState({ top: 0, left: 0 });
  const [editingDoc, setEditingDoc] = useState<string | null>(null);
  const [editName, setEditName]     = useState('');
  const [editTags, setEditTags]     = useState('');
  const [dragOver, setDragOver] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [loading, setLoading]   = useState(true);
  const [filter, setFilter]     = useState('All');
  const fileRef = useRef<HTMLInputElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const apiBase = import.meta.env.VITE_API_BASE_URL ?? '';

  const loadDocs = useCallback(async () => {
    try {
      setLoading(true);
      const params: any = {};
      if (filter !== 'All') params.type = filter;
      if (search) params.search = search;
      if (workspaceId) params.workspace_id = workspaceId;
      const data = await documentsApi.getAll(params);
      setDocs(data);
    } catch { toast.error('Failed to load documents'); }
    finally { setLoading(false); }
  }, [filter, search, workspaceId]);

  useEffect(() => { loadDocs(); }, [loadDocs]);

  useEffect(() => {
    if (!activeMenu) return;
    const handle = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setActiveMenu(null);
    };
    document.addEventListener('mousedown', handle);
    return () => document.removeEventListener('mousedown', handle);
  }, [activeMenu]);

  const handleUpload = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setUploading(true);
    try {
      const uploaded: ApiDocument[] = [];
      for (const file of Array.from(files)) {
        const doc = await documentsApi.upload(file);
        uploaded.push(doc);
      }
      setDocs(prev => [...uploaded, ...prev]);
      toast.success(`${uploaded.length} file(s) uploaded`);
    } catch { toast.error('Failed to upload file(s)'); }
    finally { setUploading(false); }
  };

  const handleDelete = async (id: string) => {
    try {
      await documentsApi.delete(id);
      setDocs(prev => prev.filter(d => d._id !== id));
      setActiveMenu(null);
      toast.success('Document deleted');
    } catch { toast.error('Failed to delete document'); }
  };

  const handleOpen = (doc: ApiDocument) => {
    const url = doc.file_url.startsWith('/uploads') ? `${apiBase}${doc.file_url}` : doc.file_url;
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  const handleDownload = async (doc: ApiDocument) => {
    try {
      await documentsApi.download(doc._id, doc.name);
      toast.success('Download started');
    } catch { toast.error('Download failed'); }
  };

  const startEdit = (doc: ApiDocument) => {
    setEditingDoc(doc._id);
    setEditName(doc.name);
    setEditTags(doc.tags?.join(', ') ?? '');
    setActiveMenu(null);
  };

  const saveEdit = async (doc: ApiDocument) => {
    try {
      const tags = editTags.split(',').map(t => t.trim()).filter(Boolean);
      const updated = await documentsApi.update(doc._id, { name: editName.trim() || doc.name, tags });
      setDocs(prev => prev.map(d => d._id === doc._id ? { ...d, ...updated } : d));
      setEditingDoc(null);
      toast.success('Document updated');
    } catch { toast.error('Failed to update'); }
  };

  const getAuthorName = (doc: ApiDocument): string => {
    if (typeof doc.uploaded_by === 'object' && doc.uploaded_by !== null) return (doc.uploaded_by as any).name ?? 'Unknown';
    return 'Unknown';
  };

  const formatDate = (dateStr?: string) => {
    if (!dateStr) return '';
    const d = new Date(dateStr);
    const diff = Date.now() - d.getTime();
    const mins = Math.floor(diff / 60000);
    if (mins < 60) return `${mins}m ago`;
    const hours = Math.floor(mins / 60);
    if (hours < 24) return `${hours}h ago`;
    const days = Math.floor(hours / 24);
    if (days === 1) return 'Yesterday';
    if (days < 7) return `${days}d ago`;
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  };

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Documents</h1>
          <p className="text-sm text-slate-400 mt-0.5">{docs.length} files in your workspace</p>
        </div>
        <button onClick={() => fileRef.current?.click()}
          className="flex items-center gap-2 px-4 py-2 bg-primary text-white text-sm font-semibold rounded-xl hover:bg-primary/90 transition-colors shadow-md shadow-primary/20">
          <FilePlus size={16} /> New Document
        </button>
        <input ref={fileRef} type="file" multiple className="hidden" onChange={e => handleUpload(e.target.files)} />
      </div>

      {/* Drop zone */}
      <div
        onDragOver={e => { e.preventDefault(); setDragOver(true); }}
        onDragLeave={() => setDragOver(false)}
        onDrop={e => { e.preventDefault(); setDragOver(false); handleUpload(e.dataTransfer.files); }}
        onClick={() => fileRef.current?.click()}
        className={cn('border-2 border-dashed rounded-2xl p-8 flex flex-col items-center justify-center gap-3 cursor-pointer transition-all',
          dragOver ? 'border-primary bg-primary/5 scale-[1.01]' : 'border-slate-200 bg-slate-50 hover:border-primary/50 hover:bg-primary/5',
          uploading && 'pointer-events-none opacity-60')}>
        {uploading ? (
          <><div className="w-10 h-10 border-4 border-primary border-t-transparent rounded-full animate-spin" /><p className="text-sm font-semibold text-primary">Uploading...</p></>
        ) : (
          <><div className="w-12 h-12 bg-primary/10 rounded-2xl flex items-center justify-center"><Upload size={22} className="text-primary" /></div>
            <div className="text-center"><p className="text-sm font-semibold text-slate-700">Drop files here or <span className="text-primary">browse</span></p><p className="text-xs text-slate-400 mt-0.5">PDF, DOCX, XLSX, PNG, JPG up to 50 MB</p></div></>
        )}
      </div>

      {/* Search + filter */}
      <div className="flex items-center gap-3">
        <div className="relative flex-1 max-w-xs">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search documents..."
            className="w-full pl-9 pr-4 py-2 bg-white border border-slate-200 rounded-xl text-sm placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-primary/30" />
        </div>
        <div className="flex items-center gap-1 bg-white border border-slate-200 rounded-xl p-1">
          {TYPE_FILTERS.map(f => (
            <button key={f.value} onClick={() => setFilter(f.value)}
              className={cn('px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors',
                filter === f.value ? 'bg-primary text-white' : 'text-slate-500 hover:bg-slate-100')}>
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
        <div className="grid grid-cols-[2.5fr_1fr_1fr_1fr_auto] gap-4 px-6 py-3 bg-slate-50 border-b border-slate-100 text-xs font-bold text-slate-400 uppercase tracking-wider">
          <span>Name</span><span>Author</span><span>Updated</span><span>Size</span><span />
        </div>

        {loading ? (
          [1,2,3].map(i => (
            <div key={i} className="animate-pulse grid grid-cols-[2.5fr_1fr_1fr_1fr_auto] gap-4 px-6 py-4 border-b border-slate-50">
              <div className="flex items-center gap-3"><div className="w-9 h-9 bg-slate-100 rounded-xl shrink-0" /><div className="h-3 bg-slate-100 rounded w-3/4" /></div>
              <div className="h-3 bg-slate-100 rounded w-2/3 self-center" /><div className="h-3 bg-slate-100 rounded w-2/3 self-center" /><div className="h-3 bg-slate-100 rounded w-1/2 self-center" /><div className="w-20" />
            </div>
          ))
        ) : docs.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-slate-400">
            <FileText size={40} className="mb-3 opacity-30" /><p className="font-semibold">No documents found</p><p className="text-sm mt-1">Upload a file or change your search</p>
          </div>
        ) : docs.map(doc => (
          <div key={doc._id} className="grid grid-cols-[2.5fr_1fr_1fr_1fr_auto] gap-4 px-6 py-4 border-b border-slate-50 hover:bg-slate-50 transition-colors items-center group">
            {/* Name / edit */}
            <div className="flex items-center gap-3 min-w-0">
              <div className={cn('w-9 h-9 rounded-xl flex items-center justify-center shrink-0', FILE_BG[doc.file_type] ?? 'bg-slate-50')}>
                {FILE_ICON[doc.file_type] ?? FILE_ICON.other}
              </div>
              {editingDoc === doc._id ? (
                <div className="flex-1 min-w-0 space-y-1">
                  <input value={editName} onChange={e => setEditName(e.target.value)}
                    className="w-full text-sm border border-primary/30 rounded-lg px-2 py-1 focus:outline-none focus:ring-2 focus:ring-primary/20" />
                  <div className="flex items-center gap-1">
                    <Tag size={11} className="text-slate-400" />
                    <input value={editTags} onChange={e => setEditTags(e.target.value)} placeholder="tag1, tag2"
                      className="flex-1 text-xs border border-slate-200 rounded-lg px-2 py-0.5 focus:outline-none focus:ring-1 focus:ring-primary/20" />
                  </div>
                  <div className="flex gap-1">
                    <button onClick={() => saveEdit(doc)} className="flex items-center gap-0.5 px-2 py-0.5 bg-primary text-white text-xs rounded-lg"><Check size={10} /> Save</button>
                    <button onClick={() => setEditingDoc(null)} className="flex items-center gap-0.5 px-2 py-0.5 bg-slate-100 text-slate-600 text-xs rounded-lg"><X size={10} /> Cancel</button>
                  </div>
                </div>
              ) : (
                <div className="min-w-0">
                  <button onClick={() => handleOpen(doc)} className="text-sm font-semibold text-slate-800 truncate block hover:text-primary transition-colors text-left max-w-full">
                    {doc.name}
                  </button>
                  <div className="flex gap-1 mt-0.5 flex-wrap">
                    {doc.tags?.map(tag => (
                      <span key={tag} className="text-[10px] font-semibold bg-slate-100 text-slate-500 px-1.5 py-0.5 rounded-md">{tag}</span>
                    ))}
                  </div>
                </div>
              )}
            </div>
            <div className="flex items-center gap-1.5"><User size={12} className="text-slate-400 shrink-0" /><span className="text-xs text-slate-600 truncate">{getAuthorName(doc)}</span></div>
            <div className="flex items-center gap-1.5"><Clock size={12} className="text-slate-400 shrink-0" /><span className="text-xs text-slate-500">{formatDate(doc.createdAt)}</span></div>
            <span className="text-xs text-slate-500">{doc.file_size}</span>

            {/* Actions - use relative positioning with z-index to prevent clipping */}
            <div className="relative flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
              <button onClick={() => handleOpen(doc)} title="Open in new tab"
                className="w-7 h-7 flex items-center justify-center rounded-lg text-slate-400 hover:bg-slate-200 hover:text-slate-700 transition-colors">
                <ExternalLink size={14} />
              </button>
              <button onClick={() => handleDownload(doc)} title="Download"
                className="w-7 h-7 flex items-center justify-center rounded-lg text-slate-400 hover:bg-slate-200 hover:text-slate-700 transition-colors">
                <Download size={14} />
              </button>
              <div className="relative" ref={activeMenu === doc._id ? menuRef : undefined}>
                <button onClick={(e) => {
                    const rect = (e.currentTarget as HTMLButtonElement).getBoundingClientRect();
                    setMenuPos({ top: rect.bottom + 4, left: rect.left - 120 });
                    setActiveMenu(activeMenu === doc._id ? null : doc._id);
                  }}
                  className="w-7 h-7 flex items-center justify-center rounded-lg text-slate-400 hover:bg-slate-200 hover:text-slate-700 transition-colors">
                  <MoreHorizontal size={14} />
                </button>
                {activeMenu === doc._id && (
                  <div className="fixed z-[9999] bg-white border border-slate-100 rounded-xl shadow-xl w-40 overflow-hidden"
                    style={{ top: menuPos.top, left: menuPos.left }}>
                    <div className="flex items-center justify-between px-3 py-2 border-b border-slate-100">
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Actions</span>
                      <button onClick={() => setActiveMenu(null)} className="text-slate-300 hover:text-slate-500"><X size={11} /></button>
                    </div>
                    <button onClick={() => { handleOpen(doc); setActiveMenu(null); }}
                      className="w-full flex items-center gap-2 px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50 transition-colors">
                      <ExternalLink size={13} /> Open
                    </button>
                    <button onClick={() => { startEdit(doc); }}
                      className="w-full flex items-center gap-2 px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50 transition-colors">
                      <Edit2 size={13} /> Edit
                    </button>
                    <button onClick={() => { handleDownload(doc); setActiveMenu(null); }}
                      className="w-full flex items-center gap-2 px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50 transition-colors">
                      <Download size={13} /> Download
                    </button>
                    <div className="h-px bg-slate-100 mx-2" />
                    <button onClick={() => handleDelete(doc._id)}
                      className="w-full flex items-center gap-2 px-3 py-2 text-xs font-semibold text-red-500 hover:bg-red-50 transition-colors">
                      <Trash2 size={13} /> Delete
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default Docs;
