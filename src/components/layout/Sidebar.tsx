import React, { useEffect, useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard, Inbox, Calendar, CheckSquare,
  FileText, Users, Settings, HelpCircle, LogOut,
  Plus, ChevronDown, Bell, Zap,
} from 'lucide-react';
import { cn } from '../../utils/cn';
import useAuthStore from '../../store/authStore';
import { inboxApi, notificationsApi } from '../../api';

const Sidebar: React.FC = () => {
  const { user, logout } = useAuthStore();
  const navigate = useNavigate();
  const [inboxCount, setInboxCount]   = useState(0);
  const [notifCount, setNotifCount]   = useState(0);

  useEffect(() => {
    // Load unread counts
    const loadCounts = async () => {
      try {
        const [msgs, notifs] = await Promise.all([
          inboxApi.getAll(),
          notificationsApi.getAll(),
        ]);
        setInboxCount(msgs.filter(m => m.unread).length);
        setNotifCount(notifs.filter(n => !n.read).length);
      } catch { /* silent */ }
    };
    loadCounts();
    // Refresh every 60 seconds
    const interval = setInterval(loadCounts, 60000);
    return () => clearInterval(interval);
  }, []);

  const NAV_GROUPS = [
    { label: 'Menu', items: [
      { name: 'Dashboard',     path: '/',              icon: <LayoutDashboard size={16} /> },
      { name: 'Inbox',         path: '/inbox',         icon: <Inbox size={16} />, badge: inboxCount },
      { name: 'Calendar',      path: '/calendar',      icon: <Calendar size={16} /> },
      { name: 'Notifications', path: '/notifications', icon: <Bell size={16} />, badge: notifCount },
    ]},
    { label: 'Team Spaces', showAdd: true, items: [
      { name: 'Tasks',   path: '/tasks/board', icon: <CheckSquare size={16} /> },
      { name: 'Docs',    path: '/docs',        icon: <FileText size={16} /> },
      { name: 'Meeting', path: '/meeting',     icon: <Users size={16} /> },
    ]},
    { label: 'Other', items: [
      { name: 'Settings', path: '/settings', icon: <Settings size={16} /> },
      { name: 'Support',  path: '/support',  icon: <HelpCircle size={16} /> },
    ]},
  ];

  const avatarSrc = user?.avatar;
  const initials  = user?.name?.slice(0, 2).toUpperCase() ?? 'U';

  return (
    <aside className="w-60 bg-white border-r border-slate-100 flex flex-col h-screen sticky top-0 overflow-y-auto shrink-0">
      {/* Logo */}
      <div className="px-5 pt-5 pb-4 flex items-center gap-2.5">
        <div className="w-8 h-8 bg-primary rounded-xl flex items-center justify-center text-white shrink-0 shadow-md shadow-primary/30">
          <Zap size={16} fill="white" />
        </div>
        <span className="text-slate-900 text-base font-bold tracking-tight">FlowSpace</span>
      </div>

      {/* User Profile */}
      <div className="mx-3 mb-5 px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-100 flex items-center gap-2.5 cursor-pointer hover:bg-slate-100 transition-colors"
        onClick={() => navigate('/settings')}>
        {avatarSrc ? (
          <img src={avatarSrc} alt={user?.name} className="w-8 h-8 rounded-full object-cover border-2 border-white shadow-sm shrink-0" onError={e => { (e.target as HTMLImageElement).style.display = 'none'; }} />
        ) : (
          <div className="w-8 h-8 rounded-full bg-primary/20 text-primary font-bold text-xs flex items-center justify-center shrink-0 border-2 border-white">
            {initials}
          </div>
        )}
        <div className="min-w-0 flex-1">
          <p className="text-slate-800 text-xs font-bold truncate">{user?.name ?? 'User'}</p>
          <p className="text-slate-400 text-[10px] truncate">{user?.email ?? ''}</p>
        </div>
        <ChevronDown size={13} className="text-slate-400 shrink-0" />
      </div>

      {/* Nav Groups */}
      <nav className="flex-1 px-3 space-y-5 pb-4">
        {NAV_GROUPS.map((group) => (
          <div key={group.label}>
            <div className="flex items-center justify-between px-2 mb-1.5">
              <span className="text-[10px] font-bold uppercase tracking-widest text-slate-400">{group.label}</span>
              {(group as any).showAdd && (
                <button className="w-5 h-5 flex items-center justify-center rounded-md text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition-colors">
                  <Plus size={13} />
                </button>
              )}
            </div>
            <ul className="space-y-0.5">
              {group.items.map((item) => (
                <li key={item.name}>
                  <NavLink to={item.path} end={item.path === '/'}
                    className={({ isActive }) => cn(
                      'flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold transition-all group relative overflow-hidden',
                      isActive ? 'bg-white text-primary shadow-sm border border-primary/15' : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                    )}>
                    {({ isActive }) => (
                      <>
                        {isActive && <span className="absolute left-0 top-1 bottom-1 w-0.5 bg-primary rounded-r-full" />}
                        <span className={cn('shrink-0', isActive ? 'text-primary' : 'text-slate-400 group-hover:text-slate-600')}>{item.icon}</span>
                        <span className="flex-1">{item.name}</span>
                        {(item as any).badge > 0 && (
                          <span className={cn('text-[10px] font-bold px-1.5 py-0.5 rounded-full',
                            isActive ? 'bg-primary/10 text-primary' : 'bg-primary text-white')}>
                            {(item as any).badge}
                          </span>
                        )}
                      </>
                    )}
                  </NavLink>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </nav>

      {/* Logout */}
      <div className="px-3 pb-5">
        <div className="h-px bg-slate-100 mb-3" />
        <button onClick={() => { logout(); navigate('/login'); }}
          className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold text-slate-500 hover:bg-red-50 hover:text-red-500 transition-colors">
          <LogOut size={15} /> Logout
        </button>
      </div>
    </aside>
  );
};

export default Sidebar;
