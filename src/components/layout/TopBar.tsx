import React, { useState, useRef, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  Search, Bell, HelpCircle, ChevronRight, ChevronDown,
  Check, Plus, Building2, Globe, Lock, Users, Loader2,
} from 'lucide-react';
import useAuthStore from '../../store/authStore';
import useWorkspaceStore from '../../store/workspaceStore';
import { workspaceApi } from '../../api';
import type { ApiWorkspace } from '../../api/types';
import toast from 'react-hot-toast';

const PAGE_TITLES: Record<string, { title: string; parent: string }> = {
  '/':               { title: 'Dashboard',     parent: 'Menu' },
  '/inbox':          { title: 'Inbox',         parent: 'Menu' },
  '/calendar':       { title: 'Calendar',      parent: 'Menu' },
  '/notifications':  { title: 'Notifications', parent: 'Menu' },
  '/tasks/overview': { title: 'Overview',      parent: 'Team Spaces' },
  '/tasks/board':    { title: 'Tasks',         parent: 'Team Spaces' },
  '/tasks/list':     { title: 'Tasks',         parent: 'Team Spaces' },
  '/tasks/table':    { title: 'Tasks',         parent: 'Team Spaces' },
  '/tasks/timeline': { title: 'Calendar',      parent: 'Team Spaces' },
  '/docs':           { title: 'Docs',          parent: 'Team Spaces' },
  '/meeting':        { title: 'Meeting',       parent: 'Team Spaces' },
  '/settings':       { title: 'Settings',      parent: 'Other' },
  '/support':        { title: 'Support',       parent: 'Other' },
};

const VISIBILITY_META: Record<string, { icon: React.ReactNode; label: string }> = {
  team:    { icon: <Users size={10} />,  label: 'Team'    },
  public:  { icon: <Globe size={10} />,  label: 'Public'  },
  private: { icon: <Lock size={10} />,   label: 'Private' },
};

