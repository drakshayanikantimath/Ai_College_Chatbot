import React, { useEffect, useRef, useState } from 'react';
import {
  BookOpen,
  Building2,
  ExternalLink,
  Globe,
  MapPin,
  Phone,
  Send,
  Trash2,
  User,
} from 'lucide-react';
import chatbotAvatar from '../assets/images/chatbot_emblem_avatar_1796274104909.jpg';
import type {
  ChatResponsePayload,
  CollegeFullProfile,
  CollegeRecord,
  VtuAcademicRecord,
} from '../types.ts';

export interface ChatMessage {
  id: string;
  role: 'user' | 'bot';
  text: string;
  timestamp: string;
  meta?: {
    collegeName?: string | null;
    category?: string | null;
    matchedSource?: string | null;
    similarity?: number;
    isFallback?: boolean;
    lastUpdated?: string | null;
    suggestions?: Array<{ id: number; question: string; category: string }>;
  };
}

interface ChatViewProps {
  colleges: CollegeRecord[];
  selectedCollegeId: number | null;
  onSelectCollegeId: (id: number | null) => void;
  vtuInfo: VtuAcademicRecord[];
  messages: ChatMessage[];
  onMessagesChange: React.Dispatch<React.SetStateAction<ChatMessage[]>>;
  onClearChat: () => void;
  studentToken: string | null;
  studentName: string | null;
  queuedQuestion: string | null;
  onConsumeQueuedQuestion: () => void;
  onBrowseDirectory: () => void;
  onOpenStudentPortal: () => void;
}

