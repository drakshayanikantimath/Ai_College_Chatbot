import { useCallback, useEffect, useState } from 'react';
import { AdminView } from './components/AdminView.tsx';
import { ChatView, type ChatMessage } from './components/ChatView.tsx';
import { FaqDirectoryView } from './components/FaqDirectoryView.tsx';
import { Header, type ActiveTab } from './components/Header.tsx';
import { SourceExplorerView } from './components/SourceExplorerView.tsx';
import type { CollegeConfig, FaqCategory, FaqItem } from './types.ts';

function buildWelcomeMessage(config: CollegeConfig): ChatMessage {
  return {
    id: 'welcome-msg',
    role: 'bot',
    text: `Welcome to the ${config.collegeName} (${config.shortName}) Enquiry Desk. Ask me anything about admissions, courses, departments, campus facilities, or VTU academics (attendance, CIE/SEE, passing criteria, SGPA/CGPA, revaluation, and results).`,
    timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
  };
}

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('chat');
  const [config, setConfig] = useState<CollegeConfig | null>(null);
  const [categories, setCategories] = useState<FaqCategory[]>([]);
  const [faqs, setFaqs] = useState<FaqItem[]>([]);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [queuedQuestion, setQueuedQuestion] = useState<string | null>(null);

  // Admin Bearer token kept strictly in React state memory
  const [adminToken, setAdminToken] = useState<string | null>(null);

  const fetchBootstrap = useCallback(async () => {
    try {
      const res = await fetch('/api/public/bootstrap');
      if (!res.ok) {
        throw new Error('Failed to load college enquiry knowledge base.');
      }
      const data = (await res.json()) as {
        config: CollegeConfig;
        categories: FaqCategory[];
        faqs: FaqItem[];
      };
      setConfig(data.config);
      setCategories(data.categories);
      setFaqs(data.faqs);
      setMessages((prev) => (prev.length === 0 ? [buildWelcomeMessage(data.config)] : prev));
      setLoadError(null);
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'Unable to connect to server.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchBootstrap();
  }, [fetchBootstrap]);

  const handleClearChat = () => {
    if (!config) return;
    setMessages([buildWelcomeMessage(config)]);
  };

  const handleNewChat = () => {
    handleClearChat();
    setActiveTab('chat');
  };

  const handleAskInChat = (question: string) => {
    setActiveTab('chat');
    setQueuedQuestion(question);
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <Header activeTab={activeTab} onNavigate={setActiveTab} onNewChat={handleNewChat} />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
        {loading ? (
          <div className="bg-white border border-slate-200 rounded-xl p-10 text-center text-sm text-slate-500">
            Loading college enquiry knowledge base...
          </div>
        ) : loadError || !config ? (
          <div className="bg-white border border-red-200 rounded-xl p-8 text-center space-y-3">
            <p className="text-base font-semibold text-red-700">
              {loadError ?? 'Unable to initialize chatbot.'}
            </p>
            <button
              type="button"
              onClick={() => void fetchBootstrap()}
              className="px-4 py-2 text-sm font-semibold text-white bg-blue-900 rounded-lg"
            >
              Retry Connection
            </button>
          </div>
        ) : (
          <>
            {activeTab === 'chat' && (
              <ChatView
                config={config}
                faqs={faqs}
                categories={categories}
                messages={messages}
                onMessagesChange={setMessages}
                onClearChat={handleClearChat}
                queuedQuestion={queuedQuestion}
                onConsumeQueuedQuestion={() => setQueuedQuestion(null)}
              />
            )}

            {activeTab === 'directory' && (
              <FaqDirectoryView
                config={config}
                faqs={faqs}
                categories={categories}
                onAskInChat={handleAskInChat}
              />
            )}

            {activeTab === 'admin' && (
              <AdminView
                adminToken={adminToken}
                onSetToken={setAdminToken}
                categories={categories}
                onDataUpdated={fetchBootstrap}
              />
            )}

            {activeTab === 'source' && <SourceExplorerView />}
          </>
        )}
      </main>

      <footer className="bg-white border-t border-slate-200 mt-auto">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500">
          <span>
            {config ? `${config.collegeName} · ${config.location}` : 'VTU CampusAssist'}
          </span>
          <span>
            AI-Based College Enquiry Chatbot · TF-IDF &amp; Cosine Similarity · Verify VTU rules at vtu.ac.in
          </span>
        </div>
      </footer>
    </div>
  );
}