const TopBar: React.FC = () => {
  const { pathname } = useLocation();
  const navigate     = useNavigate();
  const { user }     = useAuthStore();
  const {
    workspace,
    workspaceId,
    allWorkspaces,
    switchWorkspace,
    loadAllWorkspaces,
  } = useWorkspaceStore();

  const [search,      setSearch]      = useState('');
  const [wsOpen,      setWsOpen]      = useState(false);
  const [wsLoading,   setWsLoading]   = useState(false);
  const [showNewForm, setShowNewForm] = useState(false);
  const [newWsName,   setNewWsName]   = useState('');
  const [creating,    setCreating]    = useState(false);

  const wsRef       = useRef<HTMLDivElement>(null);
  const newInputRef = useRef<HTMLInputElement>(null);
  const page        = PAGE_TITLES[pathname] ?? { title: 'FlowSpace', parent: 'Menu' };

  // Close dropdown on outside click
  useEffect(() => {
    if (!wsOpen) return;
    const handle = (e: MouseEvent) => {
      if (wsRef.current && !wsRef.current.contains(e.target as Node)) {
        setWsOpen(false);
        setShowNewForm(false);
        setNewWsName('');
      }
    };
    document.addEventListener('mousedown', handle);
    return () => document.removeEventListener('mousedown', handle);
  }, [wsOpen]);

  // Focus new-workspace input when form appears
  useEffect(() => {
    if (showNewForm) setTimeout(() => newInputRef.current?.focus(), 50);
  }, [showNewForm]);

  // Every time dropdown opens: fetch fresh list from DB
  useEffect(() => {
    if (!wsOpen) return;
    const refresh = async () => {
      if (allWorkspaces.length === 0) setWsLoading(true);
      try {
        await loadAllWorkspaces();
      } finally {
        setWsLoading(false);
      }
    };
    refresh();
  }, [wsOpen]);

  const handleToggle = () => {
    setWsOpen(prev => !prev);
    if (wsOpen) {
      setShowNewForm(false);
      setNewWsName('');
    }
  };

  const handleSwitch = (ws: ApiWorkspace) => {
    if (ws._id === workspaceId) { setWsOpen(false); return; }
    switchWorkspace(ws);
    setWsOpen(false);
    setShowNewForm(false);
    toast.success(`Switched to "${ws.name}"`);
  };

  const handleCreate = async () => {
    if (!newWsName.trim()) { newInputRef.current?.focus(); return; }
    setCreating(true);
    try {
      const ws = await workspaceApi.create({ name: newWsName.trim() });
      await loadAllWorkspaces();   // refresh list from DB
      switchWorkspace(ws);
      toast.success(`"${ws.name}" created and activated`);
      setNewWsName('');
      setShowNewForm(false);
      setWsOpen(false);
    } catch (err: any) {
      toast.error(err?.response?.data?.message ?? 'Failed to create workspace');
    } finally {
      setCreating(false);
    }
  };

  const avatarSrc = user?.avatar
    ? (user.avatar.startsWith('http')
        ? user.avatar
        : `${import.meta.env.VITE_API_BASE_URL ?? ''}${user.avatar}`)
    : null;

  return (
    <header className="h-14 bg-white border-b border-slate-100 flex items-center justify-between px-6 sticky top-0 z-30 shrink-0">
      <div className="flex items-center gap-3">

        {/* ── Workspace Switcher ───────────────────────────────────────── */}
        <div className="relative" ref={wsRef}>
          <button
            onClick={handleToggle}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 transition-colors group max-w-[200px]">
            <div className="w-4 h-4 rounded-md bg-primary/20 flex items-center justify-center shrink-0">
              <Building2 size={10} className="text-primary" />
            </div>
            <span className="text-xs font-bold text-slate-700 truncate">
              {workspace?.name ?? 'Workspace'}
            </span>
            <ChevronDown
              size={12}
              className={`text-slate-400 group-hover:text-slate-600 shrink-0 transition-transform duration-200 ${wsOpen ? 'rotate-180' : ''}`}
            />
          </button>

          {wsOpen && (
            <div
              className="absolute left-0 top-full mt-2 bg-white border border-slate-100 rounded-2xl shadow-2xl shadow-slate-200/80 z-50 overflow-hidden"
              style={{ width: '272px' }}>

              {/* Header */}
              <div className="px-4 py-3 border-b border-slate-50">
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                  Switch Workspace
                </p>
              </div>

              {/* Workspace list — pulled live from DB */}
              <div className="max-h-64 overflow-y-auto p-1.5">
                {wsLoading ? (
                  <div className="flex items-center justify-center py-8 gap-2 text-slate-400">
                    <Loader2 size={15} className="animate-spin" />
                    <span className="text-xs">Loading…</span>
                  </div>
                ) : allWorkspaces.length === 0 ? (
                  <p className="text-xs text-slate-400 text-center py-6">No workspaces found</p>
                ) : (
                  allWorkspaces.map(ws => {
                    const isActive = workspaceId === ws._id;
                    const visMeta  = VISIBILITY_META[ws.visibility] ?? VISIBILITY_META.team;
                    return (
                      <button
                        key={ws._id}
                        onClick={() => handleSwitch(ws)}
                        className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl transition-all text-left group/item ${
                          isActive ? 'bg-violet-50 hover:bg-violet-100' : 'hover:bg-slate-50'
                        }`}>

                        {/* Avatar */}
                        <div className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 font-bold text-sm transition-colors ${
                          isActive
                            ? 'bg-primary text-white'
                            : 'bg-slate-100 text-slate-600 group-hover/item:bg-slate-200'
                        }`}>
                          {ws.name[0]?.toUpperCase()}
                        </div>

                        <div className="flex-1 min-w-0">
                          <p className={`text-xs font-semibold truncate ${isActive ? 'text-primary' : 'text-slate-700'}`}>
                            {ws.name}
                          </p>
                          <div className="flex items-center gap-1 mt-0.5">
                            <span className="text-slate-400">{visMeta.icon}</span>
                            <span className="text-[10px] text-slate-400">{visMeta.label}</span>
                            <span className="text-slate-300 text-[10px]">·</span>
                            <span className="text-[10px] text-slate-400">
                              {ws.members.length} member{ws.members.length !== 1 ? 's' : ''}
                            </span>
                          </div>
                        </div>

                        {isActive ? (
                          <span className="w-5 h-5 rounded-full bg-primary flex items-center justify-center shrink-0">
                            <Check size={11} className="text-white" />
                          </span>
                        ) : (
                          <span className="text-[10px] font-semibold text-slate-300 group-hover/item:text-primary opacity-0 group-hover/item:opacity-100 transition-all shrink-0">
                            Switch
                          </span>
                        )}
                      </button>
                    );
                  })
                )}
              </div>

              {/* Create new workspace */}
              <div className="border-t border-slate-100 p-1.5">
                {showNewForm ? (
                  <div className="px-2 py-2 space-y-2">
                    <input
                      ref={newInputRef}
                      value={newWsName}
                      onChange={e => setNewWsName(e.target.value)}
                      onKeyDown={e => {
                        if (e.key === 'Enter')  handleCreate();
                        if (e.key === 'Escape') { setShowNewForm(false); setNewWsName(''); }
                      }}
                      placeholder="Workspace name…"
                      className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/30 text-slate-700 placeholder:text-slate-400"
                    />
                    <div className="flex gap-1.5">
                      <button
                        onClick={handleCreate}
                        disabled={creating || !newWsName.trim()}
                        className="flex-1 flex items-center justify-center gap-1 py-2 bg-primary text-white text-xs font-semibold rounded-xl hover:bg-primary/90 disabled:opacity-50 transition-colors">
                        {creating
                          ? <Loader2 size={11} className="animate-spin" />
                          : <Plus size={11} />}
                        {creating ? 'Creating…' : 'Create'}
                      </button>
                      <button
                        onClick={() => { setShowNewForm(false); setNewWsName(''); }}
                        className="px-3 py-2 text-xs font-semibold text-slate-500 hover:bg-slate-100 rounded-xl transition-colors">
                        Cancel
                      </button>
                    </div>
                  </div>
                ) : (
                  <button
                    onClick={() => setShowNewForm(true)}
                    className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl hover:bg-slate-50 transition-colors group/new">
                    <div className="w-8 h-8 rounded-xl border-2 border-dashed border-slate-200 group-hover/new:border-primary/40 flex items-center justify-center shrink-0 text-slate-400 group-hover/new:text-primary transition-colors">
                      <Plus size={13} />
                    </div>
                    <span className="text-xs font-semibold text-slate-500 group-hover/new:text-primary transition-colors">
                      New workspace
                    </span>
                  </button>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Breadcrumb */}
        <div className="flex items-center gap-1.5 text-sm">
          <span className="text-slate-400 font-medium">{page.parent}</span>
          <ChevronRight size={14} className="text-slate-300" />
          <span className="text-slate-800 font-semibold">{page.title}</span>
        </div>
      </div>

      {/* Right side */}
      <div className="flex items-center gap-2">
        <div className="relative hidden md:flex items-center">
          <Search size={14} className="absolute left-3 text-slate-400 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search…"
            className="pl-9 pr-4 py-1.5 rounded-xl bg-slate-100 text-sm text-slate-700 placeholder:text-slate-400 border-none focus:outline-none focus:ring-2 focus:ring-primary/30 w-44 transition-all focus:w-60 font-medium"
          />
        </div>
        <button
          onClick={() => navigate('/notifications')}
          className="relative w-9 h-9 rounded-xl bg-slate-100 flex items-center justify-center text-slate-500 hover:bg-slate-200 transition-colors">
          <Bell size={17} />
          <span className="absolute top-2 right-2 w-2 h-2 bg-primary rounded-full" />
        </button>
        <button
          onClick={() => navigate('/support')}
          className="w-9 h-9 rounded-xl bg-slate-100 flex items-center justify-center text-slate-500 hover:bg-slate-200 transition-colors">
          <HelpCircle size={17} />
        </button>
        {avatarSrc ? (
          <img
            src={avatarSrc}
            alt={user?.name ?? ''}
            onClick={() => navigate('/settings')}
            className="w-8 h-8 rounded-full object-cover border-2 border-slate-200 cursor-pointer hover:border-primary transition-colors"
            onError={e => { (e.target as HTMLImageElement).style.display = 'none'; }}
          />
        ) : (
          <div
            onClick={() => navigate('/settings')}
            className="w-8 h-8 rounded-full bg-primary/20 text-primary font-bold text-xs flex items-center justify-center border-2 border-slate-200 cursor-pointer hover:border-primary transition-colors">
            {user?.name
              ? user.name.split(' ').map((p: string) => p[0]).join('').toUpperCase().slice(0, 2)
              : 'U'}
          </div>
        )}
      </div>
    </header>
  );
};

export default TopBar;
