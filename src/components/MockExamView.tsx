import { CheckCircle2, Clock, Flag, Loader2, Play, RotateCcw } from 'lucide-react';
import { useEffect, useState } from 'react';
import { PRELIMS_DISTRIBUTION, SYLLABUS_SECTIONS } from '../data/syllabus.ts';
import type { McqQuestion, MockExamResult } from '../types.ts';

interface MockExamViewProps {
  history: MockExamResult[];
  onSaveResult: (result: Omit<MockExamResult, 'createdAtIso'>) => void;
}

const GS_SECTIONS = SYLLABUS_SECTIONS.filter((s) => s.id.startsWith('gs-'));

export function MockExamView({ history, onSaveResult }: MockExamViewProps) {
  const [bannerFailed, setBannerFailed] = useState(false);
  const [category, setCategory] = useState<'CBRT' | 'GS'>('CBRT');
  const [subject, setSubject] = useState(`${PRELIMS_DISTRIBUTION[0].labelGu} (${PRELIMS_DISTRIBUTION[0].subject})`);
  const [durationMin, setDurationMin] = useState(20);
  const [questionCount, setQuestionCount] = useState(10);
  const [negativeMark, setNegativeMark] = useState(0);

  const [questions, setQuestions] = useState<McqQuestion[]>([]);
  const [phase, setPhase] = useState<'setup' | 'active' | 'result'>('setup');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [currentIdx, setCurrentIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [reviewed, setReviewed] = useState<Record<number, boolean>>({});
  const [secondsLeft, setSecondsLeft] = useState(0);

  useEffect(() => {
    if (phase !== 'active') return;
    if (secondsLeft <= 0) {
      finishExam();
      return;
    }
    const timer = setInterval(() => {
      setSecondsLeft((prev) => prev - 1);
    }, 1000);
    return () => clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, secondsLeft]);

  const startMock = async () => {
    setLoading(true);
    setError(null);
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 45000);
    try {
      const resp = await fetch('/api/ai/mock-questions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          examType: category === 'CBRT' ? 'Preliminary CBRT' : 'Preliminary General Studies (GS)',
          subjectLabel: subject,
          count: questionCount,
        }),
        signal: controller.signal,
      });
      const data = await resp.json();
      if (!resp.ok || !data?.questions?.length) {
        setError(data?.error || 'પ્રશ્નો તૈયાર કરવામાં ખામી આવી.');
        return;
      }
      setQuestions(data.questions);
      setAnswers({});
      setReviewed({});
      setCurrentIdx(0);
      setSecondsLeft(durationMin * 60);
      setPhase('active');
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        setError('સમય મર્યાદા પૂર્ણ થઈ (45 સેકન્ડ). કૃપા કરીને ફરી પ્રયાસ કરો.');
      } else {
        setError('સર્વર સાથે સંપર્ક થઈ શક્યો નથી.');
      }
    } finally {
      window.clearTimeout(timer);
      setLoading(false);
    }
  };

  const finishExam = () => {
    if (phase !== 'active') return;
    setPhase('result');
    let correct = 0;
    let wrong = 0;
    questions.forEach((q, i) => {
      if (answers[i] === undefined) return;
      if (answers[i] === q.correctIndex) correct++;
      else wrong++;
    });
    const obtained = Number((correct - wrong * negativeMark).toFixed(2));
    onSaveResult({
      id: `mock-${Date.now()}`,
      examStage: 'PRELIMS',
      title: `${category === 'CBRT' ? 'પ્રિલિમ્સ CBRT' : 'પ્રિલિમ્સ GS'} — ${subject}`,
      totalMarks: questions.length,
      obtainedMarks: obtained,
      totalQuestions: questions.length,
      attemptedQuestions: correct + wrong,
      durationMinutes: durationMin,
      negativeMarking: negativeMark,
    });
  };

  const formatTimer = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  if (phase === 'active' && questions[currentIdx]) {
    const q = questions[currentIdx];
    return (
      <div className="space-y-5">
        <div className="bg-white border border-slate-200 rounded-xl px-6 py-4 flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="text-xs text-slate-500">
              {category === 'CBRT' ? 'પ્રિલિમ્સ CBRT સિમ્યુલેટર' : 'પ્રિલિમ્સ GS સિમ્યુલેટર'} · {subject}
            </div>
            <h1 className="text-base font-bold text-slate-900">
              પ્રશ્ન {currentIdx + 1} / {questions.length}
            </h1>
          </div>

          <div className="flex items-center gap-4">
            <div className="inline-flex items-center gap-2 font-mono text-base font-bold text-blue-950 bg-blue-50 px-3.5 py-1.5 rounded-lg tabular-nums">
              <Clock className="w-4 h-4 text-blue-900" />
              {formatTimer(secondsLeft)}
            </div>
            <button
              onClick={finishExam}
              className="px-4 py-2 bg-rose-700 text-white text-xs font-semibold rounded-lg hover:bg-rose-800 cursor-pointer"
            >
              પરીક્ષા સબમિટ કરો
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-5">
          {/* Question Card */}
          <div className="lg:col-span-3 bg-white border border-slate-200 rounded-xl p-6 space-y-5">
            <p className="text-base font-semibold text-slate-900 leading-relaxed">{q.question}</p>
            <div className="space-y-2.5">
              {q.options.map((opt, oi) => {
                const selected = answers[currentIdx] === oi;
                return (
                  <button
                    key={oi}
                    onClick={() => setAnswers((prev) => ({ ...prev, [currentIdx]: oi }))}
                    className={`w-full text-left px-4 py-3 text-sm rounded-xl border transition-colors cursor-pointer ${
                      selected
                        ? 'border-blue-900 bg-blue-50 text-blue-950 font-semibold'
                        : 'border-slate-200 hover:bg-slate-50 text-slate-800'
                    }`}
                  >
                    <span className="font-mono text-xs mr-2.5">{String.fromCharCode(65 + oi)}.</span>
                    {opt}
                  </button>
                );
              })}
            </div>

            <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap gap-2">
                <button
                  onClick={() => setReviewed((prev) => ({ ...prev, [currentIdx]: !prev[currentIdx] }))}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg border cursor-pointer ${
                    reviewed[currentIdx]
                      ? 'bg-amber-50 border-amber-300 text-amber-900'
                      : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <Flag className="w-3.5 h-3.5" />
                  {reviewed[currentIdx] ? 'રિવ્યુ માટે ચિહ્નિત' : 'રિવ્યુ માટે માર્ક કરો'}
                </button>
                <button
                  onClick={() =>
                    setAnswers((prev) => {
                      const next = { ...prev };
                      delete next[currentIdx];
                      return next;
                    })
                  }
                  className="px-3.5 py-2 text-xs font-semibold rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  જવાબ સાફ કરો
                </button>
              </div>

              <div className="flex gap-2">
                <button
                  disabled={currentIdx === 0}
                  onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
                  className="px-4 py-2 text-xs font-semibold rounded-lg border border-slate-200 text-slate-700 disabled:opacity-40 cursor-pointer"
                >
                  પાછળ
                </button>
                <button
                  disabled={currentIdx === questions.length - 1}
                  onClick={() => setCurrentIdx((i) => Math.min(questions.length - 1, i + 1))}
                  className="px-4 py-2 text-xs font-semibold rounded-lg bg-blue-900 text-white hover:bg-blue-800 disabled:opacity-40 cursor-pointer"
                >
                  આગળ
                </button>
              </div>
            </div>
          </div>

          {/* Question Palette */}
          <aside className="bg-white border border-slate-200 rounded-xl p-5 space-y-4 h-fit">
            <div className="text-sm font-bold text-slate-900">પ્રશ્ન પેલેટ</div>
            <div className="grid grid-cols-5 gap-2">
              {questions.map((_, i) => {
                const isAns = answers[i] !== undefined;
                const isRev = !!reviewed[i];
                const isCur = currentIdx === i;
                let cls = 'bg-slate-100 text-slate-700 border-slate-200';
                if (isRev) cls = 'bg-amber-100 text-amber-900 border-amber-300';
                else if (isAns) cls = 'bg-emerald-100 text-emerald-900 border-emerald-300';
                return (
                  <button
                    key={i}
                    onClick={() => setCurrentIdx(i)}
                    className={`h-9 rounded-lg border font-mono text-xs font-semibold cursor-pointer ${cls} ${
                      isCur ? 'ring-2 ring-blue-900' : ''
                    }`}
                  >
                    {i + 1}
                  </button>
                );
              })}
            </div>
            <div className="text-[11px] text-slate-600 space-y-1 pt-2 border-t border-slate-100">
              <div>લીલું: જવાબ આપેલ ({Object.keys(answers).length})</div>
              <div>પીળું: રિવ્યુ માટે ({Object.values(reviewed).filter(Boolean).length})</div>
              <div>રાખોડી: બાકી ({questions.length - Object.keys(answers).length})</div>
            </div>
          </aside>
        </div>
      </div>
    );
  }

  if (phase === 'result') {
    const correct = questions.filter((q, i) => answers[i] === q.correctIndex).length;
    const wrong = questions.filter((q, i) => answers[i] !== undefined && answers[i] !== q.correctIndex).length;
    const net = Number((correct - wrong * negativeMark).toFixed(2));
    return (
      <div className="space-y-6">
        <div className="bg-white border border-slate-200 rounded-xl p-8 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
                <CheckCircle2 className="w-6 h-6 text-emerald-600" />
                મોક ટેસ્ટ પરિણામ વિશ્લેષણ
              </h1>
              <p className="text-sm text-slate-500 mt-1">{subject} · નેગેટિવ માર્કિંગ: {negativeMark}</p>
            </div>
            <button
              onClick={() => setPhase('setup')}
              className="inline-flex items-center gap-2 px-4 py-2.5 bg-blue-900 text-white text-sm font-semibold rounded-lg hover:bg-blue-800 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              નવો ટેસ્ટ શરૂ કરો
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-2">
            <div className="bg-blue-50 rounded-xl p-4">
              <div className="text-xs text-blue-900">કુલ ગુણ</div>
              <div className="text-2xl font-mono font-bold text-blue-950 tabular-nums">{net} / {questions.length}</div>
            </div>
            <div className="bg-emerald-50 rounded-xl p-4">
              <div className="text-xs text-emerald-800">સાચા જવાબ</div>
              <div className="text-2xl font-mono font-bold text-emerald-900 tabular-nums">{correct}</div>
            </div>
            <div className="bg-rose-50 rounded-xl p-4">
              <div className="text-xs text-rose-800">ખોટા જવાબ</div>
              <div className="text-2xl font-mono font-bold text-rose-900 tabular-nums">{wrong}</div>
            </div>
            <div className="bg-slate-100 rounded-xl p-4">
              <div className="text-xs text-slate-600">છોડેલા પ્રશ્નો</div>
              <div className="text-2xl font-mono font-bold text-slate-900 tabular-nums">
                {questions.length - correct - wrong}
              </div>
            </div>
          </div>

          <div className="divide-y divide-slate-100 pt-4">
            {questions.map((q, i) => (
              <div key={i} className="py-4 space-y-1.5">
                <div className="text-sm font-semibold text-slate-900">
                  {i + 1}. {q.question}
                </div>
                <div className="text-xs text-slate-700">
                  સાચો જવાબ: <span className="font-semibold text-emerald-800">{q.options[q.correctIndex]}</span>
                  {answers[i] !== undefined && answers[i] !== q.correctIndex && (
                    <span className="text-rose-700 ml-3">તમારો જવાબ: {q.options[answers[i]]}</span>
                  )}
                </div>
                <p className="text-xs text-slate-600">{q.explanation}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Banner */}
      <div className="relative overflow-hidden rounded-2xl border border-slate-200 bg-slate-900 min-h-[190px] flex items-center">
        {!bannerFailed ? (
          <img
            src="/src/assets/images/banner_prelims_study_1797921727304.jpg"
            alt="CBRT મોક ટેસ્ટ તૈયારી"
            referrerPolicy="no-referrer"
            onError={() => setBannerFailed(true)}
            className="absolute inset-0 w-full h-full object-cover opacity-45"
          />
        ) : (
          <div className="absolute inset-0 bg-gradient-to-r from-slate-900 to-blue-950" />
        )}
        <div className="absolute inset-0 bg-gradient-to-r from-slate-950/90 via-slate-900/75 to-transparent" />
        <div className="relative z-10 p-6 sm:p-8 max-w-2xl">
          <p className="text-xs font-medium text-amber-300 mb-2">પ્રિલિમ્સ CBRT (4 વિષયો) અને GS (8 વિભાગો) સિમ્યુલેટર</p>
          <h1 className="text-2xl sm:text-3xl font-bold text-white mb-2">પ્રિલિમ્સ મોક ટેસ્ટ સેન્ટર</h1>
          <p className="text-sm text-slate-200">
            સમય, પ્રશ્ન સંખ્યા અને નેગેટિવ માર્કિંગ સંપૂર્ણ કસ્ટમાઇઝેબલ છે (સત્તાવાર નોટિફિકેશન સિવાય કોઈ નિયમ કલ્પિત કરાતો નથી).
          </p>
        </div>
      </div>

      {error && <div className="bg-rose-50 border border-rose-200 text-rose-800 text-sm rounded-xl p-4">{error}</div>}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white border border-slate-200 rounded-xl p-6 space-y-5">
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg w-fit">
            <button
              onClick={() => {
                setCategory('CBRT');
                setSubject(`${PRELIMS_DISTRIBUTION[0].labelGu} (${PRELIMS_DISTRIBUTION[0].subject})`);
              }}
              className={`px-4 py-2 text-xs font-semibold rounded-md cursor-pointer ${
                category === 'CBRT' ? 'bg-white text-blue-950 shadow-sm' : 'text-slate-600'
              }`}
            >
              CBRT વિષયો (4 · 100 ગુણ)
            </button>
            <button
              onClick={() => {
                setCategory('GS');
                setSubject(`${GS_SECTIONS[0].code} — ${GS_SECTIONS[0].title}`);
              }}
              className={`px-4 py-2 text-xs font-semibold rounded-md cursor-pointer ${
                category === 'GS' ? 'bg-white text-blue-950 shadow-sm' : 'text-slate-600'
              }`}
            >
              સામાન્ય અભ્યાસ GS (8 વિભાગો)
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">વિષય પસંદ કરો</label>
              <select
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                className="w-full px-3 py-2.5 text-sm border border-slate-200 rounded-lg bg-white"
              >
                {category === 'CBRT'
                  ? PRELIMS_DISTRIBUTION.map((p) => (
                      <option key={p.subject} value={`${p.labelGu} (${p.subject})`}>
                        {p.labelGu} ({p.subject}) — {p.marks} ગુણ
                      </option>
                    ))
                  : GS_SECTIONS.map((sec) => (
                      <option key={sec.id} value={`${sec.code} — ${sec.title}`}>
                        {sec.code}: {sec.title} ({sec.topics.length} મુદ્દા)
                      </option>
                    ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">પ્રશ્નોની સંખ્યા (5–20)</label>
              <select
                value={questionCount}
                onChange={(e) => setQuestionCount(Number(e.target.value))}
                className="w-full px-3 py-2.5 text-sm border border-slate-200 rounded-lg bg-white font-mono"
              >
                <option value={5}>5 પ્રશ્નો (ઝડપી)</option>
                <option value={10}>10 પ્રશ્નો</option>
                <option value={15}>15 પ્રશ્નો</option>
                <option value={20}>20 પ્રશ્નો</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">સમય મર્યાદા (મિનિટ)</label>
              <input
                type="number"
                min={5}
                max={180}
                value={durationMin}
                onChange={(e) => setDurationMin(Math.max(5, Math.min(180, Number(e.target.value))))}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg font-mono tabular-nums"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">નેગેટિવ માર્કિંગ (કન્ફિગરેબલ)</label>
              <select
                value={negativeMark}
                onChange={(e) => setNegativeMark(Number(e.target.value))}
                className="w-full px-3 py-2.5 text-sm border border-slate-200 rounded-lg bg-white font-mono"
              >
                <option value={0}>0 (નહીં)</option>
                <option value={0.25}>0.25</option>
                <option value={0.33}>0.33</option>
              </select>
            </div>
          </div>

          <button
            onClick={startMock}
            disabled={loading}
            className="inline-flex items-center gap-2 px-6 py-3 bg-blue-900 text-white text-sm font-semibold rounded-lg hover:bg-blue-800 cursor-pointer disabled:opacity-60"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Play className="w-4 h-4" />}
            {loading ? 'પ્રશ્નપત્ર તૈયાર થઈ રહ્યું છે...' : 'મોક ટેસ્ટ શરૂ કરો'}
          </button>
        </div>

        {/* History */}
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-3 h-fit">
          <h2 className="text-base font-bold text-slate-900">અગાઉના મોક ટેસ્ટ</h2>
          {history.length === 0 ? (
            <p className="text-sm text-slate-500">હજુ સુધી કોઈ મોક ટેસ્ટ આપવામાં આવ્યો નથી.</p>
          ) : (
            <ul className="divide-y divide-slate-100">
              {history.slice(0, 6).map((h) => (
                <li key={h.id} className="py-2.5 flex items-center justify-between gap-2 text-xs">
                  <div className="min-w-0">
                    <div className="font-semibold text-slate-800 truncate">{h.title}</div>
                    <div className="text-slate-500">{h.durationMinutes} મિનિટ</div>
                  </div>
                  <span className="font-mono font-bold text-blue-900 tabular-nums shrink-0">
                    {h.obtainedMarks}/{h.totalMarks}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
