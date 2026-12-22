import {
  ArrowLeft,
  Bookmark,
  BookOpen,
  Brain,
  CheckCircle2,
  ClipboardCheck,
  ExternalLink,
  FileText,
  HelpCircle,
  Loader2,
  Network,
  RefreshCw,
  Save,
  XCircle,
  Youtube,
} from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { WEBSANKUL_CHANNEL_URL } from '../data/sources.ts';
import { getCachedItem, setCachedItem } from '../lib/cache.ts';
import type {
  ExaminerNotes,
  FeynmanLesson,
  McqQuestion,
  MindMapNode,
  OnePageNote,
  SyllabusTopic,
  TopicProgressRecord,
} from '../types.ts';
import { MindMapCanvas } from './MindMapCanvas.tsx';

type TabId = 'intro' | 'feynman' | 'quiz' | 'notes' | 'mindmap' | 'mcqs' | 'examiner';

interface TopicLabViewProps {
  topic: SyllabusTopic;
  progress: TopicProgressRecord | undefined;
  isBookmarked: boolean;
  onBack: () => void;
  onToggleBookmark: () => void;
  onRecordLessonRead: () => void;
  onRecordMcqScore: (total: number, correct: number) => void;
  onRecordComprehension: (avgScorePct: number) => void;
  onSaveNote: (title: string, content: string, sourceType: 'PERSONAL' | 'AI_ONE_PAGE' | 'AI_FEYNMAN' | 'AI_EXAMINER') => void;
}

const TABS: Array<{ id: TabId; label: string }> = [
  { id: 'intro', label: '1. વિષય પરિચય' },
  { id: 'feynman', label: '2. AI પ્રોફેસર' },
  { id: 'quiz', label: '3. સમજણ કસોટી' },
  { id: 'notes', label: '4. One-Page નોટ્સ' },
  { id: 'mindmap', label: '5. માઇન્ડ મેપ' },
  { id: 'mcqs', label: '6. MCQ પ્રેક્ટિસ (20)' },
  { id: 'examiner', label: '7. પરીક્ષકની નોંધ' },
];

type CompQuestion = { level: string; question: string; hint: string };
type CompEval = { scoreOutOf10: number; verdict: string; feedback: string; idealAnswer: string };
type YtPayload = { summary: string; videos: Array<{ url: string; title: string }> };

