import { useCallback, useEffect, useState } from 'react';
import { AdminView } from './components/AdminView.tsx';
import { ChatView, type ChatMessage } from './components/ChatView.tsx';
import { CollegeDirectoryView } from './components/CollegeDirectoryView.tsx';
import { Header, type ActiveTab } from './components/Header.tsx';
import { SourceExplorerView } from './components/SourceExplorerView.tsx';
import { StudentPortalView } from './components/StudentPortalView.tsx';
import type {
  CollegeAdminAccount,
  CollegeRecord,
  FaqCategory,
  StudentProfile,
  VtuAcademicRecord,
} from './types.ts';

function buildWelcomeMessage(collegeName?: string | null): ChatMessage {
  return {
    id: `welcome-${Date.now()}`,
    role: 'bot',
    text: collegeName
      ? `Active institution set to ${collegeName}. Ask me about courses, departments, admissions, fees, facilities, faculty, placements, or VTU Belagavi academic rules.`
      : 'Welcome to VTU CampusAssist (Belagavi Regional Multi-College Portal). Select a college above or from the College Directory to get strictly college-specific answers, or ask general VTU academic questions.',
    timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
  };
}

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('directory');
  const [categories, setCategories] = useState<FaqCategory[]>([]);
  const [districts, setDistricts] = useState<string[]>([]);
  const [institutionCategories, setInstitutionCategories] = useState<string[]>([]);
  const [colleges, setColleges] = useState<CollegeRecord[]>([]);
  const [vtuInfo, setVtuInfo] = useState<VtuAcademicRecord[]>([]);

  const [selectedCollegeId, setSelectedCollegeId] = useState<number | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([buildWelcomeMessage()]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [queuedQuestion, setQueuedQuestion] = useState<string | null>(null);

  // Role tokens & profiles kept strictly in React state memory
  const [adminToken, setAdminToken] = useState<string | null>(null);
  const [adminAccount, setAdminAccount] = useState<CollegeAdminAccount | null>(null);
  const [studentToken, setStudentToken] = useState<string | null>(null);
  const [studentProfile, setStudentProfile] = useState<StudentProfile | null>(null);

  const fetchBootstrap = useCallback(async () => {
    try {
      const res = await fetch('/api/public/bootstrap');
      if (!res.ok) throw new Error('Failed to load VTU multi-college SQLite database.');
      const data = (await res.json()) as {
        categories: FaqCategory[];
        districts: string[];
        institutionCategories: string[];
        colleges: CollegeRecord[];
        vtuInfo: VtuAcademicRecord[];
      };
      setCategories(data.categories);
      setDistricts(data.districts);
      setInstitutionCategories(data.institutionCategories);
      setColleges(data.colleges);
      setVtuInfo(data.vtuInfo);
      setLoadError(null);
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'Unable to connect to SQLite server.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchBootstrap();
  }, [fetchBootstrap]);

  const handleSelectCollegeForChat = (college: CollegeRecord) => {
    setSelectedCollegeId(college.id);
    setMessages([buildWelcomeMessage(college.name)]);
    setActiveTab('chat');
  };

  const handleCollegeDropdownChange = (id: number | null) => {
    setSelectedCollegeId(id);
    const col = colleges.find((c) => c.id === id) ?? null;
    setMessages([buildWelcomeMessage(col?.name ?? null)]);
  };

  const handleClearChat = () => {
    const col = colleges.find((c) => c.id === selectedCollegeId) ?? null;
    setMessages([buildWelcomeMessage(col?.name ?? null)]);
  };

  const handleNewChat = () => {
    handleClearChat();
    setActiveTab('chat');
  };

  const handleStudentAskInChat = (collegeId: number | null, question?: string) => {
    setSelectedCollegeId(collegeId);
    const col = colleges.find((c) => c.id === collegeId) ?? null;
    setMessages([buildWelcomeMessage(col?.name ?? null)]);
    setActiveTab('chat');
    if (question) setQueuedQuestion(question);
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <Header activeTab={activeTab} onNavigate={setActiveTab} onNewChat={handleNewChat} />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
        {loading ? (
          <div className="bg-white border border-slate-200 rounded-xl p-10 text-center text-sm text-slate-500">
            Loading VTU Belagavi 14-table SQLite directory...
          </div>
        ) : loadError ? (
          <div className="bg-white border border-red-200 rounded-xl p-8 text-center space-y-3">
            <p className="text-base font-semibold text-red-700">{loadError}</p>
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
            {activeTab === 'directory' && (
              <CollegeDirectoryView
                colleges={colleges}
                districts={districts}
                institutionCategories={institutionCategories}
                selectedCollegeId={selectedCollegeId}
                onSelectCollegeForChat={handleSelectCollegeForChat}
              />
            )}

            {activeTab === 'chat' && (
              <ChatView
                colleges={colleges}
                selectedCollegeId={selectedCollegeId}
                onSelectCollegeId={handleCollegeDropdownChange}
                vtuInfo={vtuInfo}
                messages={messages}
                onMessagesChange={setMessages}
                onClearChat={handleClearChat}
                studentToken={studentToken}
                studentName={studentProfile?.name ?? null}
                queuedQuestion={queuedQuestion}
                onConsumeQueuedQuestion={() => setQueuedQuestion(null)}
                onBrowseDirectory={() => setActiveTab('directory')}
                onOpenStudentPortal={() => setActiveTab('student')}
              />
            )}

            {activeTab === 'student' && (
              <StudentPortalView
                studentToken={studentToken}
                studentProfile={studentProfile}
                onAuthSuccess={(token, profile) => {
                  setStudentToken(token);
                  setStudentProfile(profile);
                  if (profile.selectedCollegeId && selectedCollegeId === null) {
                    setSelectedCollegeId(profile.selectedCollegeId);
                  }
                }}
                onLogout={() => {
                  setStudentToken(null);
                  setStudentProfile(null);
                }}
                colleges={colleges}
                vtuInfo={vtuInfo}
                onAskInChat={handleStudentAskInChat}
              />
            )}

            {activeTab === 'admin' && (
              <AdminView
                adminToken={adminToken}
                adminAccount={adminAccount}
                onAuthSuccess={(token, account) => {
                  setAdminToken(token);
                  setAdminAccount(account);
                }}
                onLogout={() => {
                  setAdminToken(null);
                  setAdminAccount(null);
                }}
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
          <span>VTU CampusAssist · Belagavi Regional Multi-College System ({colleges.length} Institutions)</span>
          <span>
            14-Table SQLite Database · TF-IDF &amp; Cosine Similarity · Verify official circulars at vtu.ac.in
          </span>
        </div>
      </footer>
    </div>
  );
}
