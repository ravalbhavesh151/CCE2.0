import { onAuthStateChanged } from 'firebase/auth';
import { useEffect, useState } from 'react';
import { CurrentAffairsView } from './components/CurrentAffairsView.tsx';
import { DashboardView } from './components/DashboardView.tsx';
import { ErrorBoundary } from './components/ErrorBoundary.tsx';
import { Header } from './components/Header.tsx';
import { KnowledgeBaseView } from './components/KnowledgeBaseView.tsx';
import { MockExamView } from './components/MockExamView.tsx';
import { PlannerView } from './components/PlannerView.tsx';
import { SyllabusView } from './components/SyllabusView.tsx';
import { TopicLabView } from './components/TopicLabView.tsx';
import { findTopicById } from './data/syllabus.ts';
import {
  auth,
  signInWithGoogle,
  signOutUser,
  testFirestoreConnection,
} from './lib/firebase.ts';
import {
  deleteStudyTask,
  fetchAllUserData,
  loadOrCreateUserProfile,
  removeBookmark,
  saveBookmark,
  saveMcqAttempt,
  saveMockExamRecord,
  saveStudyNote,
  saveStudyTask,
  updateUserProfileConfig,
  upsertTopicProgress,
} from './services/storage.ts';
import type {
  BookmarkRecord,
  MockExamResult,
  NavView,
  NoteRecord,
  StudyTask,
  TopicProgressRecord,
  UserProfile,
} from './types.ts';

const LOCAL_KEY = 'lakshyagyan_cce2_local_v1';

const DEFAULT_PROFILE: UserProfile = {
  uid: 'local-guest',
  displayName: 'વિદ્યાર્થી',
  email: '',
  prepDays: 90,
  dailyHours: 4,
  targetExam: 'BOTH',
};