export function TopicLabView({
  topic,
  progress,
  isBookmarked,
  onBack,
  onToggleBookmark,
  onRecordLessonRead,
  onRecordMcqScore,
  onRecordComprehension,
  onSaveNote,
}: TopicLabViewProps) {
  const [activeTab, setActiveTab] = useState<TabId>('intro');
  const [loadingTabs, setLoadingTabs] = useState<Record<string, boolean>>({});
  const [tabErrors, setTabErrors] = useState<Record<string, string | null>>({});
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  // Generated state
  const [feynman, setFeynman] = useState<FeynmanLesson | null>(null);
  const [mindMap, setMindMap] = useState<MindMapNode | null>(null);
  const [onePageNote, setOnePageNote] = useState<OnePageNote | null>(null);
  const [personalNote, setPersonalNote] = useState('');
  const [examinerNotes, setExaminerNotes] = useState<ExaminerNotes | null>(null);

  // YouTube grounded links
  const [ytResults, setYtResults] = useState<Array<{ url: string; title: string }>>([]);
  const [ytSummary, setYtSummary] = useState('');
  const [ytLoaded, setYtLoaded] = useState(false);

  // Tab 3: Comprehension (one question at a time)
  const [compQuestions, setCompQuestions] = useState<CompQuestion[]>([]);
  const [compIdx, setCompIdx] = useState(0);
  const [compAnswer, setCompAnswer] = useState('');
  const [compEvals, setCompEvals] = useState<CompEval[]>([]);

  // Tab 6: 20 MCQs
  const [mcqs, setMcqs] = useState<McqQuestion[]>([]);
  const [mcqAnswers, setMcqAnswers] = useState<Record<number, number>>({});
  const [mcqDifficultyFilter, setMcqDifficultyFilter] = useState('બધા');
  const [mcqSubmitted, setMcqSubmitted] = useState(false);

  // Track active topic and deduplicate concurrent requests
  const topicIdRef = useRef(topic.id);
  const inFlightRef = useRef<Set<string>>(new Set());
  const lessonRecordedRef = useRef<Set<string>>(new Set());

  const showSaved = (msg: string) => {
    setSavedNotice(msg);
    setTimeout(() => setSavedNotice(null), 2400);
  };

  // Hydrate previously fetched data instantly from local cache when switching topics
  useEffect(() => {
    topicIdRef.current = topic.id;
    inFlightRef.current.clear();

    const cachedFeynman = getCachedItem<FeynmanLesson>(`feynman_${topic.id}`);
    const cachedMindMap = getCachedItem<MindMapNode>(`mindmap_${topic.id}`);
    const cachedNotes = getCachedItem<OnePageNote>(`notes_${topic.id}`);
    const cachedExaminer = getCachedItem<ExaminerNotes>(`examiner_${topic.id}`);
    const cachedYt = getCachedItem<YtPayload>(`yt_${topic.id}`);
    const cachedComp = getCachedItem<CompQuestion[]>(`comp_${topic.id}`);
    const cachedMcqs = getCachedItem<McqQuestion[]>(`mcqs_${topic.id}`);

    setFeynman(cachedFeynman);
    setMindMap(cachedMindMap);
    setOnePageNote(cachedNotes);
    setExaminerNotes(cachedExaminer);
    setYtResults(cachedYt?.videos || []);
    setYtSummary(cachedYt?.summary || '');
    setYtLoaded(Boolean(cachedYt));
    setCompQuestions(cachedComp || []);
    setCompIdx(0);
    setCompAnswer('');
    setCompEvals([]);
    setMcqs(cachedMcqs || []);
    setMcqAnswers({});
    setMcqSubmitted(false);
    setLoadingTabs({});
    setTabErrors({});
  }, [topic.id]);

  const callTabApi = useCallback(
    async <T,>(
      tabKey: string,
      url: string,
      body: Record<string, unknown>,
      onSuccess: (data: T) => void,
      options?: { silent?: boolean }
    ) => {
      const reqKey = `${topic.id}:${tabKey}`;
      if (inFlightRef.current.has(reqKey)) return;
      inFlightRef.current.add(reqKey);

      const expectedTopicId = topic.id;
      if (!options?.silent) {
        setLoadingTabs((prev) => ({ ...prev, [tabKey]: true }));
        setTabErrors((prev) => ({ ...prev, [tabKey]: null }));
      } else {
        setLoadingTabs((prev) => ({ ...prev, [tabKey]: true }));
      }

      const controller = new AbortController();
      const timer = window.setTimeout(() => controller.abort(), 25000);
      try {
        const resp = await fetch(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body),
          signal: controller.signal,
        });
        const data = await resp.json();
        if (topicIdRef.current !== expectedTopicId) return;
        if (!resp.ok) {
          if (!options?.silent) {
            setTabErrors((prev) => ({ ...prev, [tabKey]: data?.error || 'AI સેવામાં ખામી આવી છે.' }));
          }
          return;
        }
        onSuccess(data as T);
      } catch (err) {
        if (topicIdRef.current !== expectedTopicId) return;
        if (!options?.silent) {
          const msg =
            err instanceof DOMException && err.name === 'AbortError'
              ? 'સમય મર્યાદા પૂર્ણ થઈ. કૃપા કરીને ફરી પ્રયાસ કરો.'
              : 'સર્વર સાથે સંપર્ક થઈ શક્યો નથી. ફરી પ્રયાસ કરો.';
          setTabErrors((prev) => ({ ...prev, [tabKey]: msg }));
        }
      } finally {
        window.clearTimeout(timer);
        inFlightRef.current.delete(reqKey);
        if (topicIdRef.current === expectedTopicId) {
          setLoadingTabs((prev) => ({ ...prev, [tabKey]: false }));
        }
      }
    },
    [topic.id]
  );

  const loadFeynman = useCallback(
    (force = false, silent = false) => {
      if (!force && getCachedItem<FeynmanLesson>(`feynman_${topic.id}`)) return;
      void callTabApi<FeynmanLesson>(
        'feynman',
        '/api/ai/feynman',
        {
          topicTitle: topic.title,
          sectionTitle: topic.sectionTitle,
          subtopics: topic.subtopics,
          textbookHint: `${topic.textbook.ncertBook} / ${topic.textbook.gcertBook}`,
          force,
        },
        (res) => {
          setFeynman(res);
          setCachedItem(`feynman_${topic.id}`, res);
          if (!lessonRecordedRef.current.has(topic.id)) {
            lessonRecordedRef.current.add(topic.id);
            onRecordLessonRead();
          }
        },
        { silent }
      );
    },
    [callTabApi, onRecordLessonRead, topic]
  );

  const loadMindMap = useCallback(
    (force = false, silent = false) => {
      if (!force && getCachedItem<MindMapNode>(`mindmap_${topic.id}`)) return;
      void callTabApi<MindMapNode>(
        'mindmap',
        '/api/ai/mindmap',
        {
          topicTitle: topic.title,
          sectionTitle: topic.sectionTitle,
          subtopics: topic.subtopics,
          force,
        },
        (res) => {
          setMindMap(res);
          setCachedItem(`mindmap_${topic.id}`, res);
        },
        { silent }
      );
    },
    [callTabApi, topic]
  );

  const loadOnePageNote = useCallback(
    (force = false, silent = false) => {
      if (!force && getCachedItem<OnePageNote>(`notes_${topic.id}`)) return;
      void callTabApi<OnePageNote>(
        'notes',
        '/api/ai/one-page-notes',
        {
          topicTitle: topic.title,
          sectionTitle: topic.sectionTitle,
          subtopics: topic.subtopics,
          force,
        },
        (res) => {
          setOnePageNote(res);
          setCachedItem(`notes_${topic.id}`, res);
        },
        { silent }
      );
    },
    [callTabApi, topic]
  );

  const loadCompQuestions = useCallback(
    (force = false, silent = false) => {
      if (!force && getCachedItem<CompQuestion[]>(`comp_${topic.id}`)?.length) return;
      void callTabApi<{ questions: CompQuestion[] }>(
        'quiz',
        '/api/ai/comprehension',
        {
          mode: 'generate',
          topicTitle: topic.title,
          sectionTitle: topic.sectionTitle,
          force,
        },
        (res) => {
          if (res?.questions?.length) {
            setCompQuestions(res.questions);
            setCachedItem(`comp_${topic.id}`, res.questions);
            setCompIdx(0);
            setCompAnswer('');
            setCompEvals([]);
          } else if (!silent) {
            setTabErrors((prev) => ({ ...prev, quiz: 'પ્રશ્નો તૈયાર કરવામાં ખામી આવી. ફરી પ્રયાસ કરો.' }));
          }
        },
        { silent }
      );
    },
    [callTabApi, topic]
  );

  const loadMcqs = useCallback(
    (force = false, silent = false) => {
      if (!force && getCachedItem<McqQuestion[]>(`mcqs_${topic.id}`)?.length) return;
      void callTabApi<{ questions: McqQuestion[] }>(
        'mcqs',
        '/api/ai/mcqs',
        {
          topicTitle: topic.title,
          sectionTitle: topic.sectionTitle,
          count: 20,
          sourceLabel: `${topic.textbook.gcertBook} / ${topic.textbook.ncertBook}`,
          force,
        },
        (res) => {
          if (res?.questions?.length) {
            setMcqs(res.questions);
            setCachedItem(`mcqs_${topic.id}`, res.questions);
            setMcqAnswers({});
            setMcqSubmitted(false);
          } else if (!silent) {
            setTabErrors((prev) => ({ ...prev, mcqs: 'MCQ તૈયાર કરવામાં ખામી આવી. ફરી પ્રયાસ કરો.' }));
          }
        },
        { silent }
      );
    },
    [callTabApi, topic]
  );

  const loadExaminerNotes = useCallback(
    (force = false, silent = false) => {
      if (!force && getCachedItem<ExaminerNotes>(`examiner_${topic.id}`)) return;
      void callTabApi<ExaminerNotes>(
        'examiner',
        '/api/ai/examiner-notes',
        {
          topicTitle: topic.title,
          sectionTitle: topic.sectionTitle,
          force,
        },
        (res) => {
          setExaminerNotes(res);
          setCachedItem(`examiner_${topic.id}`, res);
        },
        { silent }
      );
    },
    [callTabApi, topic]
  );

  const findDirectYouTube = useCallback(
    (force = false, silent = false) => {
      if (!force && getCachedItem<YtPayload>(`yt_${topic.id}`)) return;
      void callTabApi<YtPayload>(
        'yt',
        '/api/ai/youtube-links',
        { topicTitle: topic.title },
        (res) => {
          setYtResults(res.videos || []);
          setYtSummary(res.summary || '');
          setYtLoaded(true);
          setCachedItem(`yt_${topic.id}`, res);
        },
        { silent }
      );
    },
    [callTabApi, topic]
  );

  const triggerTabLoad = useCallback(
    (tabId: TabId, force = false, silent = false) => {
      if (tabId === 'intro') findDirectYouTube(force, silent);
      else if (tabId === 'feynman') loadFeynman(force, silent);
      else if (tabId === 'quiz') loadCompQuestions(force, silent);
      else if (tabId === 'notes') loadOnePageNote(force, silent);
      else if (tabId === 'mindmap') loadMindMap(force, silent);
      else if (tabId === 'mcqs') loadMcqs(force, silent);
      else if (tabId === 'examiner') loadExaminerNotes(force, silent);
    },
    [
      findDirectYouTube,
      loadCompQuestions,
      loadExaminerNotes,
      loadFeynman,
      loadMcqs,
      loadMindMap,
      loadOnePageNote,
    ]
  );

  // Automatically load the active AI tab immediately on click (no secondary button!)
  // Do NOT auto-call YouTube grounded search on Tab 1 (saves quota & removes 32s wait; verified WebSankul link renders instantly)
  useEffect(() => {
    if (activeTab === 'intro') return;
    triggerTabLoad(activeTab, false, false);
  }, [activeTab, topic.id, triggerTabLoad]);

  const submitCompAnswer = () => {
    const current = compQuestions[compIdx];
    if (!current || !compAnswer.trim()) return;
    void callTabApi<CompEval>(
      'comp-eval',
      '/api/ai/comprehension',
      { mode: 'evaluate', topicTitle: topic.title, question: current.question, studentAnswer: compAnswer },
      (res) => {
        const next = [...compEvals];
        next[compIdx] = res;
        setCompEvals(next);
        const valid = next.filter(Boolean);
        const avgPct = Math.round((valid.reduce((s, e) => s + e.scoreOutOf10, 0) / (valid.length * 10)) * 100);
        onRecordComprehension(avgPct);
      }
    );
  };

  const submitMcqQuiz = () => {
    if (mcqs.length === 0) return;
    let correct = 0;
    mcqs.forEach((q, i) => {
      if (mcqAnswers[i] === q.correctIndex) correct++;
    });
    setMcqSubmitted(true);
    onRecordMcqScore(mcqs.length, correct);
  };

  const filteredMcqs = mcqs
    .map((q, index) => ({ q, index }))
    .filter(({ q }) => mcqDifficultyFilter === 'બધા' || (q.difficulty || '').includes(mcqDifficultyFilter));

  const activeError = tabErrors[activeTab];

  const renderSkeleton = (label: string) => (
    <div className="py-14 text-center text-sm text-slate-600 flex flex-col items-center gap-3">
      <Loader2 className="w-6 h-6 animate-spin text-blue-900" />
      <span>{label}</span>
    </div>
  );

  return (
    <div className="space-y-6">
      {/* Top breadcrumb & header */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            onClick={onBack}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            અભ્યાસક્રમ પર પાછા જાઓ
          </button>

          <div className="flex items-center gap-2">
            <a
              href={topic.youtubeUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-red-700 bg-red-50 hover:bg-red-100 rounded-lg whitespace-nowrap"
            >
              <Youtube className="w-4 h-4" />
              WebSankul YouTube જુઓ
              <ExternalLink className="w-3 h-3" />
            </a>
            <button
              onClick={onToggleBookmark}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg border cursor-pointer whitespace-nowrap ${
                isBookmarked
                  ? 'bg-blue-50 border-blue-200 text-blue-900'
                  : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
              }`}
            >
              <Bookmark className="w-4 h-4" fill={isBookmarked ? 'currentColor' : 'none'} />
              {isBookmarked ? 'બુકમાર્ક કરેલ' : 'બુકમાર્ક'}
            </button>
          </div>
        </div>

        <div>
          <div className="text-xs text-slate-500 mb-1">
            {topic.paperLabel} · {topic.sectionTitle}
            {topic.officialWeightage ? ` · ${topic.officialWeightage}` : ''}
          </div>
          <h1 className="text-2xl font-bold text-slate-900">{topic.title}</h1>
          {progress && (
            <div className="text-xs text-slate-600 mt-2 tabular-nums">
              MCQ ચોકસાઈ: <span className="font-mono font-semibold text-blue-900">{progress.accuracyPercent}%</span>
              {' · '}પ્રયાસ: {progress.mcqsAttempted}
              {' · '}સમજણ કસોટી: {progress.comprehensionScore}%
              {' · '}વાંચન સત્રો: {progress.lessonsRead}
            </div>
          )}
        </div>

        {/* 7 Tabs — clicking auto-loads immediately */}
        <div className="flex items-center gap-1 overflow-x-auto pb-1 -mb-1 border-t border-slate-100 pt-4">
          {TABS.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`px-3.5 py-2 text-xs font-semibold rounded-lg whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                activeTab === tab.id
                  ? 'bg-blue-900 text-white'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {activeError && activeTab !== 'intro' && (
        <div className="bg-rose-50 border border-rose-200 text-rose-800 text-sm rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
          <span>{activeError}</span>
          <button
            onClick={() => triggerTabLoad(activeTab, true, false)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-white border border-rose-200 rounded-lg hover:bg-rose-100 cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            ફરી પ્રયાસ કરો
          </button>
        </div>
      )}
      {savedNotice && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm rounded-xl p-3">
          {savedNotice}
        </div>
      )}

      {/* TAB 1: INTRO */}
      {activeTab === 'intro' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 bg-white border border-slate-200 rounded-xl p-6 space-y-6">
            <div>
              <h2 className="text-lg font-bold text-slate-900 mb-2">વિષય પરિચય અને શીખવાના હેતુઓ</h2>
              <ul className="space-y-2 text-sm text-slate-700 leading-relaxed list-disc pl-5">
                {topic.learningObjectives.map((obj, i) => (
                  <li key={i}>{obj}</li>
                ))}
              </ul>
            </div>

            {topic.subtopics.length > 0 && (
              <div>
                <h3 className="text-sm font-bold text-slate-900 mb-2">અભ્યાસક્રમમાં સમાવિષ્ટ પેટાવિષયો</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {topic.subtopics.map((sub, i) => (
                    <div key={i} className="text-sm text-slate-700 bg-slate-50 border border-slate-200 rounded-lg px-3.5 py-2">
                      {i + 1}. {sub}
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div>
              <h3 className="text-sm font-bold text-slate-900 mb-2">પૂર્વજ્ઞાન</h3>
              <p className="text-sm text-slate-600">{topic.prerequisites.join(', ')}</p>
            </div>

            {/* WebSankul Direct Video Link — instant 0ms open */}
            <div className="border-t border-slate-100 pt-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="text-sm font-bold text-slate-900">YouTube સંદર્ભ લેક્ચર (WebSankul Official)</h3>
                  <p className="text-xs text-slate-500">
                    આપેલી YouTube ચેનલમાંથી આ વિષયનો લેક્ચર સીધો YouTube પર ખોલો.
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap gap-3 text-xs">
                <a
                  href={topic.youtubeUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-2 bg-red-50 text-red-800 rounded-lg font-medium hover:bg-red-100"
                >
                  <Youtube className="w-4 h-4" />
                  “{topic.youtubeQuery}” YouTube પર ખોલો
                  <ExternalLink className="w-3 h-3" />
                </a>
                <a
                  href={WEBSANKUL_CHANNEL_URL}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-2 bg-slate-100 text-slate-800 rounded-lg font-medium hover:bg-slate-200"
                >
                  સંપૂર્ણ ચેનલ મુલાકાત
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>

              {ytResults.length > 0 && (
                <div className="bg-slate-50 border border-slate-200 rounded-lg p-4 space-y-2">
                  <div className="text-xs font-semibold text-slate-700">મળેલી YouTube વિડિયો લિંક્સ:</div>
                  <ul className="space-y-1.5">
                    {ytResults.map((v, i) => (
                      <li key={i}>
                        <a
                          href={v.url}
                          target="_blank"
                          rel="noreferrer"
                          className="text-sm text-blue-900 hover:underline inline-flex items-center gap-1.5"
                        >
                          <Youtube className="w-3.5 h-3.5 text-red-600 shrink-0" />
                          <span>{v.title}</span>
                          <ExternalLink className="w-3 h-3 shrink-0" />
                        </a>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              {ytLoaded && ytSummary && ytResults.length === 0 && (
                <p className="text-xs text-slate-600 bg-slate-50 rounded-lg p-3 whitespace-pre-wrap">{ytSummary}</p>
              )}
            </div>
          </div>

          {/* Official NCERT/GCERT Source Panel */}
          <aside className="bg-white border border-slate-200 rounded-xl p-6 space-y-4 h-fit">
            <div className="flex items-center gap-2 text-blue-950 font-bold text-sm">
              <BookOpen className="w-4 h-4" />
              NCERT + GCERT સ્ત્રોત પેનલ
            </div>
            <dl className="divide-y divide-slate-100 text-xs space-y-0">
              <div className="py-2.5">
                <dt className="text-slate-500">NCERT ધોરણ / પુસ્તક</dt>
                <dd className="font-medium text-slate-900 mt-0.5">{topic.textbook.ncertClass} · {topic.textbook.ncertBook}</dd>
              </div>
              <div className="py-2.5">
                <dt className="text-slate-500">NCERT પ્રકરણ</dt>
                <dd className="text-slate-800 mt-0.5">{topic.textbook.ncertChapter}</dd>
              </div>
              <div className="py-2.5">
                <dt className="text-slate-500">GCERT ધોરણ / પુસ્તક</dt>
                <dd className="font-medium text-slate-900 mt-0.5">{topic.textbook.gcertStd} · {topic.textbook.gcertBook}</dd>
              </div>
              <div className="py-2.5">
                <dt className="text-slate-500">GCERT પ્રકરણ / પાના નંબર</dt>
                <dd className="text-slate-800 mt-0.5">{topic.textbook.gcertChapter} · પાનું: {topic.textbook.pageNumber}</dd>
              </div>
              <div className="py-2.5">
                <dt className="text-slate-500">ચકાસણી સ્થિતિ</dt>
                <dd className="font-semibold text-amber-700 mt-0.5">{topic.textbook.verificationStatus}</dd>
              </div>
            </dl>
            <div className="space-y-2 pt-2">
              <a
                href={topic.textbook.sourceUrl}
                target="_blank"
                rel="noreferrer"
                className="flex items-center justify-between px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium text-blue-900 hover:bg-blue-50"
              >
                <span>સત્તાવાર સ્ત્રોત પોર્ટલ ખોલો</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
              {topic.textbook.supplementarySource && (
                <a
                  href={topic.textbook.supplementarySource}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center justify-between px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium text-slate-700 hover:bg-slate-100"
                >
                  <span>પૂરક સત્તાવાર સરકારી સ્ત્રોત</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              )}
            </div>
            <p className="text-[11px] text-slate-500 leading-relaxed">
              અમે કોઈ પણ કાલ્પનિક પ્રકરણ નંબર કે પાના નંબર ઉમેરતા નથી. સત્તાવાર PDF માંથી જ ખાતરી કરો.
            </p>
          </aside>
        </div>
      )}

      {/* TAB 2: AI PROFESSOR (FEYNMAN 12 STEPS) */}
      {activeTab === 'feynman' && (
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                <Brain className="w-5 h-5 text-blue-900" />
                AI પ્રોફેસર — 12-પગલાંની ફેનમેન પદ્ધતિ (Feynman Technique)
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                મૂળભૂત સમજણથી માંડીને સમયરેખા, સરખામણી કોષ્ટક, કારણ-પરિણામ અને ઊંડાણપૂર્વકના વિશ્લેષણ સુધી.
              </p>
            </div>
            {feynman && (
              <div className="flex items-center gap-2">
                <button
                  onClick={() => {
                    onSaveNote(
                      `ફેનમેન નોટ્સ: ${topic.title}`,
                      `${feynman.summary}\n\n` +
                        feynman.steps.map((s) => `${s.stepNumber}. ${s.title}\n${s.content}`).join('\n\n'),
                      'AI_FEYNMAN'
                    );
                    showSaved('ફેનમેન નોટ્સ સેવ થઈ.');
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold border border-slate-200 text-slate-800 rounded-lg hover:bg-slate-50 cursor-pointer"
                >
                  <Save className="w-3.5 h-3.5" />
                  નોટ્સ સેવ કરો
                </button>
                <button
                  onClick={() => loadFeynman(true)}
                  disabled={loadingTabs.feynman}
                  title="નવેસરથી તૈયાર કરો"
                  className="p-2 text-slate-500 hover:text-slate-900 border border-slate-200 rounded-lg hover:bg-slate-50 cursor-pointer disabled:opacity-50"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${loadingTabs.feynman ? 'animate-spin' : ''}`} />
                </button>
              </div>
            )}
          </div>

          {!feynman && loadingTabs.feynman && renderSkeleton('AI પ્રોફેસર 12-પગલાંનો ગુજરાતી પાઠ તૈયાર કરી રહ્યા છે...')}

          {feynman && (
            <div className="space-y-6">
              <div className="bg-blue-50 border border-blue-100 rounded-xl p-5">
                <div className="text-xs font-semibold text-blue-900 mb-1">સારાંશ સમજણ</div>
                <p className="text-sm text-slate-800 leading-relaxed">{feynman.summary}</p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {feynman.steps.map((s) => (
                  <div key={s.stepNumber} className="border border-slate-200 rounded-xl p-5 bg-white">
                    <div className="text-xs font-mono font-semibold text-blue-900 mb-1">
                      પગલું {String(s.stepNumber).padStart(2, '0')}
                    </div>
                    <h3 className="text-base font-bold text-slate-900 mb-2">{s.title}</h3>
                    <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-wrap">{s.content}</p>
                    <div className="mt-3 pt-3 border-t border-slate-100 text-xs text-amber-800">
                      <span className="font-semibold">મુખ્ય બોધ:</span> {s.keyTakeaway}
                    </div>
                  </div>
                ))}
              </div>

              {feynman.comparisonRows?.length > 0 && (
                <div>
                  <h3 className="text-base font-bold text-slate-900 mb-3">સરખામણી કોષ્ટક</h3>
                  <div className="overflow-x-auto border border-slate-200 rounded-xl">
                    <table className="w-full text-sm text-left">
                      <thead className="bg-slate-50 text-xs text-slate-600 border-b border-slate-200">
                        <tr>
                          <th className="px-4 py-3 font-semibold">{feynman.comparisonHeaders?.[0] || 'પાસા'}</th>
                          <th className="px-4 py-3 font-semibold">{feynman.comparisonHeaders?.[1] || 'મુદ્દો A'}</th>
                          <th className="px-4 py-3 font-semibold">{feynman.comparisonHeaders?.[2] || 'મુદ્દો B'}</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {feynman.comparisonRows.map((row, idx) => (
                          <tr key={idx}>
                            <td className="px-4 py-3 font-medium text-slate-900">{row.aspect}</td>
                            <td className="px-4 py-3 text-slate-700">{row.pointA}</td>
                            <td className="px-4 py-3 text-slate-700">{row.pointB}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {feynman.timeline?.length > 0 && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <h3 className="text-base font-bold text-slate-900 mb-3">સમયરેખા</h3>
                    <ul className="space-y-2.5 border-t border-slate-200 pt-3">
                      {feynman.timeline.map((t, i) => (
                        <li key={i} className="text-sm flex gap-3">
                          <span className="font-mono text-xs font-semibold text-blue-900 shrink-0 w-28">{t.period}</span>
                          <span className="text-slate-700">{t.event}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div>
                    <h3 className="text-base font-bold text-slate-900 mb-3">મહત્ત્વની પરિભાષા</h3>
                    <ul className="space-y-2.5 border-t border-slate-200 pt-3">
                      {feynman.glossary?.map((g, i) => (
                        <li key={i} className="text-sm text-slate-700">
                          <span className="font-semibold text-slate-900">{g.term}:</span> {g.meaning}
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: COMPREHENSION QUIZ (1 question at a time) */}
      {activeTab === 'quiz' && (
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                <HelpCircle className="w-5 h-5 text-blue-900" />
                સમજણ કસોટી (5 પ્રશ્નો: 2 મૂળભૂત · 2 ઉપયોગ · 1 ઊંડાણપૂર્વક)
              </h2>
              <p className="text-xs text-slate-500">એક સમયે એક પ્રશ્ન પૂછાશે. તમારો જવાબ લખો અને AI મૂલ્યાંકન મેળવો.</p>
            </div>
            {compQuestions.length > 0 && (
              <button
                onClick={() => loadCompQuestions(true)}
                disabled={loadingTabs.quiz}
                title="નવા પ્રશ્નો લાવો"
                className="p-2 text-slate-500 hover:text-slate-900 border border-slate-200 rounded-lg hover:bg-slate-50 cursor-pointer disabled:opacity-50"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loadingTabs.quiz ? 'animate-spin' : ''}`} />
              </button>
            )}
          </div>

          {compQuestions.length === 0 && loadingTabs.quiz && renderSkeleton('સમજણ કસોટીના 5 પ્રશ્નો તૈયાર થઈ રહ્યા છે...')}

          {compQuestions.length > 0 && (
            <div className="space-y-5">
              <div className="flex items-center gap-2">
                {compQuestions.map((_, i) => (
                  <button
                    key={i}
                    onClick={() => {
                      setCompIdx(i);
                      setCompAnswer('');
                    }}
                    className={`w-9 h-9 rounded-lg text-xs font-mono font-semibold cursor-pointer border ${
                      compIdx === i
                        ? 'bg-blue-900 text-white border-blue-900'
                        : compEvals[i]
                        ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                        : 'bg-slate-50 text-slate-700 border-slate-200'
                    }`}
                  >
                    {i + 1}
                  </button>
                ))}
              </div>

              <div className="border border-slate-200 rounded-xl p-5 bg-slate-50 space-y-2">
                <div className="text-xs font-semibold text-amber-800">{compQuestions[compIdx].level}</div>
                <p className="text-base font-semibold text-slate-900 leading-relaxed">
                  {compQuestions[compIdx].question}
                </p>
                <p className="text-xs text-slate-500">હિન્ટ: {compQuestions[compIdx].hint}</p>
              </div>

              <div className="space-y-3">
                <textarea
                  value={compAnswer}
                  onChange={(e) => setCompAnswer(e.target.value)}
                  rows={4}
                  placeholder="તમારો જવાબ અહીં ગુજરાતીમાં લખો..."
                  className="w-full p-3.5 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
                />
                <button
                  onClick={submitCompAnswer}
                  disabled={loadingTabs['comp-eval'] || !compAnswer.trim()}
                  className="inline-flex items-center gap-2 px-5 py-2.5 bg-slate-900 text-white text-sm font-semibold rounded-lg hover:bg-slate-800 cursor-pointer disabled:opacity-50"
                >
                  {loadingTabs['comp-eval'] && <Loader2 className="w-4 h-4 animate-spin" />}
                  જવાબ ચકાસો
                </button>
              </div>

              {compEvals[compIdx] && (
                <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-5 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-bold text-emerald-900">{compEvals[compIdx].verdict}</span>
                    <span className="font-mono text-sm font-bold text-emerald-900 tabular-nums">
                      {compEvals[compIdx].scoreOutOf10} / 10 (પ્રેક્ટિસ અંદાજ)
                    </span>
                  </div>
                  <p className="text-sm text-slate-800 leading-relaxed">{compEvals[compIdx].feedback}</p>
                  <div className="pt-2 border-t border-emerald-200 text-xs text-slate-700 leading-relaxed">
                    <span className="font-semibold text-slate-900">આદર્શ જવાબ: </span>
                    {compEvals[compIdx].idealAnswer}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* TAB 4: ONE-PAGE REVISION NOTES */}
      {activeTab === 'notes' && (
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                <FileText className="w-5 h-5 text-blue-900" />
                One-Page Revision Notes
              </h2>
              <p className="text-xs text-slate-500">વ્યાખ્યાઓ, તારીખો, વ્યક્તિઓ, સૂત્રો અને પરીક્ષાલક્ષી તથ્યો.</p>
            </div>
            {onePageNote && (
              <div className="flex items-center gap-2">
                <button
                  onClick={() => {
                    onSaveNote(
                      `One-Page: ${topic.title}`,
                      `# ${onePageNote.headline}\n\n` + onePageNote.keyPoints.map((p) => `- ${p}`).join('\n'),
                      'AI_ONE_PAGE'
                    );
                    showSaved('One-Page નોટ્સ સેવ થઈ.');
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-slate-200 text-xs font-semibold rounded-lg hover:bg-slate-50 cursor-pointer"
                >
                  <Save className="w-3.5 h-3.5" />
                  સેવ કરો
                </button>
                <button
                  onClick={() => loadOnePageNote(true)}
                  disabled={loadingTabs.notes}
                  title="નવેસરથી બનાવો"
                  className="p-2 text-slate-500 hover:text-slate-900 border border-slate-200 rounded-lg hover:bg-slate-50 cursor-pointer disabled:opacity-50"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${loadingTabs.notes ? 'animate-spin' : ''}`} />
                </button>
              </div>
            )}
          </div>

          {!onePageNote && loadingTabs.notes && renderSkeleton('One-Page રિવિઝન નોટ્સ તૈયાર થઈ રહી છે...')}

          {onePageNote && (
            <div className="border border-slate-200 rounded-xl p-6 space-y-5 bg-slate-50/40">
              <h3 className="text-lg font-bold text-blue-950">{onePageNote.headline}</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div>
                  <h4 className="text-sm font-bold text-slate-900 mb-2">વ્યાખ્યાઓ</h4>
                  <ul className="space-y-1.5 text-sm text-slate-700">
                    {onePageNote.definitions.map((d, i) => (
                      <li key={i}><strong className="text-slate-900">{d.term}:</strong> {d.def}</li>
                    ))}
                  </ul>
                </div>
                <div>
                  <h4 className="text-sm font-bold text-slate-900 mb-2">મહત્ત્વની તારીખો અને ઘટનાઓ</h4>
                  <ul className="space-y-1.5 text-sm text-slate-700">
                    {onePageNote.importantDates.map((d, i) => (
                      <li key={i}><span className="font-mono text-xs font-semibold text-blue-900 mr-2">{d.date}</span>{d.event}</li>
                    ))}
                  </ul>
                </div>
              </div>
              <div>
                <h4 className="text-sm font-bold text-slate-900 mb-2">મુખ્ય મુદ્દાઓ</h4>
                <ul className="list-disc pl-5 space-y-1 text-sm text-slate-700">
                  {onePageNote.keyPoints.map((p, i) => <li key={i}>{p}</li>)}
                </ul>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5 border-t border-slate-200 pt-4">
                <div>
                  <h4 className="text-sm font-bold text-slate-900 mb-2">મહત્ત્વની વ્યક્તિઓ</h4>
                  <ul className="space-y-1 text-sm text-slate-700">
                    {onePageNote.keyPersonalities.map((p, i) => (
                      <li key={i}><strong className="text-slate-900">{p.name}:</strong> {p.role}</li>
                    ))}
                  </ul>
                </div>
                <div>
                  <h4 className="text-sm font-bold text-slate-900 mb-2">પરીક્ષાલક્ષી તથ્યો</h4>
                  <ul className="list-disc pl-5 space-y-1 text-sm text-slate-700">
                    {onePageNote.examFacts.map((f, i) => <li key={i}>{f}</li>)}
                  </ul>
                </div>
              </div>
            </div>
          )}

          {/* Personal Note Editor */}
          <div className="border-t border-slate-100 pt-5 space-y-3">
            <h3 className="text-sm font-bold text-slate-900">તમારી વ્યક્તિગત નોટ્સ</h3>
            <textarea
              value={personalNote}
              onChange={(e) => setPersonalNote(e.target.value)}
              rows={4}
              placeholder="અહીં તમારા પોતાના મુદ્દા, શોર્ટકટ અથવા રિવિઝન નોંધો લખો..."
              className="w-full p-3.5 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-600/20"
            />
            <button
              onClick={() => {
                if (!personalNote.trim()) return;
                onSaveNote(`વ્યક્તિગત નોંધ: ${topic.title}`, personalNote, 'PERSONAL');
                setPersonalNote('');
                showSaved('તમારી વ્યક્તિગત નોંધ સેવ થઈ.');
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-slate-900 text-white text-xs font-semibold rounded-lg hover:bg-slate-800 cursor-pointer"
            >
              <Save className="w-3.5 h-3.5" />
              નોંધ સેવ કરો
            </button>
          </div>
        </div>
      )}

      {/* TAB 5: MIND MAP */}
      {activeTab === 'mindmap' && (
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                <Network className="w-5 h-5 text-blue-900" />
                ઇન્ટરેક્ટિવ ગુજરાતી માઇન્ડ મેપ
              </h2>
              <p className="text-xs text-slate-500">Expand/Collapse, Zoom, Pan, SVG ડાઉનલોડ અને છેલ્લી ઘડીના રિવિઝન માટે.</p>
            </div>
            {mindMap && (
              <button
                onClick={() => loadMindMap(true)}
                disabled={loadingTabs.mindmap}
                title="નવો માઇન્ડ મેપ બનાવો"
                className="p-2 text-slate-500 hover:text-slate-900 border border-slate-200 rounded-lg hover:bg-slate-50 cursor-pointer disabled:opacity-50"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loadingTabs.mindmap ? 'animate-spin' : ''}`} />
              </button>
            )}
          </div>

          {!mindMap && loadingTabs.mindmap && renderSkeleton('ઇન્ટરેક્ટિવ માઇન્ડ મેપ તૈયાર થઈ રહ્યો છે...')}
          {mindMap && <MindMapCanvas root={mindMap} topicTitle={topic.title} />}
        </div>
      )}

      {/* TAB 6: 20 MCQs */}
      {activeTab === 'mcqs' && (
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                <ClipboardCheck className="w-5 h-5 text-blue-900" />
                20 વિષયવાર MCQ પ્રેક્ટિસ (5 મૂળભૂત · 5 મધ્યમ · 5 ઉપયોગ · 3 અદ્યતન · 2 ટ્રિકી)
              </h2>
              <p className="text-xs text-slate-500">દરેક પ્રશ્ન પછી ગુજરાતી સમજૂતી અને સ્ત્રોત નોંધ. આ અપેક્ષિત પ્રશ્નો છે, સત્તાવાર PYQ નથી.</p>
            </div>
            {mcqs.length > 0 && (
              <button
                onClick={() => loadMcqs(true)}
                disabled={loadingTabs.mcqs}
                title="નવા 20 MCQ બનાવો"
                className="p-2 text-slate-500 hover:text-slate-900 border border-slate-200 rounded-lg hover:bg-slate-50 cursor-pointer disabled:opacity-50"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loadingTabs.mcqs ? 'animate-spin' : ''}`} />
              </button>
            )}
          </div>

          {mcqs.length === 0 && loadingTabs.mcqs && renderSkeleton('20 MCQ સમાંતર રીતે તૈયાર થઈ રહ્યા છે...')}

          {mcqs.length > 0 && (
            <>
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
                <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg">
                  {['બધા', 'મૂળભૂત', 'મધ્યમ', 'ઉપયોગ', 'અદ્યતન', 'ટ્રિકી'].map((d) => (
                    <button
                      key={d}
                      onClick={() => setMcqDifficultyFilter(d)}
                      className={`px-3 py-1 text-xs font-medium rounded-md cursor-pointer ${
                        mcqDifficultyFilter === d ? 'bg-white text-blue-950 shadow-sm' : 'text-slate-600'
                      }`}
                    >
                      {d}
                    </button>
                  ))}
                </div>
                {mcqSubmitted && (
                  <div className="text-sm font-bold text-blue-950 font-mono tabular-nums">
                    સ્કોર: {mcqs.filter((q, i) => mcqAnswers[i] === q.correctIndex).length} / {mcqs.length}
                  </div>
                )}
              </div>

              <div className="space-y-4">
                {filteredMcqs.map(({ q, index }) => {
                  const chosen = mcqAnswers[index];
                  const answered = chosen !== undefined;
                  const showResult = mcqSubmitted || answered;
                  const isCorrect = chosen === q.correctIndex;

                  return (
                    <div key={index} className="border border-slate-200 rounded-xl p-5 space-y-3">
                      <div className="text-xs text-slate-500">
                        પ્રશ્ન {index + 1} · {q.difficulty || 'પ્રેક્ટિસ'} · {q.sourceNote}
                      </div>
                      <p className="text-sm font-semibold text-slate-900 leading-relaxed">{q.question}</p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        {q.options.map((opt, oi) => {
                          let style = 'border-slate-200 bg-white hover:bg-slate-50 text-slate-800';
                          if (showResult && oi === q.correctIndex) {
                            style = 'border-emerald-500 bg-emerald-50 text-emerald-900 font-semibold';
                          } else if (chosen === oi && !isCorrect) {
                            style = 'border-rose-400 bg-rose-50 text-rose-900';
                          }
                          return (
                            <button
                              key={oi}
                              onClick={() => setMcqAnswers((prev) => ({ ...prev, [index]: oi }))}
                              className={`text-left px-3.5 py-2.5 text-sm rounded-lg border transition-colors cursor-pointer ${style}`}
                            >
                              <span className="font-mono text-xs mr-2">{String.fromCharCode(65 + oi)}.</span>
                              {opt}
                            </button>
                          );
                        })}
                      </div>
                      {showResult && (
                        <div className="pt-2 border-t border-slate-100 text-xs text-slate-700 leading-relaxed flex items-start gap-2">
                          {isCorrect ? (
                            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                          ) : (
                            <XCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                          )}
                          <div>
                            <span className="font-semibold text-slate-900">સમજૂતી: </span>
                            {q.explanation}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              <div className="flex justify-end">
                <button
                  onClick={submitMcqQuiz}
                  className="px-6 py-2.5 bg-slate-900 text-white text-sm font-semibold rounded-lg hover:bg-slate-800 cursor-pointer"
                >
                  સ્કોર સેવ કરો અને વિશ્લેષણ જુઓ
                </button>
              </div>
            </>
          )}
        </div>
      )}

      {/* TAB 7: EXAMINER'S NOTES */}
      {activeTab === 'examiner' && (
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold text-slate-900">પરીક્ષકની નોંધ (Examiner's Notes)</h2>
              <p className="text-xs text-slate-500">ટોચના 10 તથ્યો, ગૂંચવાતા ખ્યાલો, 5 અપેક્ષિત પ્રશ્નો (PYQ નથી), તારીખો અને સામાન્ય ભૂલો.</p>
            </div>
            {examinerNotes && (
              <button
                onClick={() => loadExaminerNotes(true)}
                disabled={loadingTabs.examiner}
                title="ફરીથી તૈયાર કરો"
                className="p-2 text-slate-500 hover:text-slate-900 border border-slate-200 rounded-lg hover:bg-slate-50 cursor-pointer disabled:opacity-50"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loadingTabs.examiner ? 'animate-spin' : ''}`} />
              </button>
            )}
          </div>

          {!examinerNotes && loadingTabs.examiner && renderSkeleton('પરીક્ષકની નોંધ તૈયાર થઈ રહી છે...')}

          {examinerNotes && (
            <div className="space-y-6">
              <div>
                <h3 className="text-base font-bold text-slate-900 mb-2">ટોચના 10 મહત્ત્વના તથ્યો</h3>
                <ol className="list-decimal pl-5 space-y-1.5 text-sm text-slate-700 leading-relaxed">
                  {examinerNotes.top10Facts.map((f, i) => <li key={i}>{f}</li>)}
                </ol>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div className="border border-slate-200 rounded-xl p-5">
                  <h3 className="text-sm font-bold text-slate-900 mb-3">5 વારંવાર ગૂંચવાતા ખ્યાલો</h3>
                  <ul className="space-y-3 text-sm text-slate-700">
                    {examinerNotes.confusedConcepts.map((c, i) => (
                      <li key={i}>
                        <div className="font-semibold text-blue-950">{c.pair}</div>
                        <div className="text-xs mt-0.5 leading-relaxed">{c.difference}</div>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="border border-slate-200 rounded-xl p-5">
                  <h3 className="text-sm font-bold text-slate-900 mb-3">5 અપેક્ષિત પ્રશ્નો (PYQ નથી)</h3>
                  <ul className="space-y-3 text-sm text-slate-700">
                    {examinerNotes.expectedQuestions.map((q, i) => (
                      <li key={i}>
                        <div className="font-semibold text-slate-900">{q.question}</div>
                        <div className="text-xs text-slate-500 mt-0.5">{q.marks} · {q.approach}</div>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div>
                  <h3 className="text-sm font-bold text-slate-900 mb-2">મહત્ત્વની તારીખો</h3>
                  <ul className="space-y-1.5 text-sm text-slate-700">
                    {examinerNotes.importantDates.map((d, i) => (
                      <li key={i}><span className="font-mono text-xs font-semibold text-blue-900 mr-2">{d.date}</span>{d.detail}</li>
                    ))}
                  </ul>
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900 mb-2">સામાન્ય પરીક્ષાકીય ભૂલો</h3>
                  <ul className="list-disc pl-5 space-y-1.5 text-sm text-slate-700">
                    {examinerNotes.commonMistakes.map((m, i) => <li key={i}>{m}</li>)}
                  </ul>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
