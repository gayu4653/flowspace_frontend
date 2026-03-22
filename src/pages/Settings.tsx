import React, { useState, useEffect, useRef } from 'react';
import {
  User, Building2, Bell, Shield,
  Camera, Save, Check, X, Trash2, UserPlus, Crown,
  KeyRound, Eye, EyeOff, Plus, ChevronRight,
  Globe, Lock, Users, ArrowLeftRight, Zap,
} from 'lucide-react';
import useAuthStore from '../store/authStore';
import useWorkspaceStore from '../store/workspaceStore';
import { Input } from '../components/ui/Input';
import { Button } from '../components/ui/Button';
import { cn } from '../utils/cn';
import { usersApi, workspaceApi, notificationsApi } from '../api';
import type { ApiWorkspace, ApiMember, NotificationPreferences } from '../api/types';
import toast from 'react-hot-toast';

type SettingsTab = 'Profile' | 'Workspace' | 'Notifications' | 'Security';

const TABS: { label: SettingsTab; icon: React.ReactNode; desc: string }[] = [
  { label: 'Profile', icon: <User size={16} />, desc: 'Personal info & avatar' },
  { label: 'Workspace', icon: <Building2 size={16} />, desc: 'Team & workspace config' },
  // { label: 'Notifications', icon: <Bell size={16} />, desc: 'Alert preferences' },
  { label: 'Security', icon: <Shield size={16} />, desc: 'Password & 2FA' },
];

const Settings: React.FC = () => {
  const [activeTab, setActiveTab] = useState<SettingsTab>('Profile');

  return (
    <div className="flex h-full overflow-hidden">
      <div className="w-60 border-r border-slate-100 bg-white shrink-0 pt-6 overflow-y-auto">
        <div className="px-4 mb-4">
          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest px-3">Settings</p>
        </div>
        <nav className="px-2 space-y-0.5">
          {TABS.map(({ label, icon, desc }) => (
            <button key={label} onClick={() => setActiveTab(label)}
              className={cn('w-full flex items-center gap-3 px-3 py-3 rounded-xl text-left transition-all',
                activeTab === label ? 'bg-primary text-white shadow-md shadow-primary/25' : 'text-slate-600 hover:bg-slate-100')}>
              <span className={cn('shrink-0', activeTab === label ? 'text-white' : 'text-slate-400')}>{icon}</span>
              <div>
                <p className={cn('text-xs font-bold', activeTab === label ? 'text-white' : 'text-slate-700')}>{label}</p>
                <p className={cn('text-[10px]', activeTab === label ? 'text-white/70' : 'text-slate-400')}>{desc}</p>
              </div>
            </button>
          ))}
        </nav>
      </div>

      <div className="flex-1 overflow-y-auto p-8 bg-[#F6F5F8]">
        {activeTab === 'Profile' && <ProfileTab />}
        {activeTab === 'Workspace' && <WorkspaceTab />}
        {activeTab === 'Notifications' && <NotificationsTab />}
        {activeTab === 'Security' && <SecurityTab />}
      </div>
    </div>
  );
};

