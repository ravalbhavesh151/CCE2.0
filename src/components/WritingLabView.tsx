import { BookOpen, Loader2, PenTool, Sparkles } from 'lucide-react';
import { useState } from 'react';
import { WRITING_FORMATS } from '../data/syllabus.ts';
import type { DescriptiveRecord, WritingFormat } from '../types.ts';

interface WritingLabViewProps {
  history: DescriptiveRecord[];
  onSaveEvaluation: (record: Omit<DescriptiveRecord, 'createdAtIso'>) => void;
}

interface EvaluationResult {
  estimatedScore: number;
  rubricBreakdown: Array<{ criterion: string; score: number; maxScore: number; comment: string }>;
  strengths: string[];
  grammarSpellingErrors: string[];
  factualAndContentNotes: string[];
  improvementSuggestions: string[];
  improvedVersion: string;
  feedbackSummary: string;
}

export function WritingLabView({ history, onSaveEvaluation }: WritingLabViewProps) {
  const [bannerFailed, setBannerFailed] = useState(false);
  const [selected, setSelected] = useState<WritingFormat>(WRITING_FORMATS[0]);
  const [promptText, setPromptText] = useState(WRITING_FORMATS[0].defaultPrompt);
  const [answerText, setAnswerText] = useState('');
  const [loading, setLoading] = useState<'model' | 'eval' | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [modelData, setModelData] = useState<{
    formatGuide: string;
    structurePoints: string[];
    modelAnswer: string;
    tips: string[];
  } | null>(null);
  const [evaluation, setEvaluation] = useState<EvaluationResult | null>(null);

  const wordCount = answerText.trim() ? answerText.trim().split(/\s+/).length : 0;

  const chooseFormat = (fmt: WritingFormat) => {
    setSelected(fmt);
    setPromptText(fmt.defaultPrompt);
    setAnswerText('');
    setModelData(null);
    setEvaluation(null);
    setError(null);
  };

  const fetchModelAnswer = async () => {
    setLoading('model');
    setError(null);
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 45000);
    try {
      const resp = await fetch('/api/ai/evaluate-writing', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: 'model',
          paperType: selected.paperType,
          formatName: selected.title,
          prompt: promptText,
          wordLimit: selected.wordLimit,
          maxMarks: selected.marks,
        }),
        signal: controller.signal,
      });
      const data = await resp.json();
      if (!resp.ok) {
        setError(data?.error || 'આદર્શ જવાબ મળ્યો નથી.');
        return;
      }
      setModelData(data);
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        setError('સમય મર્યાદા પૂર્ણ થઈ (45 સેકન્ડ). કૃપા કરીને ફરી પ્રયાસ કરો.');
      } else {
        setError('સર્વર સાથે સંપર્ક થઈ શક્યો નથી.');
      }
    } finally {
      window.clearTimeout(timer);
      setLoading(null);
    }
  };

  const evaluateAnswer = async () => {
    if (!answerText.trim()) return;
    setLoading('eval');
    setError(null);
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 45000);
    try {
      const resp = await fetch('/api/ai/evaluate-writing', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: 'evaluate',
          paperType: selected.paperType,
          formatName: selected.title,
          prompt: promptText,
          answerText,
          wordCount,
          wordLimit: selected.wordLimit,
          maxMarks: selected.marks,
        }),
        signal: controller.signal,
      });
      const data = await resp.json();
      if (!resp.ok) {
        setError(data?.error || 'મૂલ્યાંકન કરવામાં ખામી આવી.');
        return;
      }
      setEvaluation(data as EvaluationResult);
      onSaveEvaluation({
        id: `desc-${Date.now()}`,
        paperType: selected.paperType,
        formatName: selected.title,
        prompt: promptText,
        answerText,
        wordCount: Math.max(1, wordCount),
        maxMarks: selected.marks,
        estimatedScore: Math.min(selected.marks, Math.max(0, Number(data.estimatedScore || 0))),
        feedbackSummary: String(data.feedbackSummary || 'મૂલ્યાંકન પૂર્ણ.'),
      });
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        setError('સમય મર્યાદા પૂર્ણ થઈ (45 સેકન્ડ). કૃપા કરીને ફરી પ્રયાસ કરો.');
      } else {
        setError('સર્વર સાથે સંપર્ક થઈ શક્યો નથી.');
      }
    } finally {
      window.clearTimeout(timer);
      setLoading(null);
    }
  };

  return (
    <div className="space-y-8">
      <div className="relative overflow-hidden rounded-2xl border border-slate-200 bg-slate-900 min-h-[190px] flex items-center">
        {!bannerFailed ? (
          <img
            src="/src/assets/images/banner_mains_writing_1797921727929.jpg"
            alt="મુખ્ય પરીક્ષા વર્ણનાત્મક લેખન"
            referrerPolicy="no-referrer"
            onError={() => setBannerFailed(true)}
            className="absolute inset-0 w-full h-full object-cover opacity-50"
          />
        ) : (
          <div className="absolute inset-0 bg-gradient-to-r from-slate-900 to-blue-950" />
        )}
        <div className="absolute inset-0 bg-gradient-to-r from-slate-950/92 via-slate-900/75 to-transparent" />
        <div className="relative z-10 p-6 sm:p-8 max-w-2xl">
          <p className="text-xs font-medium text-amber-300 mb-2">
            Group-A Paper I (ગુજરાતી) · Paper II (English) · Ethics Case Studies (7C)
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold text-white mb-2">વર્ણનાત્મક લેખન પ્રેક્ટિસ લેબ</h1>
          <p className="text-sm text-slate-200">
            વ્યાકરણ, જોડણી, માળખું, વિષયવસ્તુ અને શબ્દમર્યાદા પર આધારિત ઊંડાણપૂર્વક AI મૂલ્યાંકન.
            નોંધ: AI ગુણ ફક્ત પ્રેક્ટિસ અંદાજ છે, સત્તાવાર પરીક્ષક ગુણ નથી.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Format Sidebar */}
        <aside className="lg:col-span-3 space-y-4">
          <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-1">
            <div className="text-xs font-bold text-slate-500 px-2 pb-2">લેખન પ્રકાર પસંદ કરો</div>
            {WRITING_FORMATS.map((fmt) => (
              <button
                key={fmt.id}
                onClick={() => chooseFormat(fmt)}
                className={`w-full text-left px-3 py-2.5 rounded-lg text-xs transition-colors cursor-pointer ${
                  selected.id === fmt.id
                    ? 'bg-blue-900 text-white font-semibold'
                    : 'text-slate-700 hover:bg-slate-100'
                }`}
              >
                <div>{fmt.title}</div>
                <div className={`text-[11px] mt-0.5 tabular-nums ${selected.id === fmt.id ? 'text-blue-100' : 'text-slate-500'}`}>
                  {fmt.marks} ગુણ · {fmt.wordLimit} શબ્દ
                </div>
              </button>
            ))}
          </div>

          {history.length > 0 && (
            <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-2">
              <div className="text-xs font-bold text-slate-900">તાજેતરનાં મૂલ્યાંકન</div>
              <ul className="divide-y divide-slate-100">
                {history.slice(0, 4).map((h) => (
                  <li key={h.id} className="py-2 text-xs flex justify-between gap-2">
                    <span className="truncate text-slate-700">{h.formatName}</span>
                    <span className="font-mono font-semibold text-blue-900 tabular-nums shrink-0">
                      {h.estimatedScore}/{h.maxMarks}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </aside>

        {/* Main Editor */}
        <div className="lg:col-span-9 space-y-5">
          {error && <div className="bg-rose-50 border border-rose-200 text-rose-800 text-sm rounded-xl p-4">{error}</div>}

          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="text-xs text-slate-500">
                  {selected.englishLabel} · મહત્તમ {selected.marks} ગુણ · લક્ષ્ય શબ્દમર્યાદા: {selected.wordLimit}
                </div>
                <h2 className="text-xl font-bold text-slate-900 mt-0.5">{selected.title}</h2>
              </div>
              <button
                onClick={fetchModelAnswer}
                disabled={loading === 'model'}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold border border-slate-200 text-slate-800 rounded-lg hover:bg-slate-50 cursor-pointer disabled:opacity-60"
              >
                {loading === 'model' ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <BookOpen className="w-3.5 h-3.5" />}
                આદર્શ જવાબ અને માળખું જુઓ
              </button>
            </div>

            <div className="bg-slate-50 border border-slate-200 rounded-lg p-3.5 text-xs text-slate-700 leading-relaxed">
              <strong className="text-slate-900">માળખું / માર્ગદર્શન: </strong>
              {selected.formatGuide}
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">પ્રશ્ન / વિષય (તમે બદલી શકો છો)</label>
              <textarea
                value={promptText}
                onChange={(e) => setPromptText(e.target.value)}
                rows={2}
                className="w-full p-3 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-semibold text-slate-700 flex items-center gap-1.5">
                  <PenTool className="w-3.5 h-3.5" />
                  તમારો જવાબ અહીં લખો
                </label>
                <span className="text-xs font-mono text-slate-600 tabular-nums">
                  શબ્દ સંખ્યા: <strong>{wordCount}</strong> (લક્ષ્ય: {selected.wordLimit})
                </span>
              </div>
              <textarea
                value={answerText}
                onChange={(e) => setAnswerText(e.target.value)}
                rows={9}
                placeholder={
                  selected.paperType === 'ENGLISH_P2'
                    ? 'Write your formal English response here...'
                    : 'તમારો સંપૂર્ણ વર્ણનાત્મક જવાબ અહીં શુદ્ધ ગુજરાતીમાં લખો...'
                }
                className="w-full p-4 text-sm leading-relaxed border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-600/20"
              />
            </div>

            <button
              onClick={evaluateAnswer}
              disabled={loading === 'eval' || !answerText.trim()}
              className="inline-flex items-center gap-2 px-6 py-2.5 bg-blue-900 text-white text-sm font-semibold rounded-lg hover:bg-blue-800 cursor-pointer disabled:opacity-50"
            >
              {loading === 'eval' ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
              {loading === 'eval' ? 'મૂલ્યાંકન થઈ રહ્યું છે...' : 'AI મૂલ્યાંકન મેળવો'}
            </button>
          </div>

          {modelData && (
            <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
              <h3 className="text-base font-bold text-blue-950">આદર્શ જવાબ અને લેખન માર્ગદર્શન</h3>
              <p className="text-xs text-slate-600 leading-relaxed">{modelData.formatGuide}</p>
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-5 text-sm text-slate-800 leading-relaxed whitespace-pre-wrap">
                {modelData.modelAnswer}
              </div>
              <ul className="list-disc pl-5 text-xs text-slate-700 space-y-1">
                {modelData.tips.map((t, i) => <li key={i}>{t}</li>)}
              </ul>
            </div>
          )}

          {evaluation && (
            <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-4">
                <div>
                  <h3 className="text-lg font-bold text-slate-900">મૂલ્યાંકન અહેવાલ</h3>
                  <p className="text-xs text-amber-800 mt-0.5">
                    પ્રેક્ટિસ અંદાજિત ગુણ — આ સત્તાવાર પરીક્ષક ગુણ નથી.
                  </p>
                </div>
                <div className="text-2xl font-mono font-bold text-blue-950 tabular-nums">
                  {evaluation.estimatedScore} / {selected.marks}
                </div>
              </div>

              <p className="text-sm text-slate-800 leading-relaxed">{evaluation.feedbackSummary}</p>

              <div className="overflow-x-auto border border-slate-200 rounded-xl">
                <table className="w-full text-sm text-left">
                  <thead className="bg-slate-50 text-xs text-slate-600 border-b border-slate-200">
                    <tr>
                      <th className="px-4 py-2.5">માપદંડ</th>
                      <th className="px-4 py-2.5 text-right">ગુણ</th>
                      <th className="px-4 py-2.5">ટિપ્પણી</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {evaluation.rubricBreakdown.map((r, i) => (
                      <tr key={i}>
                        <td className="px-4 py-2.5 font-medium text-slate-900">{r.criterion}</td>
                        <td className="px-4 py-2.5 text-right font-mono tabular-nums">{r.score}/{r.maxScore}</td>
                        <td className="px-4 py-2.5 text-xs text-slate-700">{r.comment}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4 space-y-1.5">
                  <div className="font-bold text-emerald-900">સારા પાસાં</div>
                  <ul className="list-disc pl-4 space-y-1 text-emerald-900">
                    {evaluation.strengths.map((s, i) => <li key={i}>{s}</li>)}
                  </ul>
                </div>
                <div className="bg-rose-50 border border-rose-200 rounded-xl p-4 space-y-1.5">
                  <div className="font-bold text-rose-900">વ્યાકરણ અને જોડણી સુધારા</div>
                  <ul className="list-disc pl-4 space-y-1 text-rose-900">
                    {evaluation.grammarSpellingErrors.map((s, i) => <li key={i}>{s}</li>)}
                  </ul>
                </div>
              </div>

              <div>
                <h4 className="text-sm font-bold text-slate-900 mb-2">સુધારેલું આદર્શ સંસ્કરણ</h4>
                <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 text-sm text-slate-800 leading-relaxed whitespace-pre-wrap">
                  {evaluation.improvedVersion}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
