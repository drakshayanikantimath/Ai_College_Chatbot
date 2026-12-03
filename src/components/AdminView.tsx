import React, { useEffect, useState } from 'react';
import {
  Check,
  Edit3,
  Lock,
  LogOut,
  Plus,
  Save,
  Settings,
  Trash2,
  X,
} from 'lucide-react';
import type { CollegeConfig, FaqCategory, FaqItem } from '../types.ts';

interface AdminViewProps {
  adminToken: string | null;
  onSetToken: (token: string | null) => void;
  categories: FaqCategory[];
  onDataUpdated: () => Promise<void>;
}

export const AdminView: React.FC<AdminViewProps> = ({
  adminToken,
  onSetToken,
  categories,
  onDataUpdated,
}) => {
  const [authStatus, setAuthStatus] = useState<{
    loading: boolean;
    requiresInitialSetup: boolean;
    envPasswordActive: boolean;
  }>({ loading: true, requiresInitialSetup: false, envPasswordActive: false });

  const [passwordInput, setPasswordInput] = useState('');
  const [confirmPasswordInput, setConfirmPasswordInput] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [authSubmitting, setAuthSubmitting] = useState(false);

  // Admin workspace data
  const [faqs, setFaqs] = useState<FaqItem[]>([]);
  const [config, setConfig] = useState<CollegeConfig | null>(null);
  const [adminSection, setAdminSection] = useState<'faqs' | 'settings'>('faqs');
  const [filterCat, setFilterCat] = useState<'All' | FaqCategory>('All');
  const [searchText, setSearchText] = useState('');
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // New FAQ form state
  const [newCategory, setNewCategory] = useState<FaqCategory>(categories[0] ?? 'College Information');
  const [newQuestion, setNewQuestion] = useState('');
  const [newKeywords, setNewKeywords] = useState('');
  const [newAnswer, setNewAnswer] = useState('');

  // Inline edit state
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editCategory, setEditCategory] = useState<FaqCategory>('College Information');
  const [editQuestion, setEditQuestion] = useState('');
  const [editKeywords, setEditKeywords] = useState('');
  const [editAnswer, setEditAnswer] = useState('');

  const checkAuthStatus = async () => {
    try {
      const res = await fetch('/api/admin/status');
      const data = (await res.json()) as {
        requiresInitialSetup: boolean;
        envPasswordActive: boolean;
      };
      setAuthStatus({
        loading: false,
        requiresInitialSetup: data.requiresInitialSetup,
        envPasswordActive: data.envPasswordActive,
      });
    } catch {
      setAuthStatus({ loading: false, requiresInitialSetup: false, envPasswordActive: false });
    }
  };

  const loadAdminData = async (token: string) => {
    try {
      const res = await fetch('/api/admin/faqs', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.status === 401) {
        onSetToken(null);
        return;
      }
      const data = (await res.json()) as { config: CollegeConfig; faqs: FaqItem[] };
      setConfig(data.config);
      setFaqs(data.faqs);
    } catch {
      setErrorMessage('Failed to load admin records.');
    }
  };

  useEffect(() => {
    void checkAuthStatus();
  }, []);

  useEffect(() => {
    if (adminToken) {
      void loadAdminData(adminToken);
    }
  }, [adminToken]);

  const showSuccess = (msg: string) => {
    setErrorMessage(null);
    setStatusMessage(msg);
    setTimeout(() => setStatusMessage(null), 4000);
  };

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);

    if (authStatus.requiresInitialSetup) {
      if (passwordInput.length < 6) {
        setAuthError('Password must be at least 6 characters.');
        return;
      }
      if (passwordInput !== confirmPasswordInput) {
        setAuthError('Passwords do not match.');
        return;
      }
    }

    setAuthSubmitting(true);
    try {
      const endpoint = authStatus.requiresInitialSetup ? '/api/admin/claim' : '/api/admin/login';
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: passwordInput }),
      });
      const data = (await res.json()) as { token?: string; error?: string };
      if (!res.ok || !data.token) {
        setAuthError(data.error || 'Authentication failed.');
        return;
      }
      setPasswordInput('');
      setConfirmPasswordInput('');
      onSetToken(data.token);
      await checkAuthStatus();
    } catch {
      setAuthError('Network error while authenticating.');
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handleAddFaq = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adminToken) return;
    setErrorMessage(null);

    try {
      const res = await fetch('/api/admin/faqs', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({
          category: newCategory,
          question: newQuestion,
          keywords: newKeywords,
          answer: newAnswer,
        }),
      });
      const data = (await res.json()) as FaqItem & { error?: string };
      if (!res.ok) {
        setErrorMessage(data.error || 'Unable to add FAQ.');
        return;
      }
      setFaqs((prev) => [data, ...prev]);
      setNewQuestion('');
      setNewKeywords('');
      setNewAnswer('');
      await onDataUpdated();
      showSuccess('FAQ added to knowledge base.');
    } catch {
      setErrorMessage('Network error while adding FAQ.');
    }
  };

  const startEditing = (faq: FaqItem) => {
    setEditingId(faq.id);
    setEditCategory(faq.category);
    setEditQuestion(faq.question);
    setEditKeywords(faq.keywords);
    setEditAnswer(faq.answer);
  };

  const handleSaveEdit = async (id: number) => {
    if (!adminToken) return;
    setErrorMessage(null);

    try {
      const res = await fetch(`/api/admin/faqs/${id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({
          category: editCategory,
          question: editQuestion,
          keywords: editKeywords,
          answer: editAnswer,
        }),
      });
      const data = (await res.json()) as FaqItem & { error?: string };
      if (!res.ok) {
        setErrorMessage(data.error || 'Unable to update FAQ.');
        return;
      }
      setFaqs((prev) => prev.map((item) => (item.id === id ? data : item)));
      setEditingId(null);
      await onDataUpdated();
      showSuccess(`FAQ #${id} updated.`);
    } catch {
      setErrorMessage('Network error while updating FAQ.');
    }
  };

  const handleDeleteFaq = async (id: number) => {
    if (!adminToken) return;
    setErrorMessage(null);

    try {
      const res = await fetch(`/api/admin/faqs/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${adminToken}` },
      });
      if (!res.ok) {
        const data = (await res.json()) as { error?: string };
        setErrorMessage(data.error || 'Unable to delete FAQ.');
        return;
      }
      setFaqs((prev) => prev.filter((item) => item.id !== id));
      await onDataUpdated();
      showSuccess(`FAQ #${id} removed.`);
    } catch {
      setErrorMessage('Network error while deleting FAQ.');
    }
  };

  const handleSaveConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adminToken || !config) return;
    setErrorMessage(null);

    try {
      const res = await fetch('/api/admin/config', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify(config),
      });
      const data = (await res.json()) as CollegeConfig & { error?: string };
      if (!res.ok) {
        setErrorMessage(data.error || 'Unable to save configuration.');
        return;
      }
      setConfig(data);
      await onDataUpdated();
      showSuccess('College & VTU scheme configuration saved.');
    } catch {
      setErrorMessage('Network error while saving settings.');
    }
  };

  if (!adminToken) {
    return (
      <div className="max-w-md mx-auto py-8">
        <section className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-5">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-blue-50 border border-blue-100 flex items-center justify-center text-blue-900">
              <Lock className="w-5 h-5" aria-hidden="true" />
            </div>
            <div>
              <h1 className="font-display text-xl font-bold text-slate-900">
                {authStatus.requiresInitialSetup ? 'Claim Admin Password' : 'Admin Portal Sign In'}
              </h1>
              <p className="text-xs text-slate-500">
                {authStatus.requiresInitialSetup
                  ? 'First-run setup: set the administrator password for this deployment.'
                  : 'Sign in to manage college FAQs, VTU scheme rules, and similarity threshold.'}
              </p>
            </div>
          </div>

          {authStatus.loading ? (
            <p className="text-sm text-slate-500">Checking admin authentication status...</p>
          ) : (
            <form onSubmit={handleAuthSubmit} className="space-y-4">
              {authError && (
                <div
                  role="alert"
                  className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs font-medium text-red-700"
                >
                  {authError}
                </div>
              )}

              <div className="space-y-1.5">
                <label htmlFor="admin-password" className="block text-xs font-semibold text-slate-700">
                  {authStatus.requiresInitialSetup ? 'Create Admin Password' : 'Admin Password'}
                </label>
                <input
                  id="admin-password"
                  type="password"
                  required
                  minLength={6}
                  value={passwordInput}
                  onChange={(e) => setPasswordInput(e.target.value)}
                  placeholder="Enter at least 6 characters"
                  className="w-full min-h-[42px] px-3.5 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:bg-white focus:border-blue-800"
                />
              </div>

              {authStatus.requiresInitialSetup && (
                <div className="space-y-1.5">
                  <label
                    htmlFor="admin-password-confirm"
                    className="block text-xs font-semibold text-slate-700"
                  >
                    Confirm Password
                  </label>
                  <input
                    id="admin-password-confirm"
                    type="password"
                    required
                    minLength={6}
                    value={confirmPasswordInput}
                    onChange={(e) => setConfirmPasswordInput(e.target.value)}
                    placeholder="Re-enter password"
                    className="w-full min-h-[42px] px-3.5 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:bg-white focus:border-blue-800"
                  />
                </div>
              )}

              <button
                type="submit"
                disabled={authSubmitting}
                className="w-full min-h-[44px] px-4 py-2.5 text-sm font-semibold text-white bg-blue-900 hover:bg-blue-800 disabled:opacity-50 rounded-lg transition-colors"
              >
                {authSubmitting
                  ? 'Verifying...'
                  : authStatus.requiresInitialSetup
                  ? 'Set Password & Open Console'
                  : 'Sign In'}
              </button>
            </form>
          )}
        </section>
      </div>
    );
  }

  const visibleFaqs = faqs.filter((item) => {
    const matchesCat = filterCat === 'All' || item.category === filterCat;
    if (!matchesCat) return false;
    if (!searchText.trim()) return true;
    const q = searchText.trim().toLowerCase();
    return (
      item.question.toLowerCase().includes(q) ||
      item.answer.toLowerCase().includes(q) ||
      item.keywords.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-6">
      {/* Admin Top Header */}
      <section className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900">
            Admin FAQ &amp; College Configuration Console
          </h1>
          <p className="text-sm text-slate-600 mt-0.5">
            Update questions, answers, VTU scheme notices, and cosine similarity threshold without editing code.
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <div className="flex items-center p-1 bg-slate-100 rounded-lg">
            <button
              type="button"
              onClick={() => setAdminSection('faqs')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                adminSection === 'faqs'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              FAQs ({faqs.length})
            </button>
            <button
              type="button"
              onClick={() => setAdminSection('settings')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                adminSection === 'settings'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Settings className="w-3.5 h-3.5" aria-hidden="true" />
              <span>College &amp; VTU Settings</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => onSetToken(null)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Sign Out</span>
          </button>
        </div>
      </section>

      {statusMessage && (
        <div
          role="status"
          className="px-4 py-3 rounded-xl bg-emerald-50 border border-emerald-200 text-sm font-medium text-emerald-800 flex items-center gap-2"
        >
          <Check className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{statusMessage}</span>
        </div>
      )}

      {errorMessage && (
        <div
          role="alert"
          className="px-4 py-3 rounded-xl bg-red-50 border border-red-200 text-sm font-medium text-red-700"
        >
          {errorMessage}
        </div>
      )}

      {adminSection === 'settings' && config ? (
        <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
          <div>
            <h2 className="font-display text-lg font-semibold text-slate-900">
              Configurable Institution &amp; VTU Scheme Details
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              Answers referencing placeholders like <code className="font-mono">{'{{collegeName}}'}</code> or{' '}
              <code className="font-mono">{'{{vtuScheme}}'}</code> automatically reflect updates saved here.
            </p>
          </div>

          <form onSubmit={handleSaveConfig} className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <label className="space-y-1">
              <span className="text-xs font-semibold text-slate-700">College Name</span>
              <input
                type="text"
                required
                value={config.collegeName}
                onChange={(e) => setConfig({ ...config, collegeName: e.target.value })}
                className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-lg"
              />
            </label>

            <label className="space-y-1">
              <span className="text-xs font-semibold text-slate-700">Short Name / Abbreviation</span>
              <input
                type="text"
                required
                value={config.shortName}
                onChange={(e) => setConfig({ ...config, shortName: e.target.value })}
                className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-lg"
              />
            </label>

            <label className="space-y-1">
              <span className="text-xs font-semibold text-slate-700">Location</span>
              <input
                type="text"
                required
                value={config.location}
                onChange={(e) => setConfig({ ...config, location: e.target.value })}
                className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-lg"
              />
            </label>

            <label className="space-y-1">
              <span className="text-xs font-semibold text-slate-700">KCET / COMEDK College Code</span>
              <input
                type="text"
                required
                value={config.collegeCode}
                onChange={(e) => setConfig({ ...config, collegeCode: e.target.value })}
                className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-lg"
              />
            </label>

            <label className="space-y-1">
              <span className="text-xs font-semibold text-slate-700">College Timings</span>
              <input
                type="text"
                required
                value={config.timings}
                onChange={(e) => setConfig({ ...config, timings: e.target.value })}
                className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-lg"
              />
            </label>

            <label className="space-y-1">
              <span className="text-xs font-semibold text-slate-700">Contact Phone</span>
              <input
                type="text"
                required
                value={config.contactPhone}
                onChange={(e) => setConfig({ ...config, contactPhone: e.target.value })}
                className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-lg"
              />
            </label>

            <label className="space-y-1">
              <span className="text-xs font-semibold text-slate-700">Contact Email</span>
              <input
                type="email"
                required
                value={config.contactEmail}
                onChange={(e) => setConfig({ ...config, contactEmail: e.target.value })}
                className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-lg"
              />
            </label>

            <label className="space-y-1">
              <span className="text-xs font-semibold text-slate-700">Website URL</span>
              <input
                type="text"
                required
                value={config.websiteUrl}
                onChange={(e) => setConfig({ ...config, websiteUrl: e.target.value })}
                className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-lg"
              />
            </label>

            <label className="space-y-1 md:col-span-2">
              <span className="text-xs font-semibold text-slate-700">VTU Affiliation Line</span>
              <input
                type="text"
                required
                value={config.vtuAffiliation}
                onChange={(e) => setConfig({ ...config, vtuAffiliation: e.target.value })}
                className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-lg"
              />
            </label>

            <label className="space-y-1">
              <span className="text-xs font-semibold text-slate-700">Active VTU Scheme</span>
              <input
                type="text"
                required
                value={config.vtuScheme}
                onChange={(e) => setConfig({ ...config, vtuScheme: e.target.value })}
                className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-lg"
              />
            </label>

            <label className="space-y-1">
              <span className="text-xs font-semibold text-slate-700">
                Cosine Similarity Threshold (0.05 – 0.65)
              </span>
              <input
                type="number"
                step="0.01"
                min="0.05"
                max="0.65"
                required
                value={config.similarityThreshold}
                onChange={(e) =>
                  setConfig({
                    ...config,
                    similarityThreshold: Number(e.target.value) || 0.2,
                  })
                }
                className="w-full px-3.5 py-2 text-sm font-mono tabular-nums border border-slate-200 rounded-lg"
              />
            </label>

            <label className="space-y-1 md:col-span-2">
              <span className="text-xs font-semibold text-slate-700">
                VTU Circular Verification Notice
              </span>
              <textarea
                rows={2}
                required
                value={config.vtuCircularNote}
                onChange={(e) => setConfig({ ...config, vtuCircularNote: e.target.value })}
                className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-lg"
              />
            </label>

            <div className="md:col-span-2 pt-2">
              <button
                type="submit"
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-blue-900 hover:bg-blue-800 rounded-lg transition-colors"
              >
                <Save className="w-4 h-4" aria-hidden="true" />
                <span>Save Institution &amp; VTU Settings</span>
              </button>
            </div>
          </form>
        </section>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Add New FAQ Card */}
          <section className="lg:col-span-4 bg-white border border-slate-200 rounded-xl p-5 space-y-4">
            <h2 className="font-display text-base font-semibold text-slate-900">Add New FAQ</h2>
            <form onSubmit={handleAddFaq} className="space-y-3.5">
              <label className="block space-y-1">
                <span className="text-xs font-semibold text-slate-700">Category</span>
                <select
                  value={newCategory}
                  onChange={(e) => setNewCategory(e.target.value as FaqCategory)}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
                >
                  {categories.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block space-y-1">
                <span className="text-xs font-semibold text-slate-700">Question</span>
                <input
                  type="text"
                  required
                  minLength={5}
                  value={newQuestion}
                  onChange={(e) => setNewQuestion(e.target.value)}
                  placeholder="e.g., What is the hostel fee per year?"
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                />
              </label>

              <label className="block space-y-1">
                <span className="text-xs font-semibold text-slate-700">
                  Keywords / Synonyms (optional)
                </span>
                <input
                  type="text"
                  value={newKeywords}
                  onChange={(e) => setNewKeywords(e.target.value)}
                  placeholder="e.g., hostel mess room rent accommodation"
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                />
              </label>

              <label className="block space-y-1">
                <span className="text-xs font-semibold text-slate-700">Answer</span>
                <textarea
                  rows={4}
                  required
                  minLength={5}
                  value={newAnswer}
                  onChange={(e) => setNewAnswer(e.target.value)}
                  placeholder="Enter verified answer..."
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                />
              </label>

              <button
                type="submit"
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-blue-900 hover:bg-blue-800 rounded-lg transition-colors"
              >
                <Plus className="w-4 h-4" aria-hidden="true" />
                <span>Add FAQ</span>
              </button>
            </form>
          </section>

          {/* Stored FAQs Management List */}
          <section className="lg:col-span-8 bg-white border border-slate-200 rounded-xl p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-200">
              <h2 className="font-display text-base font-semibold text-slate-900">
                Stored FAQs (<span className="tabular-nums">{visibleFaqs.length}</span>)
              </h2>

              <div className="flex flex-wrap items-center gap-2">
                <select
                  aria-label="Filter FAQs by category"
                  value={filterCat}
                  onChange={(e) => setFilterCat(e.target.value as 'All' | FaqCategory)}
                  className="px-3 py-1.5 text-xs border border-slate-200 rounded-lg bg-white"
                >
                  <option value="All">All Categories</option>
                  {categories.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>

                <input
                  type="search"
                  value={searchText}
                  onChange={(e) => setSearchText(e.target.value)}
                  placeholder="Filter stored FAQs..."
                  className="px-3 py-1.5 text-xs border border-slate-200 rounded-lg bg-slate-50"
                />
              </div>
            </div>

            <div className="divide-y divide-slate-200">
              {visibleFaqs.map((faq) => {
                const isEditing = editingId === faq.id;
                return (
                  <div key={faq.id} className="py-4 first:pt-0 last:pb-0">
                    {isEditing ? (
                      <div className="space-y-3 bg-slate-50 p-4 rounded-lg border border-slate-200">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-mono font-semibold text-slate-600">
                            Editing FAQ #{faq.id}
                          </span>
                          <select
                            value={editCategory}
                            onChange={(e) => setEditCategory(e.target.value as FaqCategory)}
                            className="px-2.5 py-1 text-xs border border-slate-200 rounded bg-white"
                          >
                            {categories.map((cat) => (
                              <option key={cat} value={cat}>
                                {cat}
                              </option>
                            ))}
                          </select>
                        </div>

                        <input
                          type="text"
                          value={editQuestion}
                          onChange={(e) => setEditQuestion(e.target.value)}
                          className="w-full px-3 py-1.5 text-sm border border-slate-200 rounded bg-white"
                        />
                        <input
                          type="text"
                          value={editKeywords}
                          onChange={(e) => setEditKeywords(e.target.value)}
                          placeholder="Keywords"
                          className="w-full px-3 py-1.5 text-xs border border-slate-200 rounded bg-white"
                        />
                        <textarea
                          rows={3}
                          value={editAnswer}
                          onChange={(e) => setEditAnswer(e.target.value)}
                          className="w-full px-3 py-1.5 text-sm border border-slate-200 rounded bg-white"
                        />

                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => void handleSaveEdit(faq.id)}
                            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-blue-900 hover:bg-blue-800 rounded-md"
                          >
                            <Save className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Save</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingId(null)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-md"
                          >
                            <X className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Cancel</span>
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                        <div className="space-y-1.5 min-w-0">
                          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500">
                            <span className="font-mono tabular-nums font-semibold text-slate-700">
                              #{faq.id}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span className="font-medium text-blue-900">{faq.category}</span>
                            <span aria-hidden="true">·</span>
                            <span className="tabular-nums">
                              Updated {faq.updatedAt.slice(0, 10)}
                            </span>
                          </div>
                          <h3 className="text-sm font-semibold text-slate-900">{faq.question}</h3>
                          <p className="text-sm text-slate-600 leading-relaxed">{faq.answer}</p>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => startEditing(faq)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors"
                          >
                            <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Edit</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleDeleteFaq(faq.id)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-red-700 bg-red-50 hover:bg-red-100 rounded-md transition-colors"
                          >
                            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Delete</span>
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      )}
    </div>
  );
};
