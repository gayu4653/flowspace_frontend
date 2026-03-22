import React, { useState } from 'react';
import { X, Mail, Send, Check, UserPlus } from 'lucide-react';
import { workspaceApi } from '../../api';
import toast from 'react-hot-toast';

interface InviteModalProps { onClose: () => void }

const InviteModal: React.FC<InviteModalProps> = ({ onClose }) => {
  const [email,   setEmail]   = useState('');
  const [sending, setSending] = useState(false);
  const [result,  setResult]  = useState<{ message: string; defaultPassword?: string } | null>(null);
  const [error,   setError]   = useState('');

  const isValid = (e: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e);

  const handleSend = async () => {
    const e = email.trim();
    if (!e) { setError('Enter an email address'); return; }
    if (!isValid(e)) { setError('Enter a valid email address'); return; }
    setSending(true); setError('');
    try {
      const res = await workspaceApi.invite({ emailid: e });
      setResult({ message: res.message ?? 'Invited!', defaultPassword: res.defaultPassword });
      toast.success('Invitation sent!');
    } catch (err: any) {
      setError(err?.response?.data?.message ?? 'Failed to send invite');
    } finally {
      setSending(false);
    }
  };

  return (
    <>
      <div className="fixed inset-0 bg-black/30 z-50 backdrop-blur-sm" onClick={onClose} />
      <div className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-50 bg-white rounded-2xl shadow-2xl w-full max-w-md p-6 border border-slate-100">
        <div className="flex items-center justify-between mb-5">
          <div>
            <h2 className="text-base font-bold text-slate-900">Invite Member</h2>
            <p className="text-xs text-slate-400 mt-0.5">Invite someone to collaborate on FlowSpace</p>
          </div>
          <button onClick={onClose} className="w-8 h-8 flex items-center justify-center rounded-xl text-slate-400 hover:bg-slate-100 transition-colors">
            <X size={16} />
          </button>
        </div>

        {result ? (
          <div className="flex flex-col items-center py-6">
            <div className="w-14 h-14 bg-green-100 rounded-full flex items-center justify-center mb-3">
              <Check size={28} className="text-green-500" />
            </div>
            <p className="font-bold text-slate-900 mb-1">Invitation Sent!</p>
            <p className="text-sm text-slate-500 text-center mb-4">{result.message}</p>
            {result.defaultPassword && (
              <div className="w-full bg-amber-50 border border-amber-200 rounded-xl px-4 py-3 text-sm text-amber-800 text-center">
                <p className="font-semibold mb-0.5">New account created</p>
                <p className="text-xs">Default password: <span className="font-bold font-mono bg-amber-100 px-1.5 py-0.5 rounded">{result.defaultPassword}</span></p>
                <p className="text-xs mt-1 opacity-70">Share this with the invitee so they can log in.</p>
              </div>
            )}
            <button onClick={onClose} className="mt-5 px-5 py-2 bg-primary text-white text-sm font-semibold rounded-xl hover:bg-primary/90 transition-colors">
              Done
            </button>
          </div>
        ) : (
          <>
            <div className="mb-4">
              <label className="text-xs font-bold text-slate-600 block mb-1.5">Email Address</label>
              <div className={`flex items-center border rounded-xl overflow-hidden focus-within:ring-2 focus-within:ring-primary/25 ${error ? 'border-red-300' : 'border-slate-200'}`}>
                <span className="pl-3 text-slate-400"><Mail size={15} /></span>
                <input
                  value={email}
                  onChange={e => { setEmail(e.target.value); setError(''); }}
                  onKeyDown={e => { if (e.key === 'Enter') handleSend(); }}
                  placeholder="colleague@company.com"
                  className="flex-1 px-3 py-2.5 text-sm text-slate-700 placeholder:text-slate-400 focus:outline-none bg-transparent"
                />
              </div>
              {error && <p className="text-xs text-red-500 mt-1.5 flex items-center gap-1"><span>⚠</span>{error}</p>}
              <p className="text-xs text-slate-400 mt-2">
                If this email isn't registered, a new account will be created with a default password.
              </p>
            </div>

            <div className="flex gap-2">
              <button onClick={onClose} className="flex-1 py-2.5 border border-slate-200 text-xs font-bold text-slate-600 rounded-xl hover:bg-slate-50 transition-colors">
                Cancel
              </button>
              <button onClick={handleSend} disabled={sending}
                className="flex-1 flex items-center justify-center gap-2 py-2.5 bg-primary text-white text-xs font-bold rounded-xl hover:bg-primary/90 disabled:opacity-60 transition-colors shadow-md shadow-primary/20">
                {sending ? (
                  <><span className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" /> Sending...</>
                ) : (
                  <><UserPlus size={13} /> Send Invite</>
                )}
              </button>
            </div>
          </>
        )}
      </div>
    </>
  );
};

export default InviteModal;
