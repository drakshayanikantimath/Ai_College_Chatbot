import React, { useCallback, useEffect, useState } from 'react';
import {
  ArrowLeft,
  Building2,
  KeyRound,
  LogOut,
  Plus,
  ShieldCheck,
  Trash2,
  UserPlus,
} from 'lucide-react';
import type {
  ChatHistoryRecord,
  CollegeAdminAccount,
  CollegeFullProfile,
  CollegeRecord,
  CollegeUpdateHistoryRecord,
  FaqCategory,
  FaqItem,
  VtuAcademicRecord,
} from '../types.ts';

interface AdminViewProps {
  adminToken: string | null;
  adminAccount: CollegeAdminAccount | null;
  onAuthSuccess: (token: string, account: CollegeAdminAccount) => void;
  onLogout: () => void;
  categories: FaqCategory[];
  onDataUpdated: () => Promise<void>;
}

type SuperTab = 'colleges' | 'admins' | 'vtu' | 'audit';
type CollegeTab = 'profile' | 'academics' | 'faculty' | 'fees' | 'faqs';

export const AdminView: React.FC<AdminViewProps> = ({
  adminToken,
  adminAccount,
  onAuthSuccess,
  onLogout,
  categories,
  onDataUpdated,
}) => {
  const [requiresSetup, setRequiresSetup] = useState(false);
  const [checkingStatus, setCheckingStatus] = useState(true);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [submittingAuth, setSubmittingAuth] = useState(false);

  // Super Admin state
  const [superTab, setSuperTab] = useState<SuperTab>('colleges');
  const [superStats, setSuperStats] = useState<Record<string, number>>({});
  const [allColleges, setAllColleges] = useState<CollegeRecord[]>([]);
  const [adminsList, setAdminsList] = useState<CollegeAdminAccount[]>([]);
  const [vtuRules, setVtuRules] = useState<VtuAcademicRecord[]>([]);
  const [globalFaqs, setGlobalFaqs] = useState<FaqItem[]>([]);
  const [auditHistory, setAuditHistory] = useState<CollegeUpdateHistoryRecord[]>([]);
  const [allEnquiries, setAllEnquiries] = useState<ChatHistoryRecord[]>([]);

  // Super Admin creation forms
  const [newCollege, setNewCollege] = useState({
    collegeCode: '',
    name: '',
    district: '',
    location: '',
    address: '',
    contactNumber: '',
    email: '',
    website: '',
    category: 'Affiliated Engineering College',
    establishmentYear: '',
  });
  const [newAdmin, setNewAdmin] = useState({
    username: '',
    password: '',
    collegeId: '',
    email: '',
  });
  const [newVtu, setNewVtu] = useState({
    topic: '',
    schemeName: 'VTU 2022 CBCS Scheme',
    details: '',
    circularReference: 'Verify at vtu.ac.in',
    keywords: '',
  });
  const [newGlobalFaq, setNewGlobalFaq] = useState<{
    category: FaqCategory;
    question: string;
    keywords: string;
    answer: string;
  }>({
    category: 'VTU Academics',
    question: '',
    keywords: '',
    answer: '',
  });

  // Scoped College Management state (for College Admin OR Super Admin managing a specific college)
  const [managedCollegeId, setManagedCollegeId] = useState<number | null>(null);
  const [collegeTab, setCollegeTab] = useState<CollegeTab>('profile');
  const [collegeProfile, setCollegeProfile] = useState<CollegeFullProfile | null>(null);
  const [collegeStats, setCollegeStats] = useState<Record<string, number>>({});
  const [collegeEnquiries, setCollegeEnquiries] = useState<ChatHistoryRecord[]>([]);
  const [collegeUpdates, setCollegeUpdates] = useState<CollegeUpdateHistoryRecord[]>([]);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  // Scoped College Edit Forms
  const [profileForm, setProfileForm] = useState({
    collegeCode: '',
    name: '',
    district: '',
    location: '',
    address: '',
    contactNumber: '',
    email: '',
    website: '',
    category: '',
    establishmentYear: '',
  });
  const [admForm, setAdmForm] = useState({
    procedureDetails: '',
    eligibilityCriteria: '',
    requiredDocuments: '',
    admissionCategories: '',
    academicCalendar: '',
  });
  const [deptForm, setDeptForm] = useState({ code: '', name: '', description: '' });
  const [courseForm, setCourseForm] = useState({
    courseName: '',
    branch: '',
    degreeType: 'UG (B.E.)',
    duration: '4 Years (8 Semesters)',
    intake: '',
    schemeSyllabus: 'VTU CBCS Scheme',
  });
  const [facultyForm, setFacultyForm] = useState({
    departmentName: '',
    name: '',
    designation: 'Assistant Professor',
    qualification: 'M.Tech.',
    email: '',
  });
  const [facilityForm, setFacilityForm] = useState({
    facilityType: 'Library',
    title: '',
    details: '',
  });
  const [feeForm, setFeeForm] = useState({
    quotaCategory: 'KCET Quota',
    courseOrProgram: 'B.E.',
    annualFee: '',
    notes: '',
  });
  const [placementForm, setPlacementForm] = useState({
    placementSummary: '',
    visitingCompanies: '',
    trainingActivities: '',
    internshipOpportunities: '',
  });
  const [collegeFaqForm, setCollegeFaqForm] = useState<{
    category: FaqCategory;
    question: string;
    keywords: string;
    answer: string;
  }>({
    category: 'Admissions',
    question: '',
    keywords: '',
    answer: '',
  });

  useEffect(() => {
    const checkStatus = async () => {
      try {
        const res = await fetch('/api/admin/status');
        if (res.ok) {
          const data = (await res.json()) as { requiresSuperAdminSetup: boolean };
          setRequiresSetup(data.requiresSuperAdminSetup);
        }
      } finally {
        setCheckingStatus(false);
      }
    };
    void checkStatus();
  }, []);

  const loadSuperAdminOverview = useCallback(async () => {
    if (!adminToken || adminAccount?.role !== 'super_admin') return;
    const res = await fetch('/api/super-admin/overview', {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    if (res.ok) {
      const data = (await res.json()) as {
        stats: Record<string, number>;
        colleges: CollegeRecord[];
        admins: CollegeAdminAccount[];
        vtuInfo: VtuAcademicRecord[];
        globalFaqs: FaqItem[];
        updateHistory: CollegeUpdateHistoryRecord[];
        enquiries: ChatHistoryRecord[];
      };
      setSuperStats(data.stats);
      setAllColleges(data.colleges);
      setAdminsList(data.admins);
      setVtuRules(data.vtuInfo);
      setGlobalFaqs(data.globalFaqs.filter((f) => f.collegeId === null));
      setAuditHistory(data.updateHistory);
      setAllEnquiries(data.enquiries);
      if (!newAdmin.collegeId && data.colleges.length > 0) {
        setNewAdmin((prev) => ({ ...prev, collegeId: String(data.colleges[0].id) }));
      }
    }
  }, [adminToken, adminAccount?.role, newAdmin.collegeId]);

  const loadCollegeOverview = useCallback(
    async (collegeId: number) => {
      if (!adminToken) return;
      const res = await fetch(`/api/colleges/${collegeId}/admin-overview`, {
        headers: { Authorization: `Bearer ${adminToken}` },
      });
      if (res.ok) {
        const data = (await res.json()) as {
          profile: CollegeFullProfile;
          stats: Record<string, number>;
          enquiries: ChatHistoryRecord[];
          updateHistory: CollegeUpdateHistoryRecord[];
        };
        setCollegeProfile(data.profile);
        setCollegeStats(data.stats);
        setCollegeEnquiries(data.enquiries);
        setCollegeUpdates(data.updateHistory);
        const c = data.profile.college;
        setProfileForm({
          collegeCode: c.collegeCode,
          name: c.name,
          district: c.district,
          location: c.location,
          address: c.address,
          contactNumber: c.contactNumber,
          email: c.email,
          website: c.website,
          category: c.category,
          establishmentYear: c.establishmentYear,
        });
        if (data.profile.admissions[0]) {
          const a = data.profile.admissions[0];
          setAdmForm({
            procedureDetails: a.procedureDetails,
            eligibilityCriteria: a.eligibilityCriteria,
            requiredDocuments: a.requiredDocuments,
            admissionCategories: a.admissionCategories,
            academicCalendar: a.academicCalendar,
          });
        } else {
          setAdmForm({
            procedureDetails: '',
            eligibilityCriteria: '',
            requiredDocuments: '',
            admissionCategories: '',
            academicCalendar: '',
          });
        }
        if (data.profile.placements[0]) {
          const p = data.profile.placements[0];
          setPlacementForm({
            placementSummary: p.placementSummary,
            visitingCompanies: p.visitingCompanies,
            trainingActivities: p.trainingActivities,
            internshipOpportunities: p.internshipOpportunities,
          });
        } else {
          setPlacementForm({
            placementSummary: '',
            visitingCompanies: '',
            trainingActivities: '',
            internshipOpportunities: '',
          });
        }
      }
    },
    [adminToken]
  );

  useEffect(() => {
    if (!adminToken || !adminAccount) return;
    if (adminAccount.role === 'super_admin') {
      void loadSuperAdminOverview();
    } else if (adminAccount.collegeId) {
      setManagedCollegeId(adminAccount.collegeId);
    }
  }, [adminToken, adminAccount, loadSuperAdminOverview]);

  useEffect(() => {
    if (adminToken && managedCollegeId) {
      void loadCollegeOverview(managedCollegeId);
    }
  }, [adminToken, managedCollegeId, loadCollegeOverview]);

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setSubmittingAuth(true);
    try {
      const endpoint = requiresSetup ? '/api/admin/claim' : '/api/admin/login';
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password }),
      });
      const data = (await res.json()) as {
        token?: string;
        admin?: CollegeAdminAccount;
        error?: string;
      };
      if (!res.ok || !data.token || !data.admin) {
        setAuthError(data.error || 'Authentication failed.');
        return;
      }
      setRequiresSetup(false);
      onAuthSuccess(data.token, data.admin);
    } finally {
      setSubmittingAuth(false);
    }
  };

  const notify = (msg: string) => {
    setStatusMessage(msg);
    setTimeout(() => setStatusMessage(null), 4000);
  };

  // ============================================================================
  // RENDER LOGIN / INITIAL SUPER ADMIN CLAIM SCREEN
  // ============================================================================
  if (!adminToken || !adminAccount) {
    return (
      <div className="max-w-md mx-auto bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-5">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-blue-900">
            <ShieldCheck className="w-4 h-4" aria-hidden="true" />
            <span>{requiresSetup ? 'Initial Governance Setup' : 'Multi-College Admin Access'}</span>
          </div>
          <h1 className="font-display text-xl font-bold text-slate-900">
            {requiresSetup ? 'Claim Super Admin Account' : 'Super Admin & College Admin Login'}
          </h1>
          <p className="text-xs text-slate-600 leading-relaxed">
            {requiresSetup
              ? 'Create the initial Super Admin credentials to manage the VTU Belagavi regional directory and provision College Admins.'
              : 'Sign in as Super Admin to manage all institutions or as a College Admin to update your assigned college.'}
          </p>
        </div>

        {authError && (
          <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs font-medium text-red-700">
            {authError}
          </div>
        )}

        {checkingStatus ? (
          <p className="text-xs text-slate-500">Checking admin setup status...</p>
        ) : (
          <form onSubmit={(e) => void handleAuthSubmit(e)} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Admin Username</label>
              <input
                type="text"
                required
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder={requiresSetup ? 'superadmin' : 'superadmin or college admin username'}
                className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Password</label>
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
              disabled={submittingAuth}
              className="w-full inline-flex items-center justify-center gap-2 py-2.5 text-sm font-semibold text-white bg-blue-900 hover:bg-blue-800 rounded-lg"
            >
              <KeyRound className="w-4 h-4" aria-hidden="true" />
              <span>
                {submittingAuth
                  ? 'Authenticating...'
                  : requiresSetup
                  ? 'Create Super Admin'
                  : 'Sign In to Dashboard'}
              </span>
            </button>
          </form>
        )}
      </div>
    );
  }

  // ============================================================================
  // SCOPED COLLEGE MANAGEMENT WORKSPACE (College Admin OR Super Admin drill-down)
  // ============================================================================
  if (managedCollegeId !== null && collegeProfile) {
    const col = collegeProfile.college;
    const authHeaders = {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${adminToken}`,
    };

    const refreshAll = async (msg: string) => {
      await loadCollegeOverview(managedCollegeId);
      if (adminAccount.role === 'super_admin') await loadSuperAdminOverview();
      await onDataUpdated();
      notify(msg);
    };

    return (
      <div className="space-y-6">
        <section className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="text-xs font-semibold uppercase tracking-wide text-blue-900">
              {adminAccount.role === 'super_admin'
                ? 'Super Admin — Scoped College Editor'
                : `College Admin (${adminAccount.username})`}
            </div>
            <h1 className="font-display text-2xl font-bold text-slate-900">{col.name}</h1>
            <p className="text-xs text-slate-500">
              {col.district} · Last Updated: {col.updatedAt.slice(0, 19).replace('T', ' ')} UTC · Changes propagate automatically to the AI Chatbot and Student Dashboard.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {adminAccount.role === 'super_admin' && (
              <button
                type="button"
                onClick={() => {
                  setManagedCollegeId(null);
                  setCollegeProfile(null);
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg"
              >
                <ArrowLeft className="w-4 h-4" aria-hidden="true" />
                <span>Back to Super Admin</span>
              </button>
            )}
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

        {statusMessage && (
          <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-800">
            {statusMessage}
          </div>
        )}

        {/* Scoped KPIs */}
        <section className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="bg-white border border-slate-200 rounded-xl p-4">
            <div className="text-xs text-slate-500">Departments / Courses</div>
            <div className="font-display text-2xl font-bold text-slate-900 tabular-nums mt-1">
              {collegeStats.departmentsCount ?? 0} / {collegeStats.coursesCount ?? 0}
            </div>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-4">
            <div className="text-xs text-slate-500">Faculty / Facilities</div>
            <div className="font-display text-2xl font-bold text-slate-900 tabular-nums mt-1">
              {collegeStats.facultyCount ?? 0} / {collegeStats.facilitiesCount ?? 0}
            </div>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-4">
            <div className="text-xs text-slate-500">Fee Rules / FAQs</div>
            <div className="font-display text-2xl font-bold text-slate-900 tabular-nums mt-1">
              {collegeStats.feesCount ?? 0} / {collegeStats.faqsCount ?? 0}
            </div>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-4">
            <div className="text-xs text-slate-500">Enquiries / Students</div>
            <div className="font-display text-2xl font-bold text-slate-900 tabular-nums mt-1">
              {collegeStats.enquiriesCount ?? 0} / {collegeStats.studentsSelectedCount ?? 0}
            </div>
          </div>
        </section>

        {/* Sub-navigation */}
        <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3">
          {(
            [
              ['profile', 'Profile & Admissions'],
              ['academics', 'Departments & Courses'],
              ['faculty', 'Faculty & Facilities'],
              ['fees', 'Fee Structure & Placements'],
              ['faqs', 'College FAQs & Logs'],
            ] as Array<[CollegeTab, string]>
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setCollegeTab(id)}
              className={`px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors ${
                collegeTab === id
                  ? 'bg-blue-900 text-white'
                  : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {collegeTab === 'profile' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                const res = await fetch(`/api/colleges/${managedCollegeId}/profile`, {
                  method: 'PUT',
                  headers: authHeaders,
                  body: JSON.stringify(profileForm),
                });
                if (res.ok) await refreshAll('College profile updated and synced to chatbot.');
              }}
              className="bg-white border border-slate-200 rounded-xl p-6 space-y-3"
            >
              <h2 className="font-display text-lg font-bold text-slate-900">General Information</h2>
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="text"
                  value={profileForm.collegeCode}
                  onChange={(e) => setProfileForm({ ...profileForm, collegeCode: e.target.value })}
                  placeholder="College Code"
                  className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
                <input
                  type="text"
                  value={profileForm.establishmentYear}
                  onChange={(e) =>
                    setProfileForm({ ...profileForm, establishmentYear: e.target.value })
                  }
                  placeholder="Establishment Year"
                  className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <input
                type="text"
                required
                value={profileForm.name}
                onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })}
                placeholder="College Name"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="text"
                  required
                  value={profileForm.district}
                  onChange={(e) => setProfileForm({ ...profileForm, district: e.target.value })}
                  placeholder="District"
                  className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
                <input
                  type="text"
                  value={profileForm.location}
                  onChange={(e) => setProfileForm({ ...profileForm, location: e.target.value })}
                  placeholder="Location"
                  className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <input
                type="text"
                value={profileForm.address}
                onChange={(e) => setProfileForm({ ...profileForm, address: e.target.value })}
                placeholder="Full Address"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="text"
                  value={profileForm.contactNumber}
                  onChange={(e) =>
                    setProfileForm({ ...profileForm, contactNumber: e.target.value })
                  }
                  placeholder="Contact Number"
                  className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
                <input
                  type="text"
                  value={profileForm.email}
                  onChange={(e) => setProfileForm({ ...profileForm, email: e.target.value })}
                  placeholder="Official Email"
                  className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <input
                type="text"
                value={profileForm.website}
                onChange={(e) => setProfileForm({ ...profileForm, website: e.target.value })}
                placeholder="Official Website"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
              <button
                type="submit"
                className="px-4 py-2 text-sm font-semibold text-white bg-blue-900 hover:bg-blue-800 rounded-lg"
              >
                Save General Profile
              </button>
            </form>

            <form
              onSubmit={async (e) => {
                e.preventDefault();
                const res = await fetch(`/api/colleges/${managedCollegeId}/admissions`, {
                  method: 'PUT',
                  headers: authHeaders,
                  body: JSON.stringify(admForm),
                });
                if (res.ok) await refreshAll('Admissions & academic calendar saved.');
              }}
              className="bg-white border border-slate-200 rounded-xl p-6 space-y-3"
            >
              <h2 className="font-display text-lg font-bold text-slate-900">
                Admissions &amp; Academic Calendar
              </h2>
              <textarea
                rows={2}
                required
                value={admForm.procedureDetails}
                onChange={(e) => setAdmForm({ ...admForm, procedureDetails: e.target.value })}
                placeholder="Admission procedure (KEA KCET, COMEDK, Management)..."
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
              <textarea
                rows={2}
                value={admForm.eligibilityCriteria}
                onChange={(e) => setAdmForm({ ...admForm, eligibilityCriteria: e.target.value })}
                placeholder="Eligibility criteria..."
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
              <textarea
                rows={2}
                value={admForm.requiredDocuments}
                onChange={(e) => setAdmForm({ ...admForm, requiredDocuments: e.target.value })}
                placeholder="Required documents..."
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
              <input
                type="text"
                value={admForm.admissionCategories}
                onChange={(e) => setAdmForm({ ...admForm, admissionCategories: e.target.value })}
                placeholder="Admission Categories (KCET / COMEDK / SNQ / Management)"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
              <input
                type="text"
                value={admForm.academicCalendar}
                onChange={(e) => setAdmForm({ ...admForm, academicCalendar: e.target.value })}
                placeholder="Academic Calendar / Schedule reference"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
              <button
                type="submit"
                className="px-4 py-2 text-sm font-semibold text-white bg-blue-900 hover:bg-blue-800 rounded-lg"
              >
                Save Admissions Info
              </button>
            </form>
          </div>
        )}

        {collegeTab === 'academics' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
              <h2 className="font-display text-lg font-bold text-slate-900">Departments</h2>
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  const res = await fetch(`/api/colleges/${managedCollegeId}/departments`, {
                    method: 'POST',
                    headers: authHeaders,
                    body: JSON.stringify(deptForm),
                  });
                  if (res.ok) {
                    setDeptForm({ code: '', name: '', description: '' });
                    await refreshAll('Department added.');
                  }
                }}
                className="space-y-2.5"
              >
                <div className="grid grid-cols-3 gap-2">
                  <input
                    type="text"
                    required
                    value={deptForm.code}
                    onChange={(e) => setDeptForm({ ...deptForm, code: e.target.value })}
                    placeholder="Code (CSE)"
                    className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                  <input
                    type="text"
                    required
                    value={deptForm.name}
                    onChange={(e) => setDeptForm({ ...deptForm, name: e.target.value })}
                    placeholder="Department Name"
                    className="col-span-2 px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
                <input
                  type="text"
                  value={deptForm.description}
                  onChange={(e) => setDeptForm({ ...deptForm, description: e.target.value })}
                  placeholder="Verified description"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-blue-900 rounded-lg"
                >
                  <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Add Department</span>
                </button>
              </form>

              <div className="space-y-2 max-h-[320px] overflow-y-auto">
                {collegeProfile.departments.map((d) => (
                  <div
                    key={d.id}
                    className="p-3 rounded-lg bg-slate-50 border border-slate-200 flex items-center justify-between gap-2"
                  >
                    <div>
                      <div className="text-xs font-bold text-slate-900">
                        {d.name} ({d.code})
                      </div>
                      <div className="text-xs text-slate-600">{d.description}</div>
                    </div>
                    <button
                      type="button"
                      onClick={async () => {
                        const res = await fetch(
                          `/api/colleges/${managedCollegeId}/departments/${d.id}`,
                          { method: 'DELETE', headers: authHeaders }
                        );
                        if (res.ok) await refreshAll('Department deleted.');
                      }}
                      className="p-1.5 text-slate-400 hover:text-red-600"
                      aria-label={`Delete ${d.name}`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            </section>

            <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
              <h2 className="font-display text-lg font-bold text-slate-900">Courses Offered</h2>
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  const res = await fetch(`/api/colleges/${managedCollegeId}/courses`, {
                    method: 'POST',
                    headers: authHeaders,
                    body: JSON.stringify(courseForm),
                  });
                  if (res.ok) {
                    setCourseForm({
                      courseName: '',
                      branch: '',
                      degreeType: 'UG (B.E.)',
                      duration: '4 Years (8 Semesters)',
                      intake: '',
                      schemeSyllabus: 'VTU CBCS Scheme',
                    });
                    await refreshAll('Course added.');
                  }
                }}
                className="space-y-2.5"
              >
                <input
                  type="text"
                  required
                  value={courseForm.courseName}
                  onChange={(e) => setCourseForm({ ...courseForm, courseName: e.target.value })}
                  placeholder="Course Name (e.g. B.E. in Computer Science)"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
                <div className="grid grid-cols-3 gap-2">
                  <input
                    type="text"
                    value={courseForm.branch}
                    onChange={(e) => setCourseForm({ ...courseForm, branch: e.target.value })}
                    placeholder="Branch (CSE)"
                    className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                  <input
                    type="text"
                    value={courseForm.degreeType}
                    onChange={(e) => setCourseForm({ ...courseForm, degreeType: e.target.value })}
                    placeholder="Degree"
                    className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                  <input
                    type="text"
                    value={courseForm.intake}
                    onChange={(e) => setCourseForm({ ...courseForm, intake: e.target.value })}
                    placeholder="Intake (e.g. 120)"
                    className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-blue-900 rounded-lg"
                >
                  <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Add Course</span>
                </button>
              </form>

              <div className="space-y-2 max-h-[320px] overflow-y-auto">
                {collegeProfile.courses.map((c) => (
                  <div
                    key={c.id}
                    className="p-3 rounded-lg bg-slate-50 border border-slate-200 flex items-center justify-between gap-2"
                  >
                    <div>
                      <div className="text-xs font-bold text-slate-900">{c.courseName}</div>
                      <div className="text-xs text-slate-600">
                        {c.degreeType} · Intake: {c.intake} · {c.duration}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={async () => {
                        const res = await fetch(
                          `/api/colleges/${managedCollegeId}/courses/${c.id}`,
                          { method: 'DELETE', headers: authHeaders }
                        );
                        if (res.ok) await refreshAll('Course deleted.');
                      }}
                      className="p-1.5 text-slate-400 hover:text-red-600"
                      aria-label={`Delete ${c.courseName}`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            </section>
          </div>
        )}

        {collegeTab === 'faculty' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
              <h2 className="font-display text-lg font-bold text-slate-900">Faculty Directory</h2>
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  const res = await fetch(`/api/colleges/${managedCollegeId}/faculty`, {
                    method: 'POST',
                    headers: authHeaders,
                    body: JSON.stringify(facultyForm),
                  });
                  if (res.ok) {
                    setFacultyForm({
                      departmentName: '',
                      name: '',
                      designation: 'Assistant Professor',
                      qualification: 'M.Tech.',
                      email: '',
                    });
                    await refreshAll('Faculty member added.');
                  }
                }}
                className="space-y-2.5"
              >
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    required
                    value={facultyForm.name}
                    onChange={(e) => setFacultyForm({ ...facultyForm, name: e.target.value })}
                    placeholder="Verified Faculty Name"
                    className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                  <input
                    type="text"
                    required
                    value={facultyForm.departmentName}
                    onChange={(e) =>
                      setFacultyForm({ ...facultyForm, departmentName: e.target.value })
                    }
                    placeholder="Department (e.g. CSE)"
                    className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    value={facultyForm.designation}
                    onChange={(e) => setFacultyForm({ ...facultyForm, designation: e.target.value })}
                    placeholder="Designation"
                    className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                  <input
                    type="text"
                    value={facultyForm.qualification}
                    onChange={(e) =>
                      setFacultyForm({ ...facultyForm, qualification: e.target.value })
                    }
                    placeholder="Qualification"
                    className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-blue-900 rounded-lg"
                >
                  <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Add Verified Faculty</span>
                </button>
              </form>

              <div className="space-y-2 max-h-[280px] overflow-y-auto">
                {collegeProfile.faculty.map((f) => (
                  <div
                    key={f.id}
                    className="p-3 rounded-lg bg-slate-50 border border-slate-200 flex items-center justify-between"
                  >
                    <div>
                      <div className="text-xs font-bold text-slate-900">{f.name}</div>
                      <div className="text-xs text-slate-600">
                        {f.designation} · {f.departmentName} ({f.qualification})
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={async () => {
                        const res = await fetch(
                          `/api/colleges/${managedCollegeId}/faculty/${f.id}`,
                          { method: 'DELETE', headers: authHeaders }
                        );
                        if (res.ok) await refreshAll('Faculty record deleted.');
                      }}
                      className="p-1.5 text-slate-400 hover:text-red-600"
                      aria-label={`Delete ${f.name}`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            </section>

            <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
              <h2 className="font-display text-lg font-bold text-slate-900">Campus Facilities</h2>
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  const res = await fetch(`/api/colleges/${managedCollegeId}/facilities`, {
                    method: 'POST',
                    headers: authHeaders,
                    body: JSON.stringify(facilityForm),
                  });
                  if (res.ok) {
                    setFacilityForm({ facilityType: 'Library', title: '', details: '' });
                    await refreshAll('Facility added.');
                  }
                }}
                className="space-y-2.5"
              >
                <div className="grid grid-cols-2 gap-2">
                  <select
                    value={facilityForm.facilityType}
                    onChange={(e) =>
                      setFacilityForm({ ...facilityForm, facilityType: e.target.value })
                    }
                    className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                  >
                    <option value="Library">Library</option>
                    <option value="Laboratories">Laboratories</option>
                    <option value="Computer Facilities">Computer Facilities</option>
                    <option value="Hostel">Hostel</option>
                    <option value="Transportation">Transportation</option>
                    <option value="Sports">Sports</option>
                    <option value="Cafeteria">Cafeteria</option>
                  </select>
                  <input
                    type="text"
                    value={facilityForm.title}
                    onChange={(e) => setFacilityForm({ ...facilityForm, title: e.target.value })}
                    placeholder="Title (e.g. Central Library)"
                    className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
                <textarea
                  rows={2}
                  required
                  value={facilityForm.details}
                  onChange={(e) => setFacilityForm({ ...facilityForm, details: e.target.value })}
                  placeholder="Verified facility details..."
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-blue-900 rounded-lg"
                >
                  <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Add Facility</span>
                </button>
              </form>

              <div className="space-y-2 max-h-[280px] overflow-y-auto">
                {collegeProfile.facilities.map((fac) => (
                  <div
                    key={fac.id}
                    className="p-3 rounded-lg bg-slate-50 border border-slate-200 flex items-center justify-between gap-2"
                  >
                    <div>
                      <div className="text-xs font-bold text-slate-900">
                        {fac.facilityType}: {fac.title}
                      </div>
                      <div className="text-xs text-slate-600">{fac.details}</div>
                    </div>
                    <button
                      type="button"
                      onClick={async () => {
                        const res = await fetch(
                          `/api/colleges/${managedCollegeId}/facilities/${fac.id}`,
                          { method: 'DELETE', headers: authHeaders }
                        );
                        if (res.ok) await refreshAll('Facility deleted.');
                      }}
                      className="p-1.5 text-slate-400 hover:text-red-600"
                      aria-label={`Delete ${fac.title}`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            </section>
          </div>
        )}

        {collegeTab === 'fees' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
              <h2 className="font-display text-lg font-bold text-slate-900">Fee Structure</h2>
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  const res = await fetch(`/api/colleges/${managedCollegeId}/fees`, {
                    method: 'POST',
                    headers: authHeaders,
                    body: JSON.stringify(feeForm),
                  });
                  if (res.ok) {
                    setFeeForm({
                      quotaCategory: 'KCET Quota',
                      courseOrProgram: 'B.E.',
                      annualFee: '',
                      notes: '',
                    });
                    await refreshAll('Fee structure entry saved.');
                  }
                }}
                className="space-y-2.5"
              >
                <div className="grid grid-cols-3 gap-2">
                  <input
                    type="text"
                    required
                    value={feeForm.quotaCategory}
                    onChange={(e) => setFeeForm({ ...feeForm, quotaCategory: e.target.value })}
                    placeholder="Quota (KCET)"
                    className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                  <input
                    type="text"
                    value={feeForm.courseOrProgram}
                    onChange={(e) => setFeeForm({ ...feeForm, courseOrProgram: e.target.value })}
                    placeholder="Program (B.E.)"
                    className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                  <input
                    type="text"
                    required
                    value={feeForm.annualFee}
                    onChange={(e) => setFeeForm({ ...feeForm, annualFee: e.target.value })}
                    placeholder="₹1,07,000"
                    className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-blue-900 rounded-lg"
                >
                  <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Add Fee Entry</span>
                </button>
              </form>

              <div className="space-y-2">
                {collegeProfile.fees.map((f) => (
                  <div
                    key={f.id}
                    className="p-3 rounded-lg bg-slate-50 border border-slate-200 flex items-center justify-between"
                  >
                    <div className="text-xs">
                      <span className="font-bold text-slate-900">{f.quotaCategory}</span> ({f.courseOrProgram}) —{' '}
                      <span className="font-semibold text-blue-900">{f.annualFee}</span>
                    </div>
                    <button
                      type="button"
                      onClick={async () => {
                        const res = await fetch(
                          `/api/colleges/${managedCollegeId}/fees/${f.id}`,
                          { method: 'DELETE', headers: authHeaders }
                        );
                        if (res.ok) await refreshAll('Fee entry removed.');
                      }}
                      className="p-1.5 text-slate-400 hover:text-red-600"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            </section>

            <form
              onSubmit={async (e) => {
                e.preventDefault();
                const res = await fetch(`/api/colleges/${managedCollegeId}/placements`, {
                  method: 'PUT',
                  headers: authHeaders,
                  body: JSON.stringify(placementForm),
                });
                if (res.ok) await refreshAll('Placement information updated.');
              }}
              className="bg-white border border-slate-200 rounded-xl p-6 space-y-3"
            >
              <h2 className="font-display text-lg font-bold text-slate-900">
                Placements &amp; Training Cell
              </h2>
              <textarea
                rows={2}
                required
                value={placementForm.placementSummary}
                onChange={(e) =>
                  setPlacementForm({ ...placementForm, placementSummary: e.target.value })
                }
                placeholder="Verified placement summary..."
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
              <textarea
                rows={2}
                value={placementForm.visitingCompanies}
                onChange={(e) =>
                  setPlacementForm({ ...placementForm, visitingCompanies: e.target.value })
                }
                placeholder="Verified recruiting companies..."
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
              <input
                type="text"
                value={placementForm.trainingActivities}
                onChange={(e) =>
                  setPlacementForm({ ...placementForm, trainingActivities: e.target.value })
                }
                placeholder="Aptitude, coding & soft-skills training activities"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
              <input
                type="text"
                value={placementForm.internshipOpportunities}
                onChange={(e) =>
                  setPlacementForm({ ...placementForm, internshipOpportunities: e.target.value })
                }
                placeholder="Internship opportunities"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
              <button
                type="submit"
                className="px-4 py-2 text-sm font-semibold text-white bg-blue-900 hover:bg-blue-800 rounded-lg"
              >
                Save Placement Details
              </button>
            </form>
          </div>
        )}

        {collegeTab === 'faqs' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
              <h2 className="font-display text-lg font-bold text-slate-900">College-Specific FAQs</h2>
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  const res = await fetch(`/api/colleges/${managedCollegeId}/faqs`, {
                    method: 'POST',
                    headers: authHeaders,
                    body: JSON.stringify(collegeFaqForm),
                  });
                  if (res.ok) {
                    setCollegeFaqForm({
                      category: 'Admissions',
                      question: '',
                      keywords: '',
                      answer: '',
                    });
                    await refreshAll('College FAQ published to chatbot.');
                  }
                }}
                className="space-y-2.5"
              >
                <select
                  value={collegeFaqForm.category}
                  onChange={(e) =>
                    setCollegeFaqForm({ ...collegeFaqForm, category: e.target.value as FaqCategory })
                  }
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                >
                  {categories.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  required
                  value={collegeFaqForm.question}
                  onChange={(e) => setCollegeFaqForm({ ...collegeFaqForm, question: e.target.value })}
                  placeholder="Question"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
                <input
                  type="text"
                  value={collegeFaqForm.keywords}
                  onChange={(e) => setCollegeFaqForm({ ...collegeFaqForm, keywords: e.target.value })}
                  placeholder="NLP keywords (optional)"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
                <textarea
                  rows={3}
                  required
                  value={collegeFaqForm.answer}
                  onChange={(e) => setCollegeFaqForm({ ...collegeFaqForm, answer: e.target.value })}
                  placeholder="Verified answer"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-semibold text-white bg-blue-900 rounded-lg"
                >
                  Add College FAQ
                </button>
              </form>

              <div className="space-y-2 max-h-[260px] overflow-y-auto">
                {collegeProfile.faqs.map((faq) => (
                  <div
                    key={faq.id}
                    className="p-3 rounded-lg bg-slate-50 border border-slate-200 flex items-start justify-between gap-2"
                  >
                    <div className="text-xs">
                      <div className="font-bold text-slate-900">{faq.question}</div>
                      <p className="text-slate-600 mt-0.5">{faq.answer}</p>
                    </div>
                    <button
                      type="button"
                      onClick={async () => {
                        const res = await fetch(
                          `/api/colleges/${managedCollegeId}/faqs/${faq.id}`,
                          { method: 'DELETE', headers: authHeaders }
                        );
                        if (res.ok) await refreshAll('FAQ deleted.');
                      }}
                      className="p-1 text-slate-400 hover:text-red-600"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            </section>

            <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
              <h2 className="font-display text-lg font-bold text-slate-900">
                College Update Audit &amp; Student Enquiries
              </h2>
              <div className="space-y-2 max-h-[220px] overflow-y-auto">
                {collegeUpdates.map((u) => (
                  <div key={u.id} className="text-xs p-2.5 rounded bg-slate-50 border border-slate-200">
                    <span className="font-semibold text-blue-900">
                      {u.tableName} ({u.action})
                    </span>{' '}
                    — {u.summary} · <span className="text-slate-500">{u.updatedAt.slice(0, 16)}</span>
                  </div>
                ))}
              </div>

              <h3 className="font-display text-sm font-bold text-slate-900 pt-2">
                Recent Scoped Enquiries ({collegeEnquiries.length})
              </h3>
              <div className="space-y-2 max-h-[200px] overflow-y-auto">
                {collegeEnquiries.map((e) => (
                  <div key={e.id} className="text-xs p-2.5 rounded border border-slate-200">
                    <div className="font-semibold text-slate-900">{e.question}</div>
                    <div className="text-slate-500">
                      {e.studentName} ({e.studentUsn}) · Cosine: {e.similarityScore.toFixed(4)}
                    </div>
                  </div>
                ))}
              </div>
            </section>
          </div>
        )}
      </div>
    );
  }

  // ============================================================================
  // SUPER ADMIN GOVERNANCE DASHBOARD
  // ============================================================================
  const authHeaders = {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${adminToken}`,
  };

  return (
    <div className="space-y-6">
      <section className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-blue-900">
            <ShieldCheck className="w-4 h-4" aria-hidden="true" />
            <span>VTU Belagavi Regional Super Admin</span>
          </div>
          <h1 className="font-display text-2xl font-bold text-slate-900">
            Multi-College Governance Dashboard
          </h1>
          <p className="text-xs text-slate-500">
            Manage the complete VTU directory, provision College Admin accounts, maintain VTU academic regulations, and audit database updates.
          </p>
        </div>

        <button
          type="button"
          onClick={onLogout}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg self-start sm:self-center"
        >
          <LogOut className="w-4 h-4" aria-hidden="true" />
          <span>Logout ({adminAccount.username})</span>
        </button>
      </section>

      {statusMessage && (
        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-800">
          {statusMessage}
        </div>
      )}

      {/* Platform KPI Row */}
      <section className="grid grid-cols-2 md:grid-cols-6 gap-3">
        {[
          ['VTU Colleges', superStats.totalColleges ?? 0],
          ['College Admins', superStats.totalCollegeAdmins ?? 0],
          ['Students', superStats.totalStudents ?? 0],
          ['Chat Enquiries', superStats.totalEnquiries ?? 0],
          ['Audit Updates', superStats.totalUpdates ?? 0],
          ['FAQs', superStats.totalFaqs ?? 0],
        ].map(([label, value]) => (
          <div key={String(label)} className="bg-white border border-slate-200 rounded-xl p-4">
            <div className="text-xs text-slate-500">{label}</div>
            <div className="font-display text-2xl font-bold text-slate-900 tabular-nums mt-1">
              {value}
            </div>
          </div>
        ))}
      </section>

      {/* Navigation Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3">
        {(
          [
            ['colleges', 'VTU College Directory'],
            ['admins', 'College Admins'],
            ['vtu', 'VTU Rules & Global FAQs'],
            ['audit', 'Update Audit & Enquiries'],
          ] as Array<[SuperTab, string]>
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setSuperTab(id)}
            className={`px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors ${
              superTab === id
                ? 'bg-blue-900 text-white'
                : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {superTab === 'colleges' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              const res = await fetch('/api/super-admin/colleges', {
                method: 'POST',
                headers: authHeaders,
                body: JSON.stringify(newCollege),
              });
              if (res.ok) {
                setNewCollege({
                  collegeCode: '',
                  name: '',
                  district: '',
                  location: '',
                  address: '',
                  contactNumber: '',
                  email: '',
                  website: '',
                  category: 'Affiliated Engineering College',
                  establishmentYear: '',
                });
                await loadSuperAdminOverview();
                await onDataUpdated();
                notify('Added new VTU institution to regional directory.');
              }
            }}
            className="lg:col-span-4 bg-white border border-slate-200 rounded-xl p-5 space-y-3 self-start"
          >
            <h2 className="font-display text-base font-bold text-slate-900 flex items-center gap-2">
              <Building2 className="w-4 h-4 text-blue-900" aria-hidden="true" />
              <span>Add VTU Institution</span>
            </h2>
            <input
              type="text"
              required
              value={newCollege.name}
              onChange={(e) => setNewCollege({ ...newCollege, name: e.target.value })}
              placeholder="Official College Name"
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                required
                value={newCollege.district}
                onChange={(e) => setNewCollege({ ...newCollege, district: e.target.value })}
                placeholder="District"
                className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
              <input
                type="text"
                required
                value={newCollege.location}
                onChange={(e) => setNewCollege({ ...newCollege, location: e.target.value })}
                placeholder="City / Location"
                className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <input
              type="text"
              value={newCollege.address}
              onChange={(e) => setNewCollege({ ...newCollege, address: e.target.value })}
              placeholder="Address"
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                value={newCollege.contactNumber}
                onChange={(e) => setNewCollege({ ...newCollege, contactNumber: e.target.value })}
                placeholder="Phone"
                className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
              <input
                type="text"
                value={newCollege.collegeCode}
                onChange={(e) => setNewCollege({ ...newCollege, collegeCode: e.target.value })}
                placeholder="Code"
                className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <input
              type="text"
              value={newCollege.website}
              onChange={(e) => setNewCollege({ ...newCollege, website: e.target.value })}
              placeholder="Official Website URL"
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
            <select
              value={newCollege.category}
              onChange={(e) => setNewCollege({ ...newCollege, category: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
            >
              <option value="Affiliated Engineering College">Affiliated Engineering College</option>
              <option value="Government Engineering College">Government Engineering College</option>
              <option value="Architecture Institution">Architecture Institution</option>
            </select>
            <button
              type="submit"
              className="w-full py-2.5 text-sm font-semibold text-white bg-blue-900 hover:bg-blue-800 rounded-lg"
            >
              Add Institution
            </button>
          </form>

          <section className="lg:col-span-8 bg-white border border-slate-200 rounded-xl p-5 space-y-3">
            <h2 className="font-display text-base font-bold text-slate-900">
              Registered VTU Belagavi Institutions ({allColleges.length})
            </h2>
            <div className="overflow-x-auto max-h-[540px] overflow-y-auto">
              <table className="w-full text-xs text-left">
                <thead className="uppercase text-slate-500 border-b border-slate-200 sticky top-0 bg-white">
                  <tr>
                    <th className="py-2 pr-3">College Name</th>
                    <th className="py-2 pr-3">District</th>
                    <th className="py-2 pr-3">Category</th>
                    <th className="py-2 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {allColleges.map((col) => (
                    <tr key={col.id}>
                      <td className="py-2.5 pr-3 font-semibold text-slate-900">{col.name}</td>
                      <td className="py-2.5 pr-3 text-slate-600">{col.district}</td>
                      <td className="py-2.5 pr-3 text-slate-500">{col.category}</td>
                      <td className="py-2.5 text-right whitespace-nowrap space-x-2">
                        <button
                          type="button"
                          onClick={() => setManagedCollegeId(col.id)}
                          className="px-2.5 py-1 text-xs font-semibold text-blue-900 bg-blue-50 hover:bg-blue-100 rounded"
                        >
                          Manage Data
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            const res = await fetch(`/api/super-admin/colleges/${col.id}`, {
                              method: 'DELETE',
                              headers: authHeaders,
                            });
                            if (res.ok) {
                              await loadSuperAdminOverview();
                              await onDataUpdated();
                              notify(`Removed "${col.name}"`);
                            }
                          }}
                          className="p-1 text-slate-400 hover:text-red-600 align-middle"
                          aria-label={`Delete ${col.name}`}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}

      {superTab === 'admins' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              const res = await fetch('/api/super-admin/admins', {
                method: 'POST',
                headers: authHeaders,
                body: JSON.stringify({
                  ...newAdmin,
                  collegeId: Number(newAdmin.collegeId),
                }),
              });
              const data = (await res.json()) as { error?: string };
              if (res.ok) {
                setNewAdmin((prev) => ({ ...prev, username: '', password: '', email: '' }));
                await loadSuperAdminOverview();
                notify('College Admin provisioned successfully.');
              } else {
                notify(data.error || 'Failed to create College Admin.');
              }
            }}
            className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-5 space-y-3 self-start"
          >
            <h2 className="font-display text-base font-bold text-slate-900 flex items-center gap-2">
              <UserPlus className="w-4 h-4 text-blue-900" aria-hidden="true" />
              <span>Provision College Admin</span>
            </h2>
            <select
              required
              value={newAdmin.collegeId}
              onChange={(e) => setNewAdmin({ ...newAdmin, collegeId: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
            >
              {allColleges.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({c.district})
                </option>
              ))}
            </select>
            <input
              type="text"
              required
              value={newAdmin.username}
              onChange={(e) => setNewAdmin({ ...newAdmin, username: e.target.value })}
              placeholder="Username (e.g. aitm_admin)"
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
            <input
              type="email"
              value={newAdmin.email}
              onChange={(e) => setNewAdmin({ ...newAdmin, email: e.target.value })}
              placeholder="Admin Official Email"
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
            <input
              type="password"
              required
              minLength={6}
              value={newAdmin.password}
              onChange={(e) => setNewAdmin({ ...newAdmin, password: e.target.value })}
              placeholder="Password (6+ chars)"
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
            <button
              type="submit"
              className="w-full py-2.5 text-sm font-semibold text-white bg-blue-900 hover:bg-blue-800 rounded-lg"
            >
              Create Scoped College Admin
            </button>
          </form>

          <section className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-5 space-y-3">
            <h2 className="font-display text-base font-bold text-slate-900">
              Admin Accounts ({adminsList.length})
            </h2>
            <div className="space-y-2">
              {adminsList.map((adm) => (
                <div
                  key={adm.id}
                  className="p-3.5 rounded-lg bg-slate-50 border border-slate-200 flex items-center justify-between gap-3"
                >
                  <div className="text-xs">
                    <div className="font-bold text-slate-900">
                      {adm.username}{' '}
                      <span className="font-mono text-blue-900">[{adm.role}]</span>
                    </div>
                    <div className="text-slate-600 mt-0.5">
                      {adm.collegeName ? `Assigned: ${adm.collegeName}` : 'All VTU Colleges (Super Admin)'}
                    </div>
                  </div>
                  {adm.role === 'college_admin' && (
                    <button
                      type="button"
                      onClick={async () => {
                        const res = await fetch(`/api/super-admin/admins/${adm.id}`, {
                          method: 'DELETE',
                          headers: authHeaders,
                        });
                        if (res.ok) {
                          await loadSuperAdminOverview();
                          notify(`Deleted College Admin "${adm.username}"`);
                        }
                      }}
                      className="p-1.5 text-slate-400 hover:text-red-600"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </section>
        </div>
      )}

      {superTab === 'vtu' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <section className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
            <h2 className="font-display text-base font-bold text-slate-900">
              VTU Academic Information
            </h2>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                const res = await fetch('/api/super-admin/vtu-info', {
                  method: 'POST',
                  headers: authHeaders,
                  body: JSON.stringify(newVtu),
                });
                if (res.ok) {
                  setNewVtu({
                    topic: '',
                    schemeName: 'VTU 2022 CBCS Scheme',
                    details: '',
                    circularReference: 'Verify at vtu.ac.in',
                    keywords: '',
                  });
                  await loadSuperAdminOverview();
                  await onDataUpdated();
                  notify('VTU academic rule added.');
                }
              }}
              className="space-y-2.5"
            >
              <input
                type="text"
                required
                value={newVtu.topic}
                onChange={(e) => setNewVtu({ ...newVtu, topic: e.target.value })}
                placeholder="Topic Title"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
              <textarea
                rows={2}
                required
                value={newVtu.details}
                onChange={(e) => setNewVtu({ ...newVtu, details: e.target.value })}
                placeholder="Verified VTU rule details..."
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
              <button
                type="submit"
                className="px-4 py-2 text-xs font-semibold text-white bg-blue-900 rounded-lg"
              >
                Add VTU Academic Record
              </button>
            </form>
            <div className="space-y-2 max-h-[300px] overflow-y-auto">
              {vtuRules.map((v) => (
                <div
                  key={v.id}
                  className="p-3 rounded-lg bg-slate-50 border border-slate-200 flex items-start justify-between gap-2 text-xs"
                >
                  <div>
                    <div className="font-bold text-slate-900">{v.topic}</div>
                    <p className="text-slate-600 mt-0.5">{v.details}</p>
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      const res = await fetch(`/api/super-admin/vtu-info/${v.id}`, {
                        method: 'DELETE',
                        headers: authHeaders,
                      });
                      if (res.ok) {
                        await loadSuperAdminOverview();
                        await onDataUpdated();
                        notify('VTU rule deleted.');
                      }
                    }}
                    className="p-1 text-slate-400 hover:text-red-600"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </section>

          <section className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
            <h2 className="font-display text-base font-bold text-slate-900">
              Global VTU FAQs ({globalFaqs.length})
            </h2>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                const res = await fetch('/api/super-admin/faqs', {
                  method: 'POST',
                  headers: authHeaders,
                  body: JSON.stringify(newGlobalFaq),
                });
                if (res.ok) {
                  setNewGlobalFaq({
                    category: 'VTU Academics',
                    question: '',
                    keywords: '',
                    answer: '',
                  });
                  await loadSuperAdminOverview();
                  await onDataUpdated();
                  notify('Global VTU FAQ added.');
                }
              }}
              className="space-y-2.5"
            >
              <select
                value={newGlobalFaq.category}
                onChange={(e) =>
                  setNewGlobalFaq({ ...newGlobalFaq, category: e.target.value as FaqCategory })
                }
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
              >
                {categories.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
              <input
                type="text"
                required
                value={newGlobalFaq.question}
                onChange={(e) => setNewGlobalFaq({ ...newGlobalFaq, question: e.target.value })}
                placeholder="Question"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
              <textarea
                rows={2}
                required
                value={newGlobalFaq.answer}
                onChange={(e) => setNewGlobalFaq({ ...newGlobalFaq, answer: e.target.value })}
                placeholder="Verified answer"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
              <button
                type="submit"
                className="px-4 py-2 text-xs font-semibold text-white bg-blue-900 rounded-lg"
              >
                Add Global FAQ
              </button>
            </form>
            <div className="space-y-2 max-h-[300px] overflow-y-auto">
              {globalFaqs.map((faq) => (
                <div
                  key={faq.id}
                  className="p-3 rounded-lg bg-slate-50 border border-slate-200 flex items-start justify-between gap-2 text-xs"
                >
                  <div>
                    <div className="font-bold text-slate-900">{faq.question}</div>
                    <p className="text-slate-600 mt-0.5">{faq.answer}</p>
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      const res = await fetch(`/api/super-admin/faqs/${faq.id}`, {
                        method: 'DELETE',
                        headers: authHeaders,
                      });
                      if (res.ok) {
                        await loadSuperAdminOverview();
                        await onDataUpdated();
                        notify('Global FAQ deleted.');
                      }
                    }}
                    className="p-1 text-slate-400 hover:text-red-600"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}

      {superTab === 'audit' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <section className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
            <h2 className="font-display text-base font-bold text-slate-900">
              College Update Audit Trail ({auditHistory.length})
            </h2>
            <div className="space-y-2 max-h-[440px] overflow-y-auto">
              {auditHistory.map((u) => (
                <div key={u.id} className="p-3 rounded-lg bg-slate-50 border border-slate-200 text-xs">
                  <div className="flex items-center justify-between text-slate-500">
                    <span className="font-semibold text-blue-900">
                      {u.adminUsername} ({u.adminRole})
                    </span>
                    <span>{u.updatedAt.slice(0, 16)}</span>
                  </div>
                  <div className="font-semibold text-slate-900 mt-0.5">
                    {u.tableName} · {u.action}
                  </div>
                  <p className="text-slate-600">{u.summary}</p>
                </div>
              ))}
            </div>
          </section>

          <section className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
            <h2 className="font-display text-base font-bold text-slate-900">
              Recent Multi-College Enquiries ({allEnquiries.length})
            </h2>
            <div className="space-y-2 max-h-[440px] overflow-y-auto">
              {allEnquiries.map((e) => (
                <div key={e.id} className="p-3 rounded-lg bg-slate-50 border border-slate-200 text-xs">
                  <div className="flex items-center justify-between text-slate-500">
                    <span className="font-semibold text-blue-900">{e.collegeName}</span>
                    <span className="font-mono">Cosine: {e.similarityScore.toFixed(4)}</span>
                  </div>
                  <div className="font-semibold text-slate-900 mt-0.5">{e.question}</div>
                  <div className="text-slate-500">
                    {e.studentName} ({e.studentUsn})
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}
    </div>
  );
};