function readLocalState() {
  try {
    const raw = localStorage.getItem(LOCAL_KEY);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export function App() {
  const [activeView, setActiveView] = useState<NavView>('dashboard');
  const [syllabusSectionId, setSyllabusSectionId] = useState<string | null>(null);
  const [activeTopicId, setActiveTopicId] = useState<string>('gs-his-1');

  const [authUser, setAuthUser] = useState<{ uid: string; email: string | null; displayName: string | null } | null>(null);
  const [authNotice, setAuthNotice] = useState<string | null>(null);

  const localSeed = readLocalState();
  const [profile, setProfile] = useState<UserProfile>(localSeed?.profile || DEFAULT_PROFILE);
  const [bookmarks, setBookmarks] = useState<BookmarkRecord[]>(localSeed?.bookmarks || []);
  const [notes, setNotes] = useState<NoteRecord[]>(localSeed?.notes || []);
  const [progressMap, setProgressMap] = useState<Record<string, TopicProgressRecord>>(localSeed?.progressMap || {});
  const [mockExams, setMockExams] = useState<MockExamResult[]>(localSeed?.mockExams || []);
  const [studyTasks, setStudyTasks] = useState<StudyTask[]>(localSeed?.studyTasks || []);

  // Persist local cache
  useEffect(() => {
    try {
      localStorage.setItem(
        LOCAL_KEY,
        JSON.stringify({ profile, bookmarks, notes, progressMap, mockExams, studyTasks })
      );
    } catch {
      // Ignore storage quota issues
    }
  }, [profile, bookmarks, notes, progressMap, mockExams, studyTasks]);

  // Firestore connection check + Auth listener
  useEffect(() => {
    void testFirestoreConnection();

    const unsub = onAuthStateChanged(auth, async (user) => {
      if (!user) {
        setAuthUser(null);
        return;
      }
      setAuthUser({
        uid: user.uid,
        email: user.email,
        displayName: user.displayName,
      });
      try {
        const loadedProfile = await loadOrCreateUserProfile(
          user.uid,
          user.displayName || 'વિદ્યાર્થી',
          user.email || 'user@example.com'
        );
        setProfile(loadedProfile);
        const data = await fetchAllUserData(user.uid);
        setBookmarks(data.bookmarks);
        setNotes(data.notes);
        setProgressMap(data.progressMap);
        setMockExams(data.mockExams);
        setStudyTasks(data.studyTasks);
      } catch (err) {
        console.error('Failed to sync Firestore data:', err);
        setAuthNotice('ક્લાઉડ ડેટા સિંક કરવામાં ખામી આવી. હાલમાં સ્થાનિક મોડ ચાલુ છે.');
      }
    });

    return () => unsub();
  }, []);

  const handleSignIn = async () => {
    setAuthNotice(null);
    try {
      await signInWithGoogle();
    } catch (err) {
      console.error('Google Sign-in failed:', err);
      setAuthNotice('Google લોગિન પૂર્ણ થઈ શક્યું નથી. કૃપા કરીને ફરી પ્રયાસ કરો.');
    }
  };

  const handleSignOut = async () => {
    await signOutUser();
    setAuthUser(null);
  };

  const handleNavigate = (view: NavView, sectionId?: string) => {
    if (view === 'syllabus') {
      setSyllabusSectionId(sectionId || null);
    }
    setActiveView(view);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenTopic = (topicId: string) => {
    setActiveTopicId(topicId);
    setActiveView('topic');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleToggleBookmark = (topicId: string, title: string, sectionTitle: string) => {
    const exists = bookmarks.some((b) => b.topicId === topicId);
    if (exists) {
      setBookmarks((prev) => prev.filter((b) => b.topicId !== topicId));
      if (authUser) void removeBookmark(authUser.uid, topicId);
    } else {
      const bm: BookmarkRecord = { id: topicId, topicId, title, sectionTitle };
      setBookmarks((prev) => [bm, ...prev]);
      if (authUser) void saveBookmark(authUser.uid, topicId, title, sectionTitle);
    }
  };

  const updateProgress = (topicId: string, sectionId: string, updater: (prev: TopicProgressRecord) => TopicProgressRecord) => {
    setProgressMap((prev) => {
      const base: TopicProgressRecord = prev[topicId] || {
        topicId,
        sectionId,
        lessonsRead: 0,
        mcqsAttempted: 0,
        mcqsCorrect: 0,
        accuracyPercent: 0,
        comprehensionScore: 0,
        revisionCount: 0,
        studyMinutes: 0,
      };
      const next = updater(base);
      if (authUser) void upsertTopicProgress(authUser.uid, next);
      return { ...prev, [topicId]: next };
    });
  };

  const handleSaveNote = (
    topicId: string,
    title: string,
    content: string,
    sourceType: NoteRecord['sourceType']
  ) => {
    const noteId = `note-${topicId}-${Date.now()}`;
    const record: NoteRecord = { id: noteId, topicId, title, content, sourceType };
    setNotes((prev) => [record, ...prev]);
    if (authUser) void saveStudyNote(authUser.uid, noteId, topicId, title, content, sourceType);
  };

  const handleRecordMcqScore = (topicId: string, sectionId: string, total: number, correct: number) => {
    updateProgress(topicId, sectionId, (prev) => {
      const mcqsAttempted = prev.mcqsAttempted + total;
      const mcqsCorrect = prev.mcqsCorrect + correct;
      const accuracyPercent = mcqsAttempted > 0 ? Math.round((mcqsCorrect / mcqsAttempted) * 100) : 0;
      return {
        ...prev,
        mcqsAttempted,
        mcqsCorrect,
        accuracyPercent,
        revisionCount: prev.revisionCount + 1,
        studyMinutes: prev.studyMinutes + 15,
      };
    });
    if (authUser) void saveMcqAttempt(authUser.uid, topicId, sectionId, total, correct);
  };

  const handleSaveMockResult = (result: Omit<MockExamResult, 'createdAtIso'>) => {
    const full: MockExamResult = { ...result, createdAtIso: new Date().toISOString() };
    setMockExams((prev) => [full, ...prev]);
    if (authUser) void saveMockExamRecord(authUser.uid, result);
  };

  const handleUpdateProfile = (updates: Pick<UserProfile, 'prepDays' | 'dailyHours' | 'targetExam' | 'displayName'>) => {
    setProfile((prev) => ({ ...prev, ...updates }));
    if (authUser) void updateUserProfileConfig(authUser.uid, updates);
  };

  const handleAddOrUpdateTask = (task: StudyTask) => {
    setStudyTasks((prev) => {
      const idx = prev.findIndex((t) => t.id === task.id);
      if (idx >= 0) {
        const copy = [...prev];
        copy[idx] = task;
        return copy;
      }
      return [...prev, task];
    });
    if (authUser) void saveStudyTask(authUser.uid, task);
  };

  const handleDeleteTask = (taskId: string) => {
    setStudyTasks((prev) => prev.filter((t) => t.id !== taskId));
    if (authUser) void deleteStudyTask(authUser.uid, taskId);
  };

  const activeTopic = findTopicById(activeTopicId);

  return (
    <ErrorBoundary>
      <div className="min-h-screen flex flex-col bg-[#F6F7F9] text-slate-900">
        <Header
          activeView={activeView}
          onNavigate={(view) => handleNavigate(view)}
          userEmail={authUser?.email || null}
          userName={authUser?.displayName || null}
          onSignIn={handleSignIn}
          onSignOut={handleSignOut}
        />

        <main className="flex-1 w-full max-w-[1360px] mx-auto px-4 sm:px-6 py-8">
          {authNotice && (
            <div className="mb-6 bg-amber-50 border border-amber-200 text-amber-900 text-sm rounded-xl px-4 py-3">
              {authNotice}
            </div>
          )}

          {activeView === 'dashboard' && (
            <DashboardView
              profile={profile}
              progressMap={progressMap}
              bookmarks={bookmarks}
              mockExams={mockExams}
              onNavigate={handleNavigate}
              onOpenTopic={handleOpenTopic}
              isSignedIn={!!authUser}
            />
          )}

          {activeView === 'syllabus' && (
            <SyllabusView
              initialSectionId={syllabusSectionId}
              progressMap={progressMap}
              bookmarks={bookmarks}
              onToggleBookmark={handleToggleBookmark}
              onOpenTopic={handleOpenTopic}
            />
          )}

          {activeView === 'topic' && activeTopic && (
            <TopicLabView
              topic={activeTopic}
              progress={progressMap[activeTopic.id]}
              isBookmarked={bookmarks.some((b) => b.topicId === activeTopic.id)}
              onBack={() => setActiveView('syllabus')}
              onToggleBookmark={() =>
                handleToggleBookmark(activeTopic.id, activeTopic.title, activeTopic.sectionTitle)
              }
              onRecordLessonRead={() =>
                updateProgress(activeTopic.id, activeTopic.sectionId, (prev) => ({
                  ...prev,
                  lessonsRead: prev.lessonsRead + 1,
                  studyMinutes: prev.studyMinutes + 20,
                }))
              }
              onRecordMcqScore={(total, correct) =>
                handleRecordMcqScore(activeTopic.id, activeTopic.sectionId, total, correct)
              }
              onRecordComprehension={(avgScorePct) =>
                updateProgress(activeTopic.id, activeTopic.sectionId, (prev) => ({
                  ...prev,
                  comprehensionScore: avgScorePct,
                  studyMinutes: prev.studyMinutes + 10,
                }))
              }
              onSaveNote={(title, content, sourceType) =>
                handleSaveNote(activeTopic.id, title, content, sourceType)
              }
            />
          )}

          {activeView === 'mocks' && (
            <MockExamView history={mockExams} onSaveResult={handleSaveMockResult} />
          )}

          {activeView === 'current-affairs' && <CurrentAffairsView />}

          {activeView === 'planner' && (
            <PlannerView
              profile={profile}
              tasks={studyTasks}
              onUpdateProfile={handleUpdateProfile}
              onAddOrUpdateTask={handleAddOrUpdateTask}
              onDeleteTask={handleDeleteTask}
              onOpenTopic={handleOpenTopic}
            />
          )}

          {activeView === 'knowledge-base' && <KnowledgeBaseView onOpenTopic={handleOpenTopic} />}
        </main>

        <footer className="border-t border-slate-200 bg-white mt-12">
          <div className="max-w-[1360px] mx-auto px-4 sm:px-6 py-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
            <div>© 2026 C.C.E.2.0 AI · ગુજરાતી અભ્યાસ પ્લેટફોર્મ</div>
            <div className="flex flex-wrap items-center gap-4">
              <button
                onClick={() => handleNavigate('planner')}
                className="hover:text-slate-900 cursor-pointer"
              >
                સ્ટડી પ્લાનર
              </button>
              <button
                onClick={() => handleNavigate('knowledge-base')}
                className="hover:text-slate-900 cursor-pointer"
              >
                NCERT / GCERT સ્ત્રોતો
              </button>
              <a
                href="https://www.youtube.com/channel/UC2eyGol9iq_-4Yb-P2Mhhqg"
                target="_blank"
                rel="noreferrer"
                className="hover:text-slate-900"
              >
                WebSankul YouTube
              </a>
            </div>
          </div>
        </footer>
      </div>
    </ErrorBoundary>
  );
}

export default App;