export const ChatView: React.FC<ChatViewProps> = ({
  colleges,
  selectedCollegeId,
  onSelectCollegeId,
  vtuInfo,
  messages,
  onMessagesChange,
  onClearChat,
  studentToken,
  studentName,
  queuedQuestion,
  onConsumeQueuedQuestion,
  onBrowseDirectory,
  onOpenStudentPortal,
}) => {
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [collegeProfile, setCollegeProfile] = useState<CollegeFullProfile | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  const selectedCollege = colleges.find((c) => c.id === selectedCollegeId) ?? null;

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
  }, [messages, sending]);

  useEffect(() => {
    if (!selectedCollegeId) {
      setCollegeProfile(null);
      return;
    }
    let active = true;
    const loadProfile = async () => {
      try {
        const res = await fetch(`/api/colleges/${selectedCollegeId}`);
        if (res.ok && active) {
          setCollegeProfile((await res.json()) as CollegeFullProfile);
        }
      } catch {
        // Ignore network error
      }
    };
    void loadProfile();
    return () => {
      active = false;
    };
  }, [selectedCollegeId]);

  const sendQuery = async (questionText: string) => {
    const trimmed = questionText.trim();
    if (!trimmed || sending) return;

    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      text: trimmed,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    onMessagesChange((prev) => [...prev, userMsg]);
    setInput('');
    setSending(true);

    try {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (studentToken) headers.Authorization = `Bearer ${studentToken}`;

      const res = await fetch('/api/chat', {
        method: 'POST',
        headers,
        body: JSON.stringify({ question: trimmed, collegeId: selectedCollegeId }),
      });
      const data = (await res.json()) as ChatResponsePayload & { error?: string };

      const botMsg: ChatMessage = {
        id: `bot-${Date.now()}`,
        role: 'bot',
        text: res.ok
          ? data.answer
          : data.error || 'Unable to process your question right now.',
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        meta: res.ok
          ? {
              collegeName: data.collegeName,
              category: data.category,
              matchedSource: data.matchedSource,
              similarity: data.similarity,
              isFallback: data.isFallback,
              lastUpdated: data.lastUpdated,
              suggestions: data.suggestions,
            }
          : undefined,
      };
      onMessagesChange((prev) => [...prev, botMsg]);
    } catch {
      onMessagesChange((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          role: 'bot',
          text: 'Network error communicating with the SQLite NLP backend.',
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        },
      ]);
    } finally {
      setSending(false);
    }
  };

  useEffect(() => {
    if (queuedQuestion) {
      void sendQuery(queuedQuestion);
      onConsumeQueuedQuestion();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [queuedQuestion]);

  const quickPrompts = selectedCollege
    ? [
        'What courses are available in my college?',
        'What are the departments available?',
        'What is the fee structure?',
        'What are the campus facilities?',
        'What is the minimum attendance requirement in VTU?',
        'How are SGPA and CGPA calculated in VTU?',
      ]
    : [
        'What is the minimum attendance requirement in VTU?',
        'What are CIE and SEE in VTU?',
        'How are SGPA and CGPA calculated in VTU?',
        'What is the passing criteria in VTU exams?',
        'How can I check VTU semester exam results?',
        'How do backlog or arrear examinations work in VTU?',
      ];

  return (
    <div className="space-y-5">
      {/* College Selection Context Bar */}
      <section className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1 flex-1 min-w-0">
          <label htmlFor="chat-college-select" className="block text-xs font-semibold uppercase tracking-wide text-blue-900">
            Active Institution Context (Strictly Scoped Chatbot Queries)
          </label>
          <select
            id="chat-college-select"
            value={selectedCollegeId ?? ''}
            onChange={(e) => onSelectCollegeId(e.target.value ? Number(e.target.value) : null)}
            className="w-full px-3.5 py-2.5 text-sm font-medium border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-900"
          >
            <option value="">General VTU Academic Regulations (No Specific College Selected)</option>
            {colleges.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name} ({c.district})
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onBrowseDirectory}
            className="px-3.5 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
          >
            Browse Directory ({colleges.length})
          </button>
          <button
            type="button"
            onClick={onOpenStudentPortal}
            className="px-3.5 py-2 text-xs font-semibold text-blue-900 bg-blue-50 hover:bg-blue-100 rounded-lg transition-colors"
          >
            {studentName ? `Student: ${studentName}` : 'Student Login'}
          </button>
        </div>
      </section>

      {/* Chat Workspace Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Main Chat Panel */}
        <section className="lg:col-span-8 bg-white border border-slate-200 rounded-2xl overflow-hidden flex flex-col h-[610px]">
          <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between gap-4 bg-white">
            <div className="flex items-center gap-3 min-w-0">
              <img
                src={chatbotAvatar}
                alt="VTU AI Chatbot Avatar"
                className="w-9 h-9 rounded-lg object-cover border border-slate-200 shrink-0"
              />
              <div className="min-w-0">
                <h1 className="font-display text-sm font-bold text-slate-900 truncate">
                  {selectedCollege ? selectedCollege.name : 'VTU Belagavi Academic Enquiry Assistant'}
                </h1>
                <p className="text-xs text-slate-500 truncate">
                  TF-IDF &amp; Cosine Similarity · {selectedCollege ? `${selectedCollege.district} District` : 'University-wide VTU Rules'}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onClearChat}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-600 hover:text-red-700 hover:bg-red-50 rounded-lg transition-colors shrink-0"
            >
              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Clear</span>
            </button>
          </div>

          <div ref={scrollRef} className="flex-1 overflow-y-auto p-5 space-y-4 bg-slate-50/50">
            {messages.map((m) => (
              <div
                key={m.id}
                className={`flex gap-3 ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                {m.role === 'bot' && (
                  <img
                    src={chatbotAvatar}
                    alt="Chatbot"
                    className="w-8 h-8 rounded-lg object-cover border border-slate-200 shrink-0 mt-0.5"
                  />
                )}

                <div
                  className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                    m.role === 'user'
                      ? 'bg-blue-900 text-white rounded-br-sm'
                      : 'bg-white border border-slate-200 text-slate-800 rounded-bl-sm'
                  }`}
                >
                  <p className="whitespace-pre-line">{m.text}</p>

                  <div
                    className={`mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] ${
                      m.role === 'user' ? 'text-blue-200' : 'text-slate-500'
                    }`}
                  >
                    <span>{m.timestamp}</span>
                    {m.meta?.collegeName && <span>Scope: {m.meta.collegeName}</span>}
                    {m.meta?.matchedSource && <span>Source: {m.meta.matchedSource}</span>}
                    {typeof m.meta?.similarity === 'number' && m.meta.similarity > 0 && (
                      <span className="font-mono tabular-nums">
                        Cosine: {m.meta.similarity.toFixed(4)}
                      </span>
                    )}
                    {m.meta?.lastUpdated && (
                      <span>Updated: {m.meta.lastUpdated.slice(0, 10)}</span>
                    )}
                  </div>

                  {m.meta?.suggestions && m.meta.suggestions.length > 0 && (
                    <div className="mt-3 pt-2.5 border-t border-slate-100 flex flex-wrap gap-1.5">
                      {m.meta.suggestions.map((sug) => (
                        <button
                          key={`${m.id}-${sug.id}-${sug.question}`}
                          type="button"
                          onClick={() => void sendQuery(sug.question)}
                          className="text-xs px-2.5 py-1 bg-slate-100 hover:bg-blue-50 text-slate-700 hover:text-blue-900 rounded-md transition-colors text-left"
                        >
                          {sug.question}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {m.role === 'user' && (
                  <div className="w-8 h-8 rounded-lg bg-slate-200 flex items-center justify-center shrink-0 mt-0.5">
                    <User className="w-4 h-4 text-slate-700" aria-hidden="true" />
                  </div>
                )}
              </div>
            ))}

            {sending && (
              <div className="flex items-center gap-2 text-xs text-slate-500 pl-11">
                Computing TF-IDF vectors &amp; cosine similarity...
              </div>
            )}
          </div>

          {/* Quick Prompts */}
          <div className="px-4 py-2.5 border-t border-slate-100 bg-white flex items-center gap-2 overflow-x-auto">
            <span className="text-xs font-medium text-slate-500 shrink-0">Try asking:</span>
            {quickPrompts.map((prompt) => (
              <button
                key={prompt}
                type="button"
                onClick={() => void sendQuery(prompt)}
                className="text-xs px-2.5 py-1 bg-slate-100 hover:bg-blue-50 text-slate-700 hover:text-blue-900 rounded-md whitespace-nowrap shrink-0 transition-colors"
              >
                {prompt}
              </button>
            ))}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              void sendQuery(input);
            }}
            className="p-3.5 border-t border-slate-200 bg-white flex items-center gap-2.5"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={
                selectedCollege
                  ? `Ask about ${selectedCollege.name} or VTU rules...`
                  : 'Ask about VTU attendance, CIE/SEE, SGPA/CGPA, or select a college...'
              }
              className="flex-1 px-4 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-900"
            />
            <button
              type="submit"
              disabled={sending || !input.trim()}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-blue-900 hover:bg-blue-800 disabled:opacity-50 rounded-lg transition-colors shrink-0"
            >
              <Send className="w-4 h-4" aria-hidden="true" />
              <span>Send</span>
            </button>
          </form>
        </section>

        {/* Right Context Panel: Verified Selected College Info + VTU Academic Rules */}
        <aside className="lg:col-span-4 space-y-5">
          {selectedCollege ? (
            <section className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-blue-900">
                <Building2 className="w-4 h-4" aria-hidden="true" />
                <span>Verified Institution Profile</span>
              </div>
              <h2 className="font-display text-base font-bold text-slate-900 leading-snug">
                {selectedCollege.name}
              </h2>
              <div className="space-y-2 text-xs text-slate-600">
                <p className="flex items-start gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>{selectedCollege.address}</span>
                </p>
                <p className="flex items-center gap-1.5">
                  <Phone className="w-3.5 h-3.5 text-slate-400 shrink-0" aria-hidden="true" />
                  <span>{selectedCollege.contactNumber}</span>
                </p>
                <p className="flex items-center gap-1.5 truncate">
                  <Globe className="w-3.5 h-3.5 text-slate-400 shrink-0" aria-hidden="true" />
                  <a
                    href={selectedCollege.website}
                    target="_blank"
                    rel="noreferrer"
                    className="text-blue-900 underline inline-flex items-center gap-1 truncate"
                  >
                    <span className="truncate">{selectedCollege.website}</span>
                    <ExternalLink className="w-3 h-3 shrink-0" aria-hidden="true" />
                  </a>
                </p>
              </div>

              {collegeProfile && (
                <div className="pt-3 border-t border-slate-100 grid grid-cols-2 gap-2 text-xs">
                  <div className="p-2 rounded bg-slate-50 border border-slate-100">
                    <div className="text-slate-500">Departments</div>
                    <div className="font-bold text-slate-900 tabular-nums">
                      {collegeProfile.departments.length}
                    </div>
                  </div>
                  <div className="p-2 rounded bg-slate-50 border border-slate-100">
                    <div className="text-slate-500">Courses</div>
                    <div className="font-bold text-slate-900 tabular-nums">
                      {collegeProfile.courses.length}
                    </div>
                  </div>
                  <div className="p-2 rounded bg-slate-50 border border-slate-100">
                    <div className="text-slate-500">Fee Records</div>
                    <div className="font-bold text-slate-900 tabular-nums">
                      {collegeProfile.fees.length}
                    </div>
                  </div>
                  <div className="p-2 rounded bg-slate-50 border border-slate-100">
                    <div className="text-slate-500">Faculty</div>
                    <div className="font-bold text-slate-900 tabular-nums">
                      {collegeProfile.faculty.length}
                    </div>
                  </div>
                </div>
              )}
              <p className="text-[11px] text-slate-500">
                Record updated: {selectedCollege.updatedAt.slice(0, 10)} · Strictly isolated from other colleges.
              </p>
            </section>
          ) : (
            <section className="bg-white border border-slate-200 rounded-xl p-5 space-y-2">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-blue-900">
                <Building2 className="w-4 h-4" aria-hidden="true" />
                <span>Multi-College Isolation Active</span>
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">
                Select any of the {colleges.length} VTU Belagavi regional colleges above to scope chatbot responses specifically to that institution’s verified profile, courses, departments, fees, and facilities.
              </p>
            </section>
          )}

          <section className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-blue-900">
              <BookOpen className="w-4 h-4" aria-hidden="true" />
              <span>VTU Belagavi Academic Rules</span>
            </div>
            <div className="space-y-2.5 max-h-[260px] overflow-y-auto pr-1">
              {vtuInfo.slice(0, 5).map((item) => (
                <div key={item.id} className="pb-2.5 border-b border-slate-100 last:border-b-0 last:pb-0">
                  <div className="text-xs font-semibold text-slate-900">{item.topic}</div>
                  <p className="text-xs text-slate-600 mt-0.5 line-clamp-2">{item.details}</p>
                </div>
              ))}
            </div>
          </section>
        </aside>
      </div>
    </div>
  );
};
