import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowUpRight,
  Building2,
  Send,
  Trash2,
  User,
} from 'lucide-react';
import type { ChatResponsePayload, CollegeConfig, FaqCategory, FaqItem } from '../types.ts';

export interface ChatMessage {
  id: string;
  role: 'user' | 'bot';
  text: string;
  matchedQuestion?: string | null;
  category?: FaqCategory | null;
  similarity?: number;
  isFallback?: boolean;
  preprocessedTokens?: string[];
  suggestions?: Array<{ id: number; question: string; category: FaqCategory }>;
  timestamp: string;
}

interface ChatViewProps {
  config: CollegeConfig;
  faqs: FaqItem[];
  categories: FaqCategory[];
  messages: ChatMessage[];
  onMessagesChange: React.Dispatch<React.SetStateAction<ChatMessage[]>>;
  onClearChat: () => void;
  queuedQuestion: string | null;
  onConsumeQueuedQuestion: () => void;
}

export const ChatView: React.FC<ChatViewProps> = ({
  config,
  faqs,
  categories,
  messages,
  onMessagesChange,
  onClearChat,
  queuedQuestion,
  onConsumeQueuedQuestion,
}) => {
  const [input, setInput] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<'All' | FaqCategory>('All');
  const [bannerImgError, setBannerImgError] = useState(false);
  const [avatarImgError, setAvatarImgError] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isSending]);

  const sendQuestion = async (rawText: string) => {
    const trimmed = rawText.trim();
    if (!trimmed || isSending) return;

    const userMsg: ChatMessage = {
      id: `user-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      role: 'user',
      text: trimmed,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    onMessagesChange((prev) => [...prev, userMsg]);
    setInput('');
    setIsSending(true);

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question: trimmed }),
      });
      const data = (await res.json()) as ChatResponsePayload & { error?: string };

      if (!res.ok) {
        onMessagesChange((prev) => [
          ...prev,
          {
            id: `bot-err-${Date.now()}`,
            role: 'bot',
            text: data.error || 'Unable to process your question right now.',
            isFallback: true,
            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          },
        ]);
        return;
      }

      const botMsg: ChatMessage = {
        id: `bot-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        role: 'bot',
        text: data.answer,
        matchedQuestion: data.matchedQuestion,
        category: data.category,
        similarity: data.similarity,
        isFallback: data.isFallback,
        preprocessedTokens: data.preprocessedTokens,
        suggestions: data.suggestions,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };
      onMessagesChange((prev) => [...prev, botMsg]);
    } catch {
      onMessagesChange((prev) => [
        ...prev,
        {
          id: `bot-net-${Date.now()}`,
          role: 'bot',
          text: 'Network error while connecting to the chatbot engine. Please try again.',
          isFallback: true,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        },
      ]);
    } finally {
      setIsSending(false);
    }
  };

  useEffect(() => {
    if (queuedQuestion) {
      const q = queuedQuestion;
      onConsumeQueuedQuestion();
      void sendQuestion(q);
    }
  }, [queuedQuestion]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void sendQuestion(input);
  };

  const suggestedFaqs = (
    selectedCategory === 'All'
      ? [
          faqs.find((f) => f.category === 'College Information'),
          faqs.find((f) => f.category === 'Admissions'),
          faqs.find((f) => f.category === 'Courses & Departments'),
          faqs.find((f) => f.category === 'VTU Academics'),
          faqs.find((f) => f.question.toLowerCase().includes('cie')),
          faqs.find((f) => f.question.toLowerCase().includes('sgpa')),
          faqs.find((f) => f.category === 'Examinations & Results'),
          faqs.find((f) => f.category === 'Facilities & Campus'),
        ].filter((item): item is FaqItem => Boolean(item))
      : faqs.filter((f) => f.category === selectedCategory).slice(0, 8)
  ).slice(0, 8);

  return (
    <div className="space-y-6">
      {/* Institution Overview Banner */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch">
        <div className="lg:col-span-8 p-6 sm:p-8 flex flex-col justify-between gap-5">
          <div className="space-y-2.5">
            <p className="text-xs font-medium text-blue-900">
              {config.location} · {config.vtuAffiliation}
            </p>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight text-balance">
              {config.collegeName} — AI College Enquiry Desk
            </h1>
            <p className="text-sm sm:text-base text-slate-600 max-w-2xl leading-relaxed">
              Instant answers for students, parents, and applicants powered by TF-IDF vectorization and Cosine Similarity matching. Verify scheme-specific VTU rules against official Belagavi circulars.
            </p>
          </div>

          <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-slate-600">
            <span>
              <strong className="font-semibold text-slate-900 tabular-nums">{faqs.length}</strong> Indexed FAQs
            </span>
            <span aria-hidden="true">·</span>
            <span>
              <strong className="font-semibold text-slate-900 tabular-nums">{categories.length}</strong> Academic Categories
            </span>
            <span aria-hidden="true">·</span>
            <span>
              Scheme: <strong className="font-semibold text-slate-900">{config.shortName} / {config.vtuScheme.split('(')[0].trim()}</strong>
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">
              Threshold ≥ {config.similarityThreshold.toFixed(2)}
            </span>
          </div>
        </div>

        <div className="lg:col-span-4 relative min-h-[190px] lg:min-h-full bg-slate-100 border-t lg:border-t-0 lg:border-l border-slate-200">
          {!bannerImgError ? (
            <img
              src="/src/assets/images/college_campus_banner_1796274103367.jpg"
              alt={`${config.collegeName} engineering campus building`}
              referrerPolicy="no-referrer"
              onError={() => setBannerImgError(true)}
              className="w-full h-full object-cover lg:absolute lg:inset-0"
            />
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center p-6 text-slate-500 bg-slate-100">
              <Building2 className="w-10 h-10 mb-2 text-blue-900" aria-hidden="true" />
              <span className="text-sm font-medium text-slate-700 text-center">{config.collegeName}</span>
            </div>
          )}
        </div>
      </section>

      {/* Main Two-Column Chatbot Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Sidebar: Suggested Questions & Configurable Notice */}
        <aside className="lg:col-span-4 bg-white border border-slate-200 rounded-xl p-5 space-y-5">
          <div>
            <h2 className="font-display text-base font-semibold text-slate-900">
              Suggested Questions
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              Filter by topic or click a prompt to run live NLP matching.
            </p>
          </div>

          <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Filter suggested questions">
            <button
              type="button"
              onClick={() => setSelectedCategory('All')}
              className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                selectedCategory === 'All'
                  ? 'bg-blue-900 text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              All Topics
            </button>
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  selectedCategory === cat
                    ? 'bg-blue-900 text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {cat.split(' ')[0]}
              </button>
            ))}
          </div>

          <div className="space-y-2">
            {suggestedFaqs.map((faq) => (
              <button
                key={faq.id}
                type="button"
                onClick={() => void sendQuestion(faq.question)}
                disabled={isSending}
                className="w-full text-left p-3 rounded-lg border border-slate-200 bg-slate-50 hover:bg-white hover:border-blue-800 transition-colors group"
              >
                <div className="flex items-start justify-between gap-2">
                  <span className="text-xs font-medium text-blue-900">{faq.category}</span>
                  <ArrowUpRight
                    className="w-3.5 h-3.5 text-slate-400 group-hover:text-blue-900 shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                </div>
                <p className="text-sm text-slate-800 mt-1 leading-snug">{faq.question}</p>
              </button>
            ))}
          </div>

          <div className="pt-4 border-t border-slate-200 space-y-2">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-amber-800">
              <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>VTU Circular Verification Notice</span>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">{config.vtuCircularNote}</p>
            <p className="text-xs text-slate-500 pt-1">
              Helpdesk: {config.contactPhone} · {config.contactEmail}
            </p>
          </div>
        </aside>

        {/* Right Main Chat Stage */}
        <section
          aria-label="College enquiry chatbot conversation"
          className="lg:col-span-8 bg-white border border-slate-200 rounded-xl flex flex-col h-[660px] overflow-hidden"
        >
          {/* Chat Window Header */}
          <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between gap-4 bg-white">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-9 h-9 rounded-lg border border-slate-200 overflow-hidden bg-slate-50 shrink-0 flex items-center justify-center">
                {!avatarImgError ? (
                  <img
                    src="/src/assets/images/chatbot_emblem_avatar_1796274104909.jpg"
                    alt="VTU CampusAssist emblem"
                    referrerPolicy="no-referrer"
                    onError={() => setAvatarImgError(true)}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <span className="text-xs font-bold text-blue-900">AI</span>
                )}
              </div>
              <div className="min-w-0">
                <h2 className="font-display text-sm sm:text-base font-semibold text-slate-900 truncate">
                  {config.shortName} Enquiry Assistant
                </h2>
                <p className="text-xs text-slate-500 truncate">
                  TF-IDF Vectorizer · Cosine Similarity NLP
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onClearChat}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-700"
            >
              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Clear Chat</span>
            </button>
          </div>

          {/* Scrollable Message Thread */}
          <div className="flex-1 overflow-y-auto p-5 space-y-5 bg-slate-50/60">
            {messages.map((msg) => {
              const isUser = msg.role === 'user';
              return (
                <div
                  key={msg.id}
                  className={`flex gap-3 items-start ${isUser ? 'flex-row-reverse' : 'flex-row'}`}
                >
                  <div
                    className={`w-8 h-8 rounded-lg shrink-0 flex items-center justify-center border ${
                      isUser
                        ? 'bg-blue-900 border-blue-900 text-white'
                        : 'bg-white border-slate-200 text-blue-900 overflow-hidden'
                    }`}
                  >
                    {isUser ? (
                      <User className="w-4 h-4" aria-hidden="true" />
                    ) : !avatarImgError ? (
                      <img
                        src="/src/assets/images/chatbot_emblem_avatar_1796274104909.jpg"
                        alt="Assistant"
                        referrerPolicy="no-referrer"
                        onError={() => setAvatarImgError(true)}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <span className="text-xs font-bold">AI</span>
                    )}
                  </div>

                  <div className={`max-w-[85%] sm:max-w-[78%] space-y-2 ${isUser ? 'items-end flex flex-col' : ''}`}>
                    <div
                      className={`px-4 py-3 rounded-xl text-sm leading-relaxed ${
                        isUser
                          ? 'bg-blue-900 text-white'
                          : 'bg-white border border-slate-200 text-slate-800'
                      }`}
                    >
                      <p className="whitespace-pre-line">{msg.text}</p>
                    </div>

                    {/* Unboxed Metadata & NLP Telemetry Line */}
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500 px-1">
                      <span className="tabular-nums">{msg.timestamp}</span>
                      {!isUser && typeof msg.similarity === 'number' && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>
                            {msg.isFallback
                              ? 'Fallback response'
                              : msg.category || 'Matched FAQ'}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono tabular-nums">
                            Cosine Score: {msg.similarity.toFixed(4)}
                          </span>
                        </>
                      )}
                      {!isUser && msg.preprocessedTokens && msg.preprocessedTokens.length > 0 && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono">
                            Tokens: {msg.preprocessedTokens.slice(0, 5).join(', ')}
                          </span>
                        </>
                      )}
                    </div>

                    {/* Related Follow-Up Questions */}
                    {!isUser && msg.suggestions && msg.suggestions.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {msg.suggestions.map((sug) => (
                          <button
                            key={sug.id}
                            type="button"
                            onClick={() => void sendQuestion(sug.question)}
                            disabled={isSending}
                            className="text-left text-xs px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-slate-700 hover:border-blue-800 hover:text-blue-900 transition-colors"
                          >
                            {sug.question}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}

            {isSending && (
              <div className="flex gap-3 items-start">
                <div className="w-8 h-8 rounded-lg bg-white border border-slate-200 flex items-center justify-center text-xs font-bold text-blue-900 shrink-0">
                  AI
                </div>
                <div className="px-4 py-3 rounded-xl bg-white border border-slate-200 text-sm text-slate-500">
                  Preprocessing query and computing TF-IDF cosine similarity...
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* Chat Input Form */}
          <form
            onSubmit={handleSubmit}
            className="p-4 border-t border-slate-200 bg-white flex items-center gap-3"
          >
            <label htmlFor="chatbot-question-input" className="sr-only">
              Ask a college or VTU academic question
            </label>
            <input
              id="chatbot-question-input"
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about admissions, fees, VTU attendance, CIE/SEE, SGPA, revaluation..."
              maxLength={500}
              disabled={isSending}
              className="flex-1 min-h-[44px] px-4 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:bg-white focus:border-blue-800 focus:ring-2 focus:ring-blue-800/15"
            />
            <button
              type="submit"
              disabled={isSending || !input.trim()}
              className="min-h-[44px] inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-blue-900 hover:bg-blue-800 disabled:opacity-50 disabled:cursor-not-allowed rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-blue-900"
            >
              <span>Send</span>
              <Send className="w-4 h-4" aria-hidden="true" />
            </button>
          </form>
        </section>
      </div>
    </div>
  );
};
