import React, { useCallback, useEffect, useState } from 'react';
import {
  Building2,
  GraduationCap,
  History,
  LogOut,
  MessageSquare,
  Save,
  UserCheck,
} from 'lucide-react';
import type {
  ChatHistoryRecord,
  CollegeFullProfile,
  CollegeRecord,
  StudentProfile,
  VtuAcademicRecord,
} from '../types.ts';

interface StudentPortalViewProps {
  studentToken: string | null;
  studentProfile: StudentProfile | null;
  onAuthSuccess: (token: string, profile: StudentProfile) => void;
  onLogout: () => void;
  colleges: CollegeRecord[];
  vtuInfo: VtuAcademicRecord[];
  onAskInChat: (collegeId: number | null, question?: string) => void;
}

export const StudentPortalView: React.FC<StudentPortalViewProps> = ({
  studentToken,
  studentProfile,
  onAuthSuccess,
  onLogout,
  colleges,
  vtuInfo,
  onAskInChat,
}) => {
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [usn, setUsn] = useState('');
  const [email, setEmail] = useState('');
  const [regCollegeId, setRegCollegeId] = useState<string>('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [collegeProfile, setCollegeProfile] = useState<CollegeFullProfile | null>(null);
  const [history, setHistory] = useState<ChatHistoryRecord[]>([]);
  const [pendingCollegeId, setPendingCollegeId] = useState<string>('');
  const [savingCollege, setSavingCollege] = useState(false);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);

  const loadDashboard = useCallback(async () => {
    if (!studentToken) return;
    const res = await fetch('/api/student/dashboard', {
      headers: { Authorization: `Bearer ${studentToken}` },
    });
    if (res.ok) {
      const data = (await res.json()) as {
        student: StudentProfile;
        collegeProfile: CollegeFullProfile | null;
        history: ChatHistoryRecord[];
      };
      onAuthSuccess(studentToken, data.student);
      setCollegeProfile(data.collegeProfile);
      setHistory(data.history);
      setPendingCollegeId(data.student.selectedCollegeId ? String(data.student.selectedCollegeId) : '');
    }
  }, [studentToken, onAuthSuccess]);

  useEffect(() => {
    if (studentToken) {
      void loadDashboard();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [studentToken]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setSubmitting(true);
    try {
      const res = await fetch('/api/student/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier, password }),
      });
      const data = (await res.json()) as { token?: string; student?: StudentProfile; error?: string };
      if (!res.ok || !data.token || !data.student) {
        setAuthError(data.error || 'Login failed.');
        return;
      }
      onAuthSuccess(data.token, data.student);
    } finally {
      setSubmitting(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setSubmitting(true);
    try {
      const res = await fetch('/api/student/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name,
          usn,
          email,
          password,
          selectedCollegeId: regCollegeId ? Number(regCollegeId) : null,
        }),
      });
      const data = (await res.json()) as { token?: string; student?: StudentProfile; error?: string };
      if (!res.ok || !data.token || !data.student) {
        setAuthError(data.error || 'Registration failed.');
        return;
      }
      onAuthSuccess(data.token, data.student);
    } finally {
      setSubmitting(false);
    }
  };

  const handleSaveCollege = async () => {
    if (!studentToken) return;
    setSavingCollege(true);
    setSaveMessage(null);
    try {
      const res = await fetch('/api/student/select-college', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${studentToken}`,
        },
        body: JSON.stringify({ collegeId: pendingCollegeId ? Number(pendingCollegeId) : null }),
      });
      const data = (await res.json()) as {
        student?: StudentProfile;
        collegeProfile?: CollegeFullProfile | null;
        error?: string;
      };
      if (res.ok && data.student) {
        onAuthSuccess(studentToken, data.student);
        setCollegeProfile(data.collegeProfile ?? null);
        setSaveMessage('Selected VTU college saved to your student profile.');
      } else {
        setSaveMessage(data.error || 'Unable to update college selection.');
      }
    } finally {
      setSavingCollege(false);
    }
  };

  if (!studentToken || !studentProfile) {
    return (
      <div className="max-w-lg mx-auto bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-6">
        <div className="flex border-b border-slate-200">
          <button
            type="button"
            onClick={() => {
              setAuthMode('login');
              setAuthError(null);
            }}
            className={`flex-1 pb-3 text-sm font-semibold border-b-2 transition-colors ${
              authMode === 'login'
                ? 'border-blue-900 text-blue-900'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            Student Login
          </button>
          <button
            type="button"
            onClick={() => {
              setAuthMode('register');
              setAuthError(null);
            }}
            className={`flex-1 pb-3 text-sm font-semibold border-b-2 transition-colors ${
              authMode === 'register'
                ? 'border-blue-900 text-blue-900'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            Student Registration
          </button>
        </div>

        {authError && (
          <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs font-medium text-red-700">
            {authError}
          </div>
        )}

        {authMode === 'login' ? (
          <form onSubmit={(e) => void handleLogin(e)} className="space-y-4">
            <div className="space-y-1">
              <h1 className="font-display text-xl font-bold text-slate-900">Sign In to Student Portal</h1>
              <p className="text-xs text-slate-500">
                Access your saved VTU college profile, academic regulations, and personal chat history.
              </p>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">USN or Email</label>
              <input
                type="text"
                required
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder="e.g. 2GI22CS001 or student@email.com"
                className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Password</label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <button
              type="submit"
              disabled={submitting}
              className="w-full py-2.5 text-sm font-semibold text-white bg-blue-900 hover:bg-blue-800 rounded-lg"
            >
              {submitting ? 'Signing In...' : 'Sign In'}
            </button>
          </form>
        ) : (
          <form onSubmit={(e) => void handleRegister(e)} className="space-y-4">
            <div className="space-y-1">
              <h1 className="font-display text-xl font-bold text-slate-900">Student Registration</h1>
              <p className="text-xs text-slate-500">
                Create your VTU CampusAssist account and link your engineering college.
              </p>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Full Name</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Your full name"
                className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">VTU USN</label>
                <input
                  type="text"
                  required
                  value={usn}
                  onChange={(e) => setUsn(e.target.value.toUpperCase())}
                  placeholder="e.g. 2AG22CS001"
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Email</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="student@domain.edu"
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Select Your VTU Belagavi College
              </label>
              <select
                value={regCollegeId}
                onChange={(e) => setRegCollegeId(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg bg-white"
              >
                <option value="">General VTU (Select later)</option>
                {colleges.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({c.district})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Password (6+ characters)
              </label>
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <button
              type="submit"
              disabled={submitting}
              className="w-full py-2.5 text-sm font-semibold text-white bg-blue-900 hover:bg-blue-800 rounded-lg"
            >
              {submitting ? 'Creating Account...' : 'Register & Open Dashboard'}
            </button>
          </form>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Student Identity Header */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-blue-900">
            <UserCheck className="w-4 h-4" aria-hidden="true" />
            <span>Verified Student Account</span>
          </div>
          <h1 className="font-display text-2xl font-bold text-slate-900">
            {studentProfile.name}{' '}
            <span className="font-mono text-base font-semibold text-slate-500">({studentProfile.usn})</span>
          </h1>
          <p className="text-xs text-slate-500">{studentProfile.email}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => onAskInChat(studentProfile.selectedCollegeId)}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-900 hover:bg-blue-800 rounded-lg"
          >
            <MessageSquare className="w-4 h-4" aria-hidden="true" />
            <span>Ask AI About My College</span>
          </button>
          <button
            type="button"
            onClick={onLogout}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg"
          >
            <LogOut className="w-4 h-4" aria-hidden="true" />
            <span>Logout</span>
          </button>
        </div>
      </section>

      {/* College Selection Persistence */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
          <Building2 className="w-4 h-4 text-blue-900" aria-hidden="true" />
          <h2>My Selected VTU Institution</h2>
        </div>

        <div className="flex flex-col md:flex-row gap-3">
          <select
            value={pendingCollegeId}
            onChange={(e) => setPendingCollegeId(e.target.value)}
            className="flex-1 px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg bg-white"
          >
            <option value="">General VTU Academic Regulations Only</option>
            {colleges.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name} ({c.district} — {c.category})
              </option>
            ))}
          </select>
          <button
            type="button"
            disabled={savingCollege}
            onClick={() => void handleSaveCollege()}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 text-sm font-semibold text-white bg-blue-900 hover:bg-blue-800 rounded-lg shrink-0"
          >
            <Save className="w-4 h-4" aria-hidden="true" />
            <span>{savingCollege ? 'Saving...' : 'Save College Selection'}</span>
          </button>
        </div>

        {saveMessage && <p className="text-xs font-medium text-emerald-700">{saveMessage}</p>}

        {collegeProfile ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-3 border-t border-slate-100 text-xs">
            <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200 space-y-1">
              <div className="font-semibold text-slate-900">Institution Contact</div>
              <div className="text-slate-600">{collegeProfile.college.address}</div>
              <div className="text-slate-600">Phone: {collegeProfile.college.contactNumber}</div>
              <a
                href={collegeProfile.college.website}
                target="_blank"
                rel="noreferrer"
                className="text-blue-900 underline block truncate"
              >
                {collegeProfile.college.website}
              </a>
            </div>
            <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200 space-y-1">
              <div className="font-semibold text-slate-900">
                Courses &amp; Departments ({collegeProfile.courses.length})
              </div>
              {collegeProfile.courses.length === 0 ? (
                <p className="text-slate-500">Not yet published by College Admin.</p>
              ) : (
                <ul className="space-y-0.5 text-slate-600">
                  {collegeProfile.courses.slice(0, 5).map((cr) => (
                    <li key={cr.id}>• {cr.courseName}</li>
                  ))}
                </ul>
              )}
            </div>
            <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200 space-y-1">
              <div className="font-semibold text-slate-900">
                Fee Structure &amp; Facilities
              </div>
              {collegeProfile.fees.length === 0 ? (
                <p className="text-slate-500">Fee schedule not yet published by College Admin.</p>
              ) : (
                <ul className="space-y-0.5 text-slate-600">
                  {collegeProfile.fees.map((f) => (
                    <li key={f.id}>
                      • {f.quotaCategory}: <strong>{f.annualFee}</strong>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        ) : (
          <p className="text-xs text-slate-500">
            Choose your college above to see live verified courses, departments, fees, and admissions.
          </p>
        )}
      </section>

      {/* VTU Academic Regulations & Student Chat History */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 space-y-3">
          <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
            <GraduationCap className="w-4 h-4 text-blue-900" aria-hidden="true" />
            <h2>VTU Academic Rules</h2>
          </div>
          <div className="space-y-3 max-h-[420px] overflow-y-auto pr-1">
            {vtuInfo.map((rule) => (
              <div key={rule.id} className="p-3 rounded-lg bg-slate-50 border border-slate-200 space-y-1">
                <div className="text-xs font-bold text-slate-900">{rule.topic}</div>
                <p className="text-xs text-slate-600 leading-relaxed">{rule.details}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 space-y-3">
          <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
            <History className="w-4 h-4 text-blue-900" aria-hidden="true" />
            <h2>My Recent Chat History ({history.length})</h2>
          </div>
          {history.length === 0 ? (
            <p className="text-sm text-slate-500">No chat enquiries recorded yet. Ask a question in the AI Chatbot.</p>
          ) : (
            <div className="space-y-3 max-h-[420px] overflow-y-auto pr-1">
              {history.map((item) => (
                <div key={item.id} className="p-3.5 rounded-lg border border-slate-200 space-y-1.5">
                  <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500">
                    <span className="font-semibold text-blue-900">
                      {item.collegeName || 'General VTU'}
                    </span>
                    <span className="font-mono tabular-nums">
                      Score: {item.similarityScore.toFixed(4)} · {item.createdAt.slice(0, 10)}
                    </span>
                  </div>
                  <div className="text-xs font-semibold text-slate-900">{item.question}</div>
                  <p className="text-xs text-slate-600 leading-relaxed">{item.answer}</p>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
