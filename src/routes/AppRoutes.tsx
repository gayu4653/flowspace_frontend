import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import useAuthStore from '../store/authStore';
import AppLayout from '../components/layout/AppLayout';

import Login    from '../pages/Login';
import Signup   from '../pages/Signup';
import Dashboard    from '../pages/Dashboard';
import Inbox        from '../pages/Inbox';
import Notifications from '../pages/Notifications';
import Docs         from '../pages/Docs';
import Meeting      from '../pages/Meeting';
import Settings     from '../pages/Settings';
import Support      from '../pages/Support';

import BoardView    from '../pages/Tasks/BoardView';
import ListView     from '../pages/Tasks/ListView';
import CalendarView from '../pages/Tasks/CalendarView';
import Overview     from '../pages/Tasks/Overview';

const Guard: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const token = useAuthStore(s => s.token);
  return token ? <>{children}</> : <Navigate to="/login" replace />;
};

const AppRoutes: React.FC = () => (
  <BrowserRouter>
    <Routes>
      <Route path="/login"  element={<Login />} />
      <Route path="/signup" element={<Signup />} />
      <Route path="/" element={<Guard><AppLayout /></Guard>}>
        <Route index              element={<Dashboard />} />
        <Route path="inbox"       element={<Inbox />} />
        <Route path="calendar"    element={<CalendarView />} />
        <Route path="notifications" element={<Notifications />} />
        <Route path="docs"        element={<Docs />} />
        <Route path="meeting"     element={<Meeting />} />
        <Route path="settings"    element={<Settings />} />
        <Route path="support"     element={<Support />} />
        <Route path="tasks"       element={<Navigate to="/tasks/board" replace />} />
        <Route path="tasks/overview" element={<Overview />} />
        <Route path="tasks/board"    element={<BoardView />} />
        <Route path="tasks/list"     element={<ListView />} />
        <Route path="tasks/table"    element={<ListView />} />
        <Route path="tasks/timeline" element={<CalendarView />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  </BrowserRouter>
);

export default AppRoutes;
