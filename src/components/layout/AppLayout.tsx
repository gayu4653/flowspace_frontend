import React, { useEffect, useRef } from 'react';
import { Outlet } from 'react-router-dom';
import Sidebar from './Sidebar';
import TopBar from './TopBar';
import useWorkspaceStore from '../../store/workspaceStore';
import useNotificationStore from '../../store/notificationStore';

const POLL_INTERVAL_MS = 15_000; // 15 seconds

const AppLayout: React.FC = () => {
  const { loadWorkspace, loadAllWorkspaces, workspaceId } = useWorkspaceStore();
  const { fetchAll, poll, setWorkspaceId } = useNotificationStore();
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Initial workspace load
  useEffect(() => {
    loadWorkspace().then(() => loadAllWorkspaces());
  }, []);

  // When workspaceId changes: update notification store and do a full fetch
  useEffect(() => {
    setWorkspaceId(workspaceId);
  }, [workspaceId]);

  // Start polling — runs every 15s, only triggers full fetch when count increases
  useEffect(() => {
    // Initial full fetch after workspace is set
    if (workspaceId !== undefined) {
      fetchAll();
    }

    // Start poll interval
    pollRef.current = setInterval(() => {
      poll();
    }, POLL_INTERVAL_MS);

    return () => {
      if (pollRef.current) clearInterval(pollRef.current);
    };
  }, [workspaceId]);

  return (
    <div className="flex h-screen overflow-hidden bg-[#F6F5F8]">
      <Sidebar />
      <div className="flex flex-col flex-1 overflow-hidden">
        <TopBar />
        <main className="flex-1 overflow-y-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default AppLayout;