/* ─── Profile Tab ─────────────────────────────────────────────────────────── */
const ProfileTab: React.FC = () => {
  const { user, setAuth, token } = useAuthStore();
  const fileRef = useRef<HTMLInputElement>(null);
  const [name, setName] = useState(user?.name ?? '');
  const [title, setTitle] = useState('');
  const [timezone, setTz] = useState('Asia/Kolkata (IST)');
  const [language, setLang] = useState('English (US)');
  const [avatar, setAvatar] = useState(user?.avatar ?? null);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    usersApi.getMe().then(u => {
      setName(u.name);
      setTitle(u.title ?? '');
      setTz(u.timezone ?? 'Asia/Kolkata (IST)');
      setLang(u.language ?? 'English (US)');
      setAvatar(u.profile_photo ?? null);
    }).catch(() => { });
  }, []);
  const [uploading, setUploading] = useState(false);
  const handleAvatarChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const updated = await usersApi.uploadAvatar(file);
      setAvatar(updated.profile_photo ?? null);
      if (user && token) setAuth({ ...user, avatar: updated.profile_photo ?? undefined }, token);
      toast.success('Avatar updated');
    } catch { toast.error('Failed to upload avatar'); }
    finally { setUploading(false); }
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const updated = await usersApi.updateMe({ name, title, timezone, language });
      if (user && token) setAuth({ ...user, name: updated.name }, token);
      setSaved(true);
      setTimeout(() => setSaved(false), 2500);
      toast.success('Profile saved');
    } catch { toast.error('Failed to save'); }
    finally { setSaving(false); }
  };

  const avatarUrl = avatar
    ? (avatar.startsWith('/uploads') ? `${import.meta.env.VITE_API_BASE_URL}${avatar}` : avatar)
    : null;

  return (
    <div className="max-w-2xl space-y-5">
      <SectionHeader title="Profile Settings" subtitle="Manage your personal information and preferences" />

      <div className="bg-white rounded-2xl p-6 border border-slate-100 shadow-sm">
        <p className="text-sm font-bold text-slate-700 mb-4">Profile Photo</p>
        <div className="flex items-center gap-5">
          <div className="relative">
            {avatarUrl ? (
              <img src={avatarUrl} alt="avatar" className="w-20 h-20 rounded-2xl object-cover border-2 border-slate-100 shadow-sm" />
            ) : (
              <div className="w-20 h-20 rounded-2xl bg-primary/20 text-primary font-bold text-2xl flex items-center justify-center border-2 border-slate-100">
                {name?.[0]?.toUpperCase() ?? 'U'}
              </div>
            )}

            {/* Loader overlay */}
            {uploading && (
              <div className="absolute inset-0 rounded-2xl bg-black/40 flex items-center justify-center">
                <svg className="animate-spin w-6 h-6 text-white" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z" />
                </svg>
              </div>
            )}

            <button
              onClick={() => !uploading && fileRef.current?.click()}
              disabled={uploading}
              className="absolute -bottom-1.5 -right-1.5 w-7 h-7 bg-primary text-white rounded-full flex items-center justify-center shadow-md hover:bg-primary/90 transition-colors disabled:opacity-50">
              <Camera size={13} />
            </button>
            <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={handleAvatarChange} />
          </div>
          <div>
            <p className="text-sm font-semibold text-slate-700">Upload new photo</p>
            <p className="text-xs text-slate-400 mt-0.5 mb-3">PNG, JPG up to 5 MB</p>
            <button onClick={() => fileRef.current?.click()} className="px-3 py-1.5 border border-slate-200 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-50 transition-colors">
              Browse files
            </button>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-2xl p-6 border border-slate-100 shadow-sm space-y-4">
        <p className="text-sm font-bold text-slate-700">Personal Information</p>
        <div className="grid grid-cols-2 gap-4">
          <Input label="Display Name" value={name} onChange={e => setName(e.target.value)} />
          <Input label="Email Address" type="email" value={user?.email ?? ''} disabled className="opacity-60 cursor-not-allowed" />
        </div>
        <Input label="Role / Title" value={title} onChange={e => setTitle(e.target.value)} placeholder="e.g. Product Designer" />
        <div className="grid grid-cols-2 gap-4">
          <SelectField label="Timezone" value={timezone} onChange={setTz}
            options={['Asia/Kolkata (IST)', 'America/New_York (EST)', 'Europe/London (GMT)', 'America/Los_Angeles (PST)']} />
          <SelectField label="Language" value={language} onChange={setLang}
            options={['English (US)', 'Hindi', 'French', 'German', 'Spanish']} />
        </div>
        <div className="flex items-center gap-3 pt-2">
          <Button onClick={handleSave} loading={saving}>
            {saved ? <><Check size={14} /> Saved!</> : <><Save size={14} /> Save Changes</>}
          </Button>
          <Button variant="outline" onClick={() => { }}>Cancel</Button>
        </div>
      </div>
    </div>
  );
};

/* ─── Workspace Tab ──────────────────────────────────────────────────────── */

