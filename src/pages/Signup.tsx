import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Eye, EyeOff, Mail, Lock, User, Zap } from 'lucide-react';
import { useGoogleLogin } from '@react-oauth/google';
import useAuthStore from '../store/authStore';
import { Input } from '../components/ui/Input';
import { Button } from '../components/ui/Button';
import { authApi } from '../api';

const GoogleIcon = () => (
  <svg className="w-4 h-4" viewBox="0 0 48 48">
    <path fill="#FFC107" d="M43.6 20.1H42V20H24v8h11.3c-1.6 4.7-6.1 8-11.3 8-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 8 3l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.7-.4-3.9z"/>
    <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 8 3l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/>
    <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2A12 12 0 0 1 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z"/>
    <path fill="#1976D2" d="M43.6 20.1H42V20H24v8h11.3a12 12 0 0 1-4.1 5.6l6.2 5.2C36.9 39.2 44 34 44 24c0-1.3-.1-2.7-.4-3.9z"/>
  </svg>
);

const getStrength = (pw: string) => { let s=0; if(pw.length>=8)s++; if(/[A-Z]/.test(pw))s++; if(/[0-9]/.test(pw))s++; if(/[^A-Za-z0-9]/.test(pw))s++; return s; };
const SL = ['','Weak','Fair','Good','Strong'];
const SC = ['','bg-red-400','bg-orange-400','bg-yellow-400','bg-green-500'];

const Signup: React.FC = () => {
  const navigate    = useNavigate();
  const { setAuth } = useAuthStore();
  const [name,    setName]    = useState('');
  const [email,   setEmail]   = useState('');
  const [password,setPassword]= useState('');
  const [confirm, setConfirm] = useState('');
  const [showPw,  setShowPw]  = useState(false);
  const [agreed,  setAgreed]  = useState(false);
  const [loading, setLoading] = useState(false);
  const [errors,  setErrors]  = useState<Record<string,string>>({});
  const [apiError,setApiError]= useState('');

  const strength = getStrength(password);

  const validate = () => {
    const e: Record<string,string> = {};
    if (!name.trim())        e.name     = 'Name is required';
    if (!email.includes('@'))e.email    = 'Valid email required';
    if (password.length < 6) e.password = 'Min 6 characters';
    if (password !== confirm) e.confirm  = 'Passwords do not match';
    if (!agreed)              e.agreed   = 'You must agree to the terms';
    return e;
  };

  const applyAuth = (res: any) => {
    setAuth({ id: res.user._id, name: res.user.name, email: res.user.emailid, avatar: res.user.profile_photo, role: res.user.role }, res.token);
    navigate('/');
  };

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    const errs = validate();
    if (Object.keys(errs).length) { setErrors(errs); return; }
    setLoading(true); setApiError('');
    try {
      const res = await authApi.register({ name, emailid: email, password, role: 'user' });
      if (res.success && res.token) applyAuth(res);
      else setApiError(res.message ?? 'Registration failed.');
    } catch (err: any) {
      setApiError(err?.response?.data?.message ?? 'Registration failed.');
    } finally {
      setLoading(false);
    }
  };

  const googleLogin = useGoogleLogin({
    onSuccess: async (tokenResponse) => {
      setLoading(true); setApiError('');
      try {
        const userInfo = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
          headers: { Authorization: `Bearer ${tokenResponse.access_token}` },
        }).then(r => r.json());
        const res = await authApi.googleLogin(JSON.stringify(userInfo));
        if (res.success && res.token) applyAuth(res);
        else setApiError(res.message ?? 'Google login failed.');
      } catch { setApiError('Google login failed.'); }
      finally { setLoading(false); }
    },
    onError: () => setApiError('Google sign up was cancelled.'),
  });

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-[#f0edff] via-[#f8f8ff] to-[#e8f4ff] p-4">
      <div className="w-full max-w-[420px]">
        <div className="flex flex-col items-center mb-8">
          <div className="w-11 h-11 bg-primary rounded-2xl flex items-center justify-center text-white mb-3 shadow-lg shadow-primary/30">
            <Zap size={20} fill="white" />
          </div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight">FlowSpace</h1>
        </div>

        <div className="bg-white rounded-2xl shadow-xl shadow-slate-200/60 p-8 border border-slate-100">
          <h2 className="text-lg font-bold text-slate-900 mb-1">Create your account</h2>
          <p className="text-sm text-slate-400 mb-6">Start managing tasks with your team</p>

          <form onSubmit={handleSignup} className="space-y-4">
            <Input label="Full Name" value={name} onChange={e => setName(e.target.value)} placeholder="Davis Donin" icon={<User size={15}/>} error={errors.name} />
            <Input label="Email" type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="you@company.com" icon={<Mail size={15}/>} error={errors.email} />
            <div>
              <Input label="Password" type={showPw ? 'text' : 'password'} value={password} onChange={e => setPassword(e.target.value)} placeholder="Min. 6 characters" icon={<Lock size={15}/>}
                rightIcon={<button type="button" onClick={() => setShowPw(p => !p)} className="text-slate-400 hover:text-slate-600">{showPw ? <EyeOff size={15}/> : <Eye size={15}/>}</button>}
                error={errors.password} />
              {password.length > 0 && (
                <div className="flex items-center gap-2 mt-1.5">
                  <div className="flex gap-0.5 flex-1">{[1,2,3,4].map(i => <div key={i} className={`h-1 flex-1 rounded-full transition-colors ${i <= strength ? SC[strength] : 'bg-slate-100'}`} />)}</div>
                  <span className="text-[11px] text-slate-500 font-semibold">{SL[strength]}</span>
                </div>
              )}
            </div>
            <Input label="Confirm Password" type="password" value={confirm} onChange={e => setConfirm(e.target.value)} placeholder="Repeat your password" icon={<Lock size={15}/>} error={errors.confirm} />

            <label className="flex items-start gap-2.5 cursor-pointer">
              <input type="checkbox" checked={agreed} onChange={e => setAgreed(e.target.checked)} className="mt-0.5 w-3.5 h-3.5 rounded accent-primary" />
              <span className="text-xs text-slate-500 font-medium leading-relaxed">
                I agree to the <a href="#" className="text-primary font-semibold hover:underline">Terms of Service</a> and <a href="#" className="text-primary font-semibold hover:underline">Privacy Policy</a>
              </span>
            </label>
            {errors.agreed && <p className="text-xs text-red-500">{errors.agreed}</p>}

            {apiError && <p className="text-xs text-red-500 text-center font-medium bg-red-50 px-3 py-2 rounded-lg">{apiError}</p>}
            <Button type="submit" loading={loading} className="w-full justify-center py-2.5">Create Account</Button>
          </form>

          <div className="flex items-center gap-3 my-5"><div className="flex-1 h-px bg-slate-100"/><span className="text-xs text-slate-400 font-medium">or continue with</span><div className="flex-1 h-px bg-slate-100"/></div>
          <button onClick={() => googleLogin()} disabled={loading} className="w-full flex items-center justify-center gap-2.5 px-4 py-2.5 border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors disabled:opacity-50">
            <GoogleIcon /> Continue with Google
          </button>
          <p className="text-center text-xs text-slate-500 mt-5 font-medium">
            Already have an account? <Link to="/login" className="text-primary font-bold hover:underline">Sign in</Link>
          </p>
        </div>
      </div>
    </div>
  );
};

export default Signup;
