import React, { useState, useEffect } from 'react';
import {
  HelpCircle, Mail, Send, CheckCircle2,
  BookOpen, PlayCircle, MessageSquare, Clock,
  FileText, Users, Settings, Kanban, ExternalLink,
} from 'lucide-react';
import { cn } from '../utils/cn';
import { supportApi } from '../api';
import type { ApiSupportMessage } from '../api/types';
import useAuthStore from '../store/authStore';
import toast from 'react-hot-toast';
import { useFormik } from 'formik';
import * as Yup from 'yup';

const CATEGORIES = ['', 'Bug Report', 'Feature Request', 'Account Access', 'General Question', 'Other'];

const DOCS = [
  { icon: <Kanban size={18} />, title: 'Board & Tasks', desc: 'Create boards, cards, manage workflows', color: 'bg-violet-50 text-violet-600', path: 'https://flowspace-doc.vercel.app/' },
  { icon: <Users size={18} />, title: 'Team & Workspace', desc: 'Invite members, roles, workspace settings', color: 'bg-blue-50 text-blue-600', path: 'https://flowspace-doc.vercel.app/' },
  { icon: <Settings size={18} />, title: 'Settings & Security', desc: 'Profile, notifications, 2FA setup', color: 'bg-amber-50 text-amber-600', path: 'https://flowspace-doc.vercel.app/' },
  { icon: <FileText size={18} />, title: 'Documents', desc: 'Upload, organize, share files', color: 'bg-green-50 text-green-600', path: 'https://flowspace-doc.vercel.app/' },
];

const VIDEOS = [
  { title: 'Getting Started with FlowSpace', duration: '5:32', url: 'https://youtu.be/UHdPIBZojRI' },
  { title: 'Kanban Board Deep Dive', duration: '8:14', url: 'https://youtu.be/xEdkktWtTHw' },
  { title: 'Team Collaboration Features', duration: '6:45', url: 'https://youtu.be/XN4dV_RalKQ' },
];