const VISIBILITY_ICONS: Record<string, React.ReactNode> = {
  team: <Users size={12} />,
  public: <Globe size={12} />,
  private: <Lock size={12} />,
};

const WorkspaceTab: React.FC = () => {
  const { workspace: activeWs, allWorkspaces, loadAllWorkspaces, switchWorkspace } = useWorkspaceStore();

  const [selectedWs, setSelectedWs] = useState<ApiWorkspace | null>(null);
  const [members, setMembers] = useState<ApiMember[]>([]);
  const [wsName, setWsName] = useState('');
  const [visibility, setVis] = useState('team');
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [switching, setSwitching] = useState<string | null>(null); // tracks which ws is being switched to

  const [showCreate, setShowCreate] = useState(false);
  const [newWsName, setNewWsName] = useState('');
  const [newWsVis, setNewWsVis] = useState('team');
  const [creating, setCreating] = useState(false);

  const [inviteEmail, setInviteEmail] = useState('');
  const [inviting, setInviting] = useState(false);
  const [inviteResult, setInviteResult] = useState<string | null>(null);
  const [loadingMembers, setLoadingMembers] = useState(false);

  useEffect(() => { loadAllWorkspaces(); }, []);

  useEffect(() => {
    if (allWorkspaces.length > 0 && !selectedWs) {
      selectWorkspace(activeWs ?? allWorkspaces[0]);
    }
  }, [allWorkspaces]);

  const selectWorkspace = async (ws: ApiWorkspace) => {
    setSelectedWs(ws);
    setWsName(ws.name);
    setVis(ws.visibility);
    setInviteResult(null);
    setInviteEmail('');
    setLoadingMembers(true);
    try {
      const m = await workspaceApi.getMembers(ws._id);
      setMembers(m);
    } catch { setMembers([]); }
    finally { setLoadingMembers(false); }
  };

  // ── Switch active workspace ───────────────────────────────────────────────
  const handleSwitch = (ws: ApiWorkspace) => {
    if (ws._id === activeWs?._id) return;           // already active
    setSwitching(ws._id);
    // switchWorkspace is synchronous (updates store state)
    switchWorkspace(ws);
    setTimeout(() => setSwitching(null), 600);       // brief visual feedback
    toast.success(`Switched to "${ws.name}"`);
  };

  const handleSave = async () => {
    if (!selectedWs) return;
    setSaving(true);
    try {
      const updated = await workspaceApi.update({ _id: selectedWs._id, name: wsName, visibility });
      setSelectedWs(updated);
      await loadAllWorkspaces();
      if (activeWs?._id === updated._id) switchWorkspace(updated);
      setSaved(true);
      setTimeout(() => setSaved(false), 2500);
      toast.success('Workspace saved');
    } catch (err: any) {
      toast.error(err?.response?.data?.message ?? 'Failed to save');
    } finally { setSaving(false); }
  };

  const handleCreateWorkspace = async () => {
    if (!newWsName.trim()) { toast.error('Workspace name is required'); return; }
    setCreating(true);
    try {
      const ws = await workspaceApi.create({ name: newWsName.trim(), visibility: newWsVis });
      toast.success(`Workspace "${ws.name}" created`);
      setNewWsName(''); setNewWsVis('team'); setShowCreate(false);
      await loadAllWorkspaces();
      selectWorkspace(ws);
    } catch (err: any) {
      toast.error(err?.response?.data?.message ?? 'Failed to create workspace');
    } finally { setCreating(false); }
  };

  const handleInvite = async () => {
    if (!inviteEmail.trim() || !inviteEmail.includes('@')) { toast.error('Enter a valid email'); return; }
    if (!selectedWs) return;
    setInviting(true); setInviteResult(null);
    try {
      const res = await workspaceApi.invite({ emailid: inviteEmail, workspace_id: selectedWs._id });
      const msg = res.defaultPassword ? `${res.message}. Default password: ${res.defaultPassword}` : res.message;
      setInviteResult(msg ?? 'Invited!');
      setInviteEmail('');
      const m = await workspaceApi.getMembers(selectedWs._id);
      setMembers(m);
    } catch (err: any) {
      toast.error(err?.response?.data?.message ?? 'Invite failed');
    } finally { setInviting(false); }
  };

  const handleRemove = async (userId: string) => {
    if (!selectedWs || !confirm('Remove this member?')) return;
    try {
      await workspaceApi.removeMember(userId, selectedWs._id);
      setMembers(prev => prev.filter(m => m.user_id._id !== userId));
      toast.success('Member removed');
    } catch { toast.error('Failed to remove'); }
  };

  const handleMakeAdmin = async (userId: string, currentRole: string) => {
    if (!selectedWs) return;
    const newRole = currentRole === 'admin' ? 'member' : 'admin';
    try {
      await workspaceApi.updateMemberRole(userId, newRole as 'admin' | 'member', selectedWs._id);
      setMembers(prev => prev.map(m => m.user_id._id === userId ? { ...m, role: newRole as 'admin' | 'member' } : m));
      toast.success(`Role updated to ${newRole}`);
    } catch { toast.error('Failed to update role'); }
  };

  return (
    <div className="max-w-2xl space-y-5">
      {/* Header */}
      <div className="flex items-start justify-between">
        <SectionHeader title="Workspace Settings" subtitle="Switch, create and configure your workspaces" />
        <button
          onClick={() => setShowCreate(v => !v)}
          className="flex items-center gap-1.5 px-3 py-2 bg-primary text-white text-xs font-semibold rounded-xl hover:bg-primary/90 transition-colors shadow-sm shadow-primary/20 shrink-0">
          <Plus size={13} /> New Workspace
        </button>
      </div>

      {/* Create workspace form */}
      {showCreate && (
        <div className="bg-white rounded-2xl p-5 border border-primary/20 shadow-sm space-y-4">
          <p className="text-sm font-bold text-slate-700">Create New Workspace</p>
          <div className="grid grid-cols-2 gap-3">
            <Input label="Workspace Name" value={newWsName} onChange={e => setNewWsName(e.target.value)}
              placeholder="e.g. Design Team"
              onKeyDown={e => { if (e.key === 'Enter') handleCreateWorkspace(); }} />
            <SelectField label="Visibility" value={newWsVis} onChange={setNewWsVis} options={['team', 'public', 'private']} />
          </div>
          <div className="flex gap-2 pt-1">
            <Button onClick={handleCreateWorkspace} loading={creating}><Plus size={13} /> Create</Button>
            <Button variant="outline" onClick={() => { setShowCreate(false); setNewWsName(''); }}>Cancel</Button>
          </div>
        </div>
      )}

      {/* ── Workspace list with inline Switch button ────────────────────── */}
      {allWorkspaces.length > 0 && (
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
          <div className="px-6 py-3.5 border-b border-slate-50">
            <p className="text-sm font-bold text-slate-700">
              Your Workspaces{' '}
              <span className="text-slate-400 font-normal">({allWorkspaces.length})</span>
            </p>
          </div>

          <div className="divide-y divide-slate-50">
            {allWorkspaces.map(ws => {
              const isActive = activeWs?._id === ws._id;
              const isSelected = selectedWs?._id === ws._id;
              const isSwitching = switching === ws._id;

              return (
                <div
                  key={ws._id}
                  className={cn(
                    'flex items-center gap-3 px-5 py-3.5 transition-colors',
                    isSelected ? 'bg-primary/5' : 'hover:bg-slate-50/80',
                  )}>

                  {/* Avatar */}
                  <div
                    onClick={() => selectWorkspace(ws)}
                    className={cn(
                      'w-9 h-9 rounded-xl flex items-center justify-center font-bold text-sm shrink-0 cursor-pointer transition-colors',
                      isActive ? 'bg-primary text-white' : isSelected ? 'bg-primary/20 text-primary' : 'bg-slate-100 text-slate-600',
                    )}>
                    {ws.name[0]?.toUpperCase()}
                  </div>

                  {/* Name + meta — clicking opens edit panel */}
                  <div className="flex-1 min-w-0 cursor-pointer" onClick={() => selectWorkspace(ws)}>
                    <div className="flex items-center gap-2">
                      <p className={cn(
                        'text-sm font-semibold truncate',
                        isActive ? 'text-primary' : 'text-slate-800',
                      )}>
                        {ws.name}
                      </p>
                      {isActive && (
                        <span className="flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 bg-primary/10 text-primary rounded-full shrink-0">
                          <Zap size={9} fill="currentColor" /> Active
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-1.5 mt-0.5">
                      <span className="text-slate-400">{VISIBILITY_ICONS[ws.visibility]}</span>
                      <span className="text-[11px] text-slate-400 capitalize">{ws.visibility}</span>
                      <span className="text-slate-300 text-[10px]">·</span>
                      <span className="text-[11px] text-slate-400">
                        {ws.members.length} member{ws.members.length !== 1 ? 's' : ''}
                      </span>
                    </div>
                  </div>

                  {/* Switch button — only shown for non-active workspaces */}
                  {!isActive && (
                    <button
                      onClick={() => handleSwitch(ws)}
                      disabled={!!switching}
                      className={cn(
                        'flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all shrink-0',
                        isSwitching
                          ? 'border-primary bg-primary text-white'
                          : 'border-slate-200 text-slate-500 hover:border-primary hover:text-primary hover:bg-primary/5',
                        'disabled:opacity-50',
                      )}>
                      {isSwitching
                        ? <><Check size={11} /> Switched!</>
                        : <><ArrowLeftRight size={11} /> Switch</>}
                    </button>
                  )}

                  {/* Edit chevron */}
                  <ChevronRight
                    size={14}
                    onClick={() => selectWorkspace(ws)}
                    className={cn(
                      'shrink-0 cursor-pointer transition-colors',
                      isSelected ? 'text-primary' : 'text-slate-300 hover:text-slate-500',
                    )}
                  />
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ── Edit panel for selected workspace ──────────────────────────── */}
      {selectedWs && (
        <>
          {/* Workspace details */}
          <div className="bg-white rounded-2xl p-6 border border-slate-100 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <p className="text-sm font-bold text-slate-700">Edit — {selectedWs.name}</p>
              <span className="text-xs text-slate-400 font-mono bg-slate-50 px-2 py-1 rounded-lg">
                ID: {selectedWs._id.slice(-8)}
              </span>
            </div>
            <Input label="Workspace Name" value={wsName} onChange={e => setWsName(e.target.value)} />
            <SelectField label="Visibility" value={visibility} onChange={setVis} options={['team', 'public', 'private']} />
            <div className="flex items-center gap-3 pt-2">
              <Button onClick={handleSave} loading={saving}>
                {saved ? <><Check size={14} /> Saved!</> : <><Save size={14} /> Save Changes</>}
              </Button>
              {/* Switch shortcut inside the edit panel too */}
              {activeWs?._id !== selectedWs._id && (
                <button
                  onClick={() => handleSwitch(selectedWs)}
                  className="flex items-center gap-1.5 px-3 py-2 border border-primary text-primary text-xs font-semibold rounded-xl hover:bg-primary/5 transition-colors">
                  <ArrowLeftRight size={12} /> Switch to this workspace
                </button>
              )}
            </div>
          </div>

          {/* Invite member */}
          <div className="bg-white rounded-2xl p-6 border border-slate-100 shadow-sm space-y-4">
            <p className="text-sm font-bold text-slate-700">Invite Member</p>
            <p className="text-xs text-slate-400">
              Enter an email to invite. A new account will be created with a default password if the user doesn't exist.
            </p>
            <div className="flex gap-2">
              <input
                value={inviteEmail}
                onChange={e => setInviteEmail(e.target.value)}
                onKeyDown={e => { if (e.key === 'Enter') handleInvite(); }}
                placeholder="colleague@company.com"
                className="flex-1 px-4 py-2.5 border border-slate-200 rounded-xl text-sm text-slate-700 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-primary/30"
              />
              <button
                onClick={handleInvite}
                disabled={inviting}
                className="flex items-center gap-1.5 px-4 py-2.5 bg-primary text-white text-sm font-semibold rounded-xl hover:bg-primary/90 disabled:opacity-60 transition-colors shadow-sm shadow-primary/20">
                <UserPlus size={14} /> {inviting ? 'Inviting...' : 'Invite'}
              </button>
            </div>
            {inviteResult && (
              <div className="bg-green-50 border border-green-200 rounded-xl px-4 py-3 text-sm text-green-700 font-medium">
                ✓ {inviteResult}
              </div>
            )}
          </div>

          {/* Members list */}
          <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-50">
              <p className="text-sm font-bold text-slate-700">
                Team Members <span className="text-slate-400 font-normal">({members.length})</span>
              </p>
            </div>

            {loadingMembers ? (
              <div className="divide-y divide-slate-50">
                {[1, 2, 3].map(i => (
                  <div key={i} className="flex items-center gap-4 px-6 py-4 animate-pulse">
                    <div className="w-9 h-9 rounded-full bg-slate-100 shrink-0" />
                    <div className="flex-1 space-y-1.5">
                      <div className="h-3 bg-slate-100 rounded w-32" />
                      <div className="h-2.5 bg-slate-100 rounded w-48" />
                    </div>
                    <div className="w-16 h-6 bg-slate-100 rounded-full" />
                  </div>
                ))}
              </div>
            ) : members.length === 0 ? (
              <div className="px-6 py-8 text-center text-sm text-slate-400">No members yet</div>
            ) : (
              <div className="divide-y divide-slate-50">
                {members.map(m => {
                  const photoUrl = m.user_id.profile_photo
                    ? (m.user_id.profile_photo.startsWith('/uploads')
                      ? `${import.meta.env.VITE_API_BASE_URL}${m.user_id.profile_photo}`
                      : m.user_id.profile_photo)
                    : null;
                  return (
                    <div key={m.user_id._id} className="flex items-center gap-4 px-6 py-3.5">
                      {photoUrl ? (
                        <img src={photoUrl} alt="" className="w-9 h-9 rounded-full object-cover shrink-0" />
                      ) : (
                        <div className="w-9 h-9 rounded-full bg-primary/20 text-primary font-bold text-sm flex items-center justify-center shrink-0">
                          {m.user_id.name?.[0]?.toUpperCase() ?? 'U'}
                        </div>
                      )}
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-semibold text-slate-800 truncate">{m.user_id.name}</p>
                        <p className="text-xs text-slate-400 truncate">{m.user_id.emailid}</p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          onClick={() => handleMakeAdmin(m.user_id._id, m.role)}
                          title={m.role === 'admin' ? 'Demote to member' : 'Promote to admin'}
                          className={cn(
                            'text-[11px] font-bold px-2.5 py-1 rounded-full transition-colors',
                            m.role === 'admin'
                              ? 'bg-primary/10 text-primary hover:bg-primary/20'
                              : 'bg-slate-100 text-slate-500 hover:bg-slate-200',
                          )}>
                          {m.role === 'admin'
                            ? <span className="flex items-center gap-1"><Crown size={10} /> Admin</span>
                            : 'Member'}
                        </button>
                        {m.role !== 'admin' && (
                          <button
                            onClick={() => handleRemove(m.user_id._id)}
                            className="w-7 h-7 flex items-center justify-center rounded-lg text-slate-300 hover:bg-red-50 hover:text-red-400 transition-colors">
                            <Trash2 size={13} />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
};

/* ─── Notifications Tab ──────────────────────────────────────────────────── */
const NotificationsTab: React.FC = () => {
  const [prefs, setPrefs] = useState<NotificationPreferences | null>(null);
  const [saving, setSaving] = useState<string | null>(null);

  useEffect(() => {
    notificationsApi.getPreferences().then(setPrefs).catch(() => { });
  }, []);

  const toggle = async (key: keyof NotificationPreferences) => {
    if (!prefs) return;
    const updated = { ...prefs, [key]: !prefs[key] };
    setPrefs(updated);
    setSaving(key as string);
    try {
      await notificationsApi.updatePreferences({ [key]: updated[key] });
    } catch { toast.error('Failed to update preference'); setPrefs(prefs); }
    finally { setSaving(null); }
  };

  const rows: { key: keyof NotificationPreferences; label: string; desc: string }[] = [
    { key: 'email_digest', label: 'Email Digest', desc: 'Daily summary of activity sent to your email' },
    { key: 'task_assigned', label: 'Task Assigned', desc: 'When a task is assigned to you' },
    { key: 'mentions', label: 'Mentions', desc: 'When someone @mentions you' },
    { key: 'status_change', label: 'Status Changes', desc: 'When task statuses change' },
    { key: 'new_comment', label: 'New Comments', desc: 'When someone comments on your tasks' },
    { key: 'file_uploads', label: 'File Uploads', desc: 'When files are added to a task' },
    { key: 'weekly_report', label: 'Weekly Report', desc: 'Weekly productivity summary every Monday' },
  ];

  if (!prefs) return (
    <div className="max-w-2xl space-y-5">
      <SectionHeader title="Notification Preferences" subtitle="Control how and when you receive notifications" />
      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6 space-y-4">
        {rows.map(r => (
          <div key={r.key} className="animate-pulse flex items-center justify-between py-2">
            <div className="space-y-1.5"><div className="h-3 bg-slate-100 rounded w-32" /><div className="h-2.5 bg-slate-100 rounded w-52" /></div>
            <div className="w-11 h-6 bg-slate-100 rounded-full" />
          </div>
        ))}
      </div>
    </div>
  );

  return (
    <div className="max-w-2xl space-y-5">
      <SectionHeader title="Notification Preferences" subtitle="Control how and when you receive notifications" />
      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden divide-y divide-slate-50">
        {rows.map(({ key, label, desc }) => (
          <div key={key} className="flex items-center justify-between px-6 py-4">
            <div>
              <p className="text-sm font-semibold text-slate-800">{label}</p>
              <p className="text-xs text-slate-400 mt-0.5">{desc}</p>
            </div>
            <button
              onClick={() => toggle(key)}
              disabled={saving === key}
              role="switch"
              aria-checked={!!prefs[key]}
              className={cn(
                'relative inline-flex items-center w-11 h-6 rounded-full transition-colors duration-200 ease-in-out shrink-0 focus:outline-none focus:ring-2 focus:ring-primary/30 focus:ring-offset-2',
                prefs[key] ? 'bg-primary' : 'bg-slate-200',
                saving === key && 'opacity-60 cursor-wait',
              )}>
              <span className={cn(
                'inline-block w-5 h-5 bg-white rounded-full shadow-md transform transition-transform duration-200 ease-in-out',
                prefs[key] ? 'translate-x-[22px]' : 'translate-x-[2px]',
              )} />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
};

/* ─── Security Tab ───────────────────────────────────────────────────────── */
const SecurityTab: React.FC = () => {
  const { user, setAuth, token } = useAuthStore();
  const [currentPw, setCurrentPw] = useState('');
  const [newPw, setNewPw] = useState('');
  const [confirmPw, setConfirmPw] = useState('');
  const [showCur, setShowCur] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [pwSaving, setPwSaving] = useState(false);
  const [twoFA, setTwoFA] = useState(false);
  const [tfaSaving, setTfaSaving] = useState(false);

  useEffect(() => {
    usersApi.getMe().then(u => setTwoFA(u.two_factor_enabled ?? false)).catch(() => { });
  }, []);

  const handleChangePassword = async () => {
    if (!currentPw || !newPw) { toast.error('Fill in all password fields'); return; }
    if (newPw.length < 6) { toast.error('New password must be at least 6 characters'); return; }
    if (newPw !== confirmPw) { toast.error('Passwords do not match'); return; }
    setPwSaving(true);
    try {
      await usersApi.changePassword(currentPw, newPw);
      setCurrentPw(''); setNewPw(''); setConfirmPw('');
      toast.success('Password updated successfully');
    } catch (err: any) {
      toast.error(err?.response?.data?.message ?? 'Failed to update password');
    } finally { setPwSaving(false); }
  };

  const handleToggle2FA = async () => {
    setTfaSaving(true);
    try {
      const updated = await usersApi.updateMe({ two_factor_enabled: !twoFA });
      setTwoFA(updated.two_factor_enabled ?? false);
      if (user && token) setAuth({ ...user }, token);
      toast.success(!twoFA ? '2FA enabled. OTP required at next login.' : '2FA disabled');
    } catch { toast.error('Failed to update 2FA'); }
    finally { setTfaSaving(false); }
  };

  return (
    <div className="max-w-2xl space-y-5">
      <SectionHeader title="Security" subtitle="Manage your password and authentication settings" />

      <div className="bg-white rounded-2xl p-6 border border-slate-100 shadow-sm space-y-4">
        <p className="text-sm font-bold text-slate-700">Change Password</p>
        <div className="relative">
          <Input label="Current Password" type={showCur ? 'text' : 'password'} value={currentPw} onChange={e => setCurrentPw(e.target.value)} placeholder="Enter current password"
            rightIcon={<button type="button" onClick={() => setShowCur(p => !p)} className="text-slate-400 hover:text-slate-600">{showCur ? <EyeOff size={15} /> : <Eye size={15} />}</button>} />
        </div>
        <div className="relative">
          <Input label="New Password" type={showNew ? 'text' : 'password'} value={newPw} onChange={e => setNewPw(e.target.value)} placeholder="Enter new password (min. 6 chars)"
            rightIcon={<button type="button" onClick={() => setShowNew(p => !p)} className="text-slate-400 hover:text-slate-600">{showNew ? <EyeOff size={15} /> : <Eye size={15} />}</button>} />
        </div>
        <Input label="Confirm New Password" type="password" value={confirmPw} onChange={e => setConfirmPw(e.target.value)} placeholder="Confirm new password" />
        <Button onClick={handleChangePassword} loading={pwSaving}><Save size={14} /> Update Password</Button>
      </div>

      <div className="bg-white rounded-2xl p-6 border border-slate-100 shadow-sm">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className={cn('w-10 h-10 rounded-xl flex items-center justify-center', twoFA ? 'bg-green-100' : 'bg-slate-100')}>
              <KeyRound size={18} className={twoFA ? 'text-green-600' : 'text-slate-500'} />
            </div>
            <div>
              <p className="text-sm font-bold text-slate-700">Two-Factor Authentication</p>
              <p className="text-xs text-slate-400 mt-0.5">
                {twoFA ? 'Enabled — OTP required at login' : 'Add an extra layer of security to your account'}
              </p>
            </div>
          </div>
          <button onClick={handleToggle2FA} disabled={tfaSaving}
            className={cn('px-4 py-2 text-sm font-semibold rounded-xl transition-colors border disabled:opacity-60',
              twoFA ? 'border-red-200 text-red-600 hover:bg-red-50' : 'border-primary text-primary hover:bg-primary/5')}>
            {tfaSaving ? '...' : twoFA ? 'Disable 2FA' : 'Enable 2FA'}
          </button>
        </div>
        {twoFA && (
          <div className="mt-4 bg-green-50 border border-green-200 rounded-xl px-4 py-3 text-xs text-green-700 font-medium">
            2FA is active. You'll be prompted for a verification code when you sign in.
          </div>
        )}
      </div>
    </div>
  );
};

/* ─── Shared Helpers ─────────────────────────────────────────────────────── */
const SectionHeader: React.FC<{ title: string; subtitle: string }> = ({ title, subtitle }) => (
  <div>
    <h1 className="text-xl font-bold text-slate-900">{title}</h1>
    <p className="text-sm text-slate-400 mt-0.5">{subtitle}</p>
  </div>
);

const SelectField: React.FC<{ label: string; value: string; onChange: (v: string) => void; options: string[] }> = ({ label, value, onChange, options }) => (
  <div className="flex flex-col gap-1.5">
    <label className="text-sm font-bold text-slate-700">{label}</label>
    <select value={value} onChange={e => onChange(e.target.value)}
      className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-primary/30">
      {options.map(o => <option key={o}>{o}</option>)}
    </select>
  </div>
);

export default Settings;
