import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Eye, EyeOff, Mail, Lock, Zap, ArrowLeft, KeyRound } from 'lucide-react';
import { useGoogleLogin } from '@react-oauth/google';
import useAuthStore from '../store/authStore';
import { Input } from '../components/ui/Input';
import { Button } from '../components/ui/Button';
import { authApi } from '../api';

type Screen = 'login' | 'forgot-email' | 'forgot-otp' | 'forgot-reset' | 'twofa';

const GoogleIcon = () => (
  <svg className="w-4 h-4" viewBox="0 0 48 48">
    <path fill="#FFC107" d="M43.6 20.1H42V20H24v8h11.3c-1.6 4.7-6.1 8-11.3 8-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 8 3l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.7-.4-3.9z"/>
    <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 8 3l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/>
    <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2A12 12 0 0 1 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z"/>
    <path fill="#1976D2" d="M43.6 20.1H42V20H24v8h11.3a12 12 0 0 1-4.1 5.6l6.2 5.2C36.9 39.2 44 34 44 24c0-1.3-.1-2.7-.4-3.9z"/>
  </svg>
);

const Login: React.FC = () => {
  const navigate    = useNavigate();
  const { setAuth } = useAuthStore();
  const [screen,    setScreen]    = useState<Screen>('login');

  // Login state
  const [email,    setEmail]    = useState('');
  const [password, setPassword] = useState('');
  const [showPw,   setShowPw]   = useState(false);
  const [loading,  setLoading]  = useState(false);
  const [error,    setError]    = useState('');

  // Forgot password state
  const [fpEmail,   setFpEmail]   = useState('');
  const [fpOtp,     setFpOtp]     = useState('');
  const [fpNewPw,   setFpNewPw]   = useState('');
  const [fpConfirm, setFpConfirm] = useState('');
  const [tempToken, setTempToken] = useState('');
  const [fpSuccess, setFpSuccess] = useState('');

  // 2FA state
  const [tfaTempToken, setTfaTempToken] = useState('');
  const [tfaOtp,       setTfaOtp]       = useState('');

  const applyAuth = (res: any) => {
    setAuth(
      { id: res.user._id, name: res.user.name, email: res.user.emailid, avatar: res.user.profile_photo, role: res.user.role },
      res.token
    );
    navigate('/');
  };

  // ── Login ──────────────────────────────────────────────────────────────────
  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!email || !password) { setError('Please fill in all fields.'); return; }
    setLoading(true);
    try {
      const res = await authApi.login({ emailid: email, password });
      if (res.requiresTwoFactor && res.tempToken) {
        setTfaTempToken(res.tempToken);
        setScreen('twofa');
      } else if (res.success && res.token) {
        applyAuth(res);
      } else {
        setError(res.message ?? 'Login failed.');
      }
    } catch (err: any) {
      setError(err?.response?.data?.message ?? 'Invalid email or password.');
    } finally {
      setLoading(false);
    }
  };

  // ── Google Login ───────────────────────────────────────────────────────────
  const googleLogin = useGoogleLogin({
    onSuccess: async (tokenResponse) => {
      setLoading(true);
      setError('');
      try {
        // Get user info from Google
        const userInfo = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
          headers: { Authorization: `Bearer ${tokenResponse.access_token}` },
        }).then(r => r.json());
        const res = await authApi.googleLogin(JSON.stringify(userInfo));
        if (res.success && res.token) applyAuth(res);
        else setError(res.message ?? 'Google login failed.');
      } catch (err: any) {
        setError('Google login failed. Please try again.');
      } finally {
        setLoading(false);
      }
    },
    onError: () => setError('Google login was cancelled or failed.'),
  });

  // ── 2FA ────────────────────────────────────────────────────────────────────
  const handle2FA = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await authApi.verifyTwoFactor(tfaTempToken, tfaOtp);
      if (res.success && res.token) applyAuth(res);
      else setError(res.message ?? 'Invalid OTP.');
    } catch (err: any) {
      setError(err?.response?.data?.message ?? 'Invalid OTP.');
    } finally {
      setLoading(false);
    }
  };

  // ── Forgot Password ────────────────────────────────────────────────────────
  const handleForgotSendOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(''); setFpSuccess('');
    if (!fpEmail) { setError('Enter your email.'); return; }
    setLoading(true);
    try {
      const res = await authApi.forgotPassword(fpEmail);
      setFpSuccess(res.message ?? 'OTP sent to your email.');
      setScreen('forgot-otp');
    } catch (err: any) {
      setError(err?.response?.data?.message ?? 'Failed to send OTP.');
    } finally {
      setLoading(false);
    }
  };

  const handleForgotVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!fpOtp) { setError('Enter the OTP.'); return; }
    setLoading(true);
    try {
      const res = await authApi.verifyForgotOtp(fpEmail, fpOtp);
      setTempToken(res.tempToken);
      setScreen('forgot-reset');
    } catch (err: any) {
      setError(err?.response?.data?.message ?? 'Invalid OTP.');
    } finally {
      setLoading(false);
    }
  };

  const handleForgotReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (fpNewPw.length < 6) { setError('Password must be at least 6 characters.'); return; }
    if (fpNewPw !== fpConfirm) { setError('Passwords do not match.'); return; }
    setLoading(true);
    try {
      await authApi.resetPassword(tempToken, fpNewPw);
      setFpSuccess('Password reset successfully! Please login.');
      setScreen('login');
      setPassword('');
    } catch (err: any) {
      setError(err?.response?.data?.message ?? 'Failed to reset password.');
    } finally {
      setLoading(false);
    }
  };

  const resetForgot = () => { setScreen('login'); setError(''); setFpEmail(''); setFpOtp(''); setFpNewPw(''); setFpConfirm(''); setTempToken(''); };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-[#f0edff] via-[#f8f8ff] to-[#e8f4ff] p-4">
      <div className="w-full max-w-[400px]">
        {/* Logo */}
        <div className="flex flex-col items-center mb-8">
          <div className="w-11 h-11 bg-primary rounded-2xl flex items-center justify-center text-white mb-3 shadow-lg shadow-primary/30">
            <Zap size={20} fill="white" />
          </div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight">FlowSpace</h1>
        </div>

        <div className="bg-white rounded-2xl shadow-xl shadow-slate-200/60 p-8 border border-slate-100">

          {/* ── LOGIN ── */}
          {screen === 'login' && (
            <>
              <h2 className="text-lg font-bold text-slate-900 mb-1">Welcome back 👋</h2>
              <p className="text-sm text-slate-400 mb-6">Sign in to your workspace</p>
              {fpSuccess && <p className="text-xs text-green-600 bg-green-50 px-3 py-2 rounded-lg mb-4 font-medium">{fpSuccess}</p>}
              <form onSubmit={handleLogin} className="space-y-4">
                <Input label="Email" type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="you@company.com" icon={<Mail size={15}/>} />
                <Input label="Password" type={showPw ? 'text' : 'password'} value={password} onChange={e => setPassword(e.target.value)} placeholder="Enter your password" icon={<Lock size={15}/>}
                  rightIcon={<button type="button" onClick={() => setShowPw(p => !p)} className="text-slate-400 hover:text-slate-600">{showPw ? <EyeOff size={15}/> : <Eye size={15}/>}</button>} />
                <div className="flex items-center justify-between">
                  <label className="flex items-center gap-2 text-xs text-slate-600 cursor-pointer select-none font-medium">
                    <input type="checkbox" className="w-3.5 h-3.5 rounded accent-primary" /> Remember me
                  </label>
                  <button type="button" onClick={() => { setScreen('forgot-email'); setError(''); }} className="text-xs font-semibold text-primary hover:underline">
                    Forgot password?
                  </button>
                </div>
                {error && <p className="text-xs text-red-500 text-center font-medium bg-red-50 px-3 py-2 rounded-lg">{error}</p>}
                <Button type="submit" loading={loading} className="w-full justify-center py-2.5">Sign In</Button>
              </form>
              <div className="flex items-center gap-3 my-5"><div className="flex-1 h-px bg-slate-100"/><span className="text-xs text-slate-400 font-medium">or continue with</span><div className="flex-1 h-px bg-slate-100"/></div>
              <button onClick={() => googleLogin()} disabled={loading} className="w-full flex items-center justify-center gap-2.5 px-4 py-2.5 border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors disabled:opacity-50">
                <GoogleIcon /> Continue with Google
              </button>
              <p className="text-center text-xs text-slate-500 mt-5 font-medium">
                Don't have an account? <Link to="/signup" className="text-primary font-bold hover:underline">Sign up</Link>
              </p>
            </>
          )}

          {/* ── TWO-FACTOR AUTH ── */}
          {screen === 'twofa' && (
            <>
              <button onClick={() => { setScreen('login'); setError(''); }} className="flex items-center gap-1.5 text-xs text-slate-500 hover:text-slate-700 mb-5 font-semibold">
                <ArrowLeft size={13} /> Back to login
              </button>
              <div className="w-12 h-12 bg-primary/10 rounded-2xl flex items-center justify-center mb-4">
                <KeyRound size={22} className="text-primary" />
              </div>
              <h2 className="text-lg font-bold text-slate-900 mb-1">Two-Factor Authentication</h2>
              <p className="text-sm text-slate-400 mb-6">Enter the 6-digit code for your account.</p>
              <form onSubmit={handle2FA} className="space-y-4">
                <Input label="Authentication Code" value={tfaOtp} onChange={e => setTfaOtp(e.target.value)} placeholder="Enter 6-digit code" maxLength={6} />
                {error && <p className="text-xs text-red-500 text-center font-medium bg-red-50 px-3 py-2 rounded-lg">{error}</p>}
                <Button type="submit" loading={loading} className="w-full justify-center py-2.5">Verify & Sign In</Button>
              </form>
            </>
          )}

          {/* ── FORGOT: ENTER EMAIL ── */}
          {screen === 'forgot-email' && (
            <>
              <button onClick={resetForgot} className="flex items-center gap-1.5 text-xs text-slate-500 hover:text-slate-700 mb-5 font-semibold">
                <ArrowLeft size={13} /> Back to login
              </button>
              <h2 className="text-lg font-bold text-slate-900 mb-1">Forgot Password</h2>
              <p className="text-sm text-slate-400 mb-6">Enter your email to receive a reset code.</p>
              <form onSubmit={handleForgotSendOtp} className="space-y-4">
                <Input label="Email Address" type="email" value={fpEmail} onChange={e => setFpEmail(e.target.value)} placeholder="you@company.com" icon={<Mail size={15}/>} />
                {error && <p className="text-xs text-red-500 text-center font-medium bg-red-50 px-3 py-2 rounded-lg">{error}</p>}
                <Button type="submit" loading={loading} className="w-full justify-center py-2.5">Send Reset Code</Button>
              </form>
            </>
          )}

          {/* ── FORGOT: VERIFY OTP ── */}
          {screen === 'forgot-otp' && (
            <>
              <button onClick={() => { setScreen('forgot-email'); setError(''); }} className="flex items-center gap-1.5 text-xs text-slate-500 hover:text-slate-700 mb-5 font-semibold">
                <ArrowLeft size={13} /> Back
              </button>
              <h2 className="text-lg font-bold text-slate-900 mb-1">Enter Reset Code</h2>
              <p className="text-sm text-slate-400 mb-2">We sent a code to <span className="font-semibold text-slate-600">{fpEmail}</span>.</p>
              {fpSuccess && <p className="text-xs text-green-600 bg-green-50 px-3 py-2 rounded-lg mb-3 font-medium">{fpSuccess}</p>}
              <form onSubmit={handleForgotVerifyOtp} className="space-y-4 mt-4">
                <Input label="Reset Code (OTP)" value={fpOtp} onChange={e => setFpOtp(e.target.value)} placeholder="Enter 6-digit code" maxLength={6} />
                {error && <p className="text-xs text-red-500 text-center font-medium bg-red-50 px-3 py-2 rounded-lg">{error}</p>}
                <Button type="submit" loading={loading} className="w-full justify-center py-2.5">Verify Code</Button>
              </form>
            </>
          )}

          {/* ── FORGOT: NEW PASSWORD ── */}
          {screen === 'forgot-reset' && (
            <>
              <h2 className="text-lg font-bold text-slate-900 mb-1">Set New Password</h2>
              <p className="text-sm text-slate-400 mb-6">Choose a strong password for your account.</p>
              <form onSubmit={handleForgotReset} className="space-y-4">
                <Input label="New Password" type="password" value={fpNewPw} onChange={e => setFpNewPw(e.target.value)} placeholder="Min. 6 characters" icon={<Lock size={15}/>} />
                <Input label="Confirm Password" type="password" value={fpConfirm} onChange={e => setFpConfirm(e.target.value)} placeholder="Repeat new password" icon={<Lock size={15}/>} />
                {error && <p className="text-xs text-red-500 text-center font-medium bg-red-50 px-3 py-2 rounded-lg">{error}</p>}
                <Button type="submit" loading={loading} className="w-full justify-center py-2.5">Reset Password</Button>
              </form>
            </>
          )}

        </div>
      </div>
    </div>
  );
};

export default Login;