const getYouTubeId = (url: string) => {
  const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|&v=)([^#&?]*).*/;
  const match = url.match(regExp);
  return (match && match[2].length === 11) ? match[2] : null;
};

const validationSchema = Yup.object({
  name: Yup.string().required('Name is required'),
  email: Yup.string().email('Valid email required').required('Email is required'),
  category: Yup.string().required('Select a category'),
  subject: Yup.string().max(50, 'Subject cannot exceed 50 characters').required('Subject is required'),
  message: Yup.string().min(20, 'Message must be at least 20 characters').required('Message is required'),
});

// ── Skeletons ─────────────────────────────────────────────────────────────────

const Shimmer: React.FC<{ className?: string }> = ({ className }) => (
  <div className={cn('animate-pulse bg-slate-100 rounded-xl', className)} />
);

const DocsSkeleton = () => (
  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
    {[...Array(4)].map((_, i) => (
      <div key={i} className="bg-white rounded-2xl p-4 border border-slate-100 shadow-sm flex flex-col gap-3">
        <Shimmer className="w-10 h-10 rounded-xl" />
        <div className="space-y-2">
          <Shimmer className="h-3.5 w-3/4" />
          <Shimmer className="h-3 w-full" />
          <Shimmer className="h-3 w-2/3" />
        </div>
      </div>
    ))}
  </div>
);

const VideosSkeleton = () => (
  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
    {[...Array(3)].map((_, i) => (
      <div key={i} className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
        <Shimmer className="w-full h-36 rounded-none" />
        <div className="p-4 space-y-2">
          <Shimmer className="h-3.5 w-3/4" />
          <Shimmer className="h-3 w-1/3" />
        </div>
      </div>
    ))}
  </div>
);

const TicketsSkeleton = () => (
  <div className="space-y-3">
    {[...Array(3)].map((_, i) => (
      <div key={i} className="bg-white rounded-2xl border border-slate-100 shadow-sm p-4 space-y-2">
        <div className="flex justify-between gap-2">
          <Shimmer className="h-3.5 w-1/2" />
          <Shimmer className="h-5 w-14 rounded-full" />
        </div>
        <Shimmer className="h-3 w-1/4" />
        <Shimmer className="h-3 w-full" />
        <Shimmer className="h-3 w-4/5" />
        <Shimmer className="h-2.5 w-1/4 mt-1" />
      </div>
    ))}
  </div>
);

// ── Main Component ─────────────────────────────────────────────────────────────

const Support: React.FC = () => {
  const { user } = useAuthStore();
  const [tickets, setTickets] = useState<ApiSupportMessage[]>([]);
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [loading, setLoading] = useState(true);

  const formik = useFormik({
    initialValues: {
      name: user?.name ?? '',
      email: user?.email ?? '',
      category: '',
      subject: '',
      message: '',
    },
    validationSchema,
    onSubmit: async (values, { resetForm }) => {
      setSubmitting(true);
      try {
        const ticket = await supportApi.create({
          name: values.name,
          emailid: values.email,
          subject: values.subject,
          category: values.category,
          message: values.message,
        } as any);
        setTickets(prev => [ticket, ...prev]);
        setSubmitted(true);
        resetForm();
        toast.success('Support request submitted!');
      } catch (err: any) {
        toast.error(err?.response?.data?.message ?? 'Failed to submit. Please try again.');
      } finally {
        setSubmitting(false);
      }
    },
  });

  useEffect(() => {
    setLoading(true);
    supportApi.getAll()
      .then(setTickets)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const inputCls = (hasErr: boolean) => cn(
    'w-full rounded-xl border px-4 py-2.5 text-sm text-slate-700 placeholder:text-slate-400 bg-white',
    'focus:outline-none focus:ring-2 transition-colors',
    hasErr ? 'border-red-300 focus:ring-red-200' : 'border-slate-200 focus:ring-primary/30 focus:border-primary'
  );

  return (
    <div className="p-6 max-w-5xl mx-auto space-y-8">

      {/* Hero */}
      <div className="bg-gradient-to-br from-primary to-violet-700 rounded-3xl p-8 text-white relative overflow-hidden">
        <div className="absolute -top-10 -right-10 w-48 h-48 bg-white/5 rounded-full" />
        <div className="absolute -bottom-8 -left-8 w-36 h-36 bg-white/5 rounded-full" />
        <div className="relative z-10">
          <div className="w-12 h-12 bg-white/20 rounded-2xl flex items-center justify-center mb-4">
            <HelpCircle size={24} className="text-white" />
          </div>
          <h1 className="text-2xl font-bold mb-2">How can we help?</h1>
          <p className="text-white/80 text-sm max-w-md">Browse documentation, watch tutorials, or send us a message and we'll get back to you.</p>
        </div>
      </div>

      {/* Documentation Section */}
      <div>
        <div className="flex items-center gap-2 mb-4">
          <BookOpen size={18} className="text-slate-600" />
          <h2 className="text-base font-bold text-slate-900">Documentation</h2>
        </div>
        {loading ? <DocsSkeleton /> : (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {DOCS.map(doc => (
              <a
                key={doc.title}
                href={doc.path}
                target="_blank"
                rel="noreferrer"
                className="bg-white rounded-2xl p-4 border border-slate-100 shadow-sm flex flex-col items-start gap-3 hover:shadow-md hover:border-slate-200 transition-all text-left group"
              >
                <div className={cn('w-10 h-10 rounded-xl flex items-center justify-center shrink-0', doc.color)}>
                  {doc.icon}
                </div>
                <div className="w-full">
                  <div className="flex items-center justify-between gap-1">
                    <p className="text-sm font-bold text-slate-800">{doc.title}</p>
                    <ExternalLink size={12} className="text-slate-300 group-hover:text-slate-500 transition-colors shrink-0" />
                  </div>
                  <p className="text-xs text-slate-400 mt-0.5 leading-relaxed">{doc.desc}</p>
                </div>
              </a>
            ))}
          </div>
        )}
      </div>

      {/* Video Tutorials */}
      <div>
        <div className="flex items-center gap-2 mb-4">
          <PlayCircle size={18} className="text-slate-600" />
          <h2 className="text-base font-bold text-slate-900">Video Tutorials</h2>
        </div>
        {loading ? <VideosSkeleton /> : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {VIDEOS.map(v => {
              const videoId = getYouTubeId(v.url);
              const thumbnailUrl = videoId ? `https://img.youtube.com/vi/${videoId}/maxresdefault.jpg` : null;
              return (
                <div key={v.title} className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden hover:shadow-md hover:border-slate-200 transition-all">
                  <a href={v.url} target="_blank" rel="noreferrer" className="relative w-full h-36 block group overflow-hidden bg-slate-100">
                    {thumbnailUrl && (
                      <img
                        src={thumbnailUrl}
                        alt={v.title}
                        className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
                        onError={(e) => { (e.target as HTMLImageElement).src = `https://img.youtube.com/vi/${videoId}/mqdefault.jpg`; }}
                      />
                    )}
                    <div className="absolute inset-0 bg-black/20 group-hover:bg-black/40 transition-colors" />
                    <div className="absolute inset-0 flex items-center justify-center">
                      <div className="w-12 h-12 bg-primary/90 rounded-full flex items-center justify-center shadow-lg group-hover:scale-110 transition-transform">
                        <PlayCircle size={24} className="text-white" fill="white" />
                      </div>
                    </div>
                    <div className="absolute bottom-2 right-2 bg-black/70 text-white text-[10px] px-1.5 py-0.5 rounded font-bold uppercase">
                      {v.duration}
                    </div>
                  </a>
                  <div className="p-4">
                    <p className="text-sm font-bold text-slate-800">{v.title}</p>
                    <div className="flex items-center gap-1.5 mt-1 text-xs text-slate-400 font-medium">
                      <Clock size={11} /> Tutorial
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">

        {/* Contact Form */}
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6">
          <div className="flex items-center gap-3 mb-5">
            <div className="w-9 h-9 bg-primary/10 rounded-xl flex items-center justify-center">
              <Mail size={18} className="text-primary" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">Contact Support</h2>
              <p className="text-xs text-slate-400 font-medium">We reply within 24 hours</p>
            </div>
          </div>

          {submitted ? (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mb-4">
                <CheckCircle2 size={32} className="text-green-500" />
              </div>
              <h3 className="text-lg font-bold text-slate-900 mb-1">Message Sent!</h3>
              <p className="text-sm text-slate-500 mb-5">We'll get back to you soon.</p>
              <button onClick={() => setSubmitted(false)} className="px-5 py-2 border border-slate-200 text-sm font-semibold text-slate-600 rounded-xl hover:bg-slate-50 transition-colors">
                Send another message
              </button>
            </div>
          ) : (
            <form onSubmit={formik.handleSubmit} noValidate className="space-y-4">
              <FormField label="Your Name" error={formik.touched.name && formik.errors.name ? formik.errors.name : ''}>
                <input
                  name="name"
                  value={formik.values.name}
                  onChange={formik.handleChange}
                  onBlur={formik.handleBlur}
                  placeholder="Your name"
                  className={inputCls(!!(formik.touched.name && formik.errors.name))}
                />
              </FormField>

              <FormField label="Email Address" error={formik.touched.email && formik.errors.email ? formik.errors.email : ''}>
                <input
                  type="email"
                  name="email"
                  value={formik.values.email}
                  onChange={formik.handleChange}
                  onBlur={formik.handleBlur}
                  placeholder="your@email.com"
                  className={inputCls(!!(formik.touched.email && formik.errors.email))}
                />
              </FormField>

              <FormField label="Category" error={formik.touched.category && formik.errors.category ? formik.errors.category : ''}>
                <select
                  name="category"
                  value={formik.values.category}
                  onChange={formik.handleChange}
                  onBlur={formik.handleBlur}
                  className={inputCls(!!(formik.touched.category && formik.errors.category))}
                >
                  {CATEGORIES.map(c => (
                    <option key={c} value={c} disabled={c === ''}>{c || 'Select a category...'}</option>
                  ))}
                </select>
              </FormField>

              <FormField label="Subject" error={formik.touched.subject && formik.errors.subject ? formik.errors.subject : ''}>
                <input
                  name="subject"
                  value={formik.values.subject}
                  onChange={formik.handleChange}
                  onBlur={formik.handleBlur}
                  placeholder="Brief description"
                  className={inputCls(!!(formik.touched.subject && formik.errors.subject))}
                  maxLength={50}
                />
                <p className={`text-[10px] mt-1 text-right font-medium ${formik.values.subject.length >= 50 ? 'text-red-500' : 'text-slate-400'}`}>
                  {formik.values.subject.length}/50
                </p>
              </FormField>

              <FormField label="Message" error={formik.touched.message && formik.errors.message ? formik.errors.message : ''}>
                <textarea
                  name="message"
                  rows={4}
                  value={formik.values.message}
                  onChange={formik.handleChange}
                  onBlur={formik.handleBlur}
                  placeholder="Please describe your issue in detail..."
                  className={cn(inputCls(!!(formik.touched.message && formik.errors.message)), 'resize-none')}
                />
                <p className="text-[10px] text-slate-400 mt-1 text-right font-medium">{formik.values.message.length} characters</p>
              </FormField>

              <button type="submit" disabled={submitting}
                className="w-full flex items-center justify-center gap-2 py-3 bg-primary text-white text-sm font-bold rounded-xl hover:bg-primary/90 disabled:opacity-60 transition-colors shadow-lg shadow-primary/20">
                {submitting
                  ? <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  : <><Send size={15} /> Send Message</>}
              </button>
            </form>
          )}
        </div>

        {/* Tickets Sidebar */}
        <div>
          <div className="flex items-center gap-2 mb-4">
            <MessageSquare size={18} className="text-slate-600" />
            <h2 className="text-base font-bold text-slate-900">Your Tickets</h2>
          </div>

          {loading ? <TicketsSkeleton /> : tickets.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-10 flex flex-col items-center text-slate-400">
              <MessageSquare size={32} className="mb-3 opacity-10" />
              <p className="text-sm font-bold">No tickets yet</p>
              <p className="text-xs mt-1">Submit a request to see it here</p>
            </div>
          ) : (
            <div className="space-y-3">
              {tickets.map(t => (
                <div key={t._id} className="bg-white rounded-2xl border border-slate-100 shadow-sm p-4 hover:border-slate-200 transition-colors">
                  <div className="flex items-start justify-between gap-2 mb-1">
                    <p className="text-sm font-bold text-slate-800 truncate">{t.subject}</p>
                    <span className={cn('text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider shrink-0',
                      t.status === 'open' ? 'bg-amber-100 text-amber-700' : 'bg-green-100 text-green-700')}>
                      {t.status}
                    </span>
                  </div>
                  <p className="text-xs text-slate-400 font-bold mb-2">{t.category}</p>
                  <p className="text-xs text-slate-600 line-clamp-2 leading-relaxed">{t.message}</p>
                  {t.createdAt && (
                    <p className="text-[10px] text-slate-400 mt-3 font-medium">
                      {new Date(t.createdAt).toLocaleDateString()}
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

// Reusable Field Component
const FormField: React.FC<{ label: string; error?: string; children: React.ReactNode }> = ({ label, error, children }) => (
  <div className="flex flex-col gap-1.5">
    <label className="text-[11px] font-bold text-slate-500 uppercase tracking-tight">{label}</label>
    {children}
    {error && <p className="text-xs text-red-500 font-medium flex items-center gap-1.5 px-1"><span>⚠</span>{error}</p>}
  </div>
);

export default Support;
