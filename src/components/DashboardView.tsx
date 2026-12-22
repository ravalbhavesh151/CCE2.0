import {
  ArrowRight,
  Bookmark,
  BookOpen,
  Calendar,
  ExternalLink,
  GraduationCap,
} from 'lucide-react';
import { useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { getMasteryBand, MASTERY_BANDS, WEBSANKUL_CHANNEL_URL } from '../data/sources.ts';
import { ALL_TOPICS, PRELIMS_DISTRIBUTION, SYLLABUS_SECTIONS } from '../data/syllabus.ts';
import type {
  BookmarkRecord,
  MockExamResult,
  NavView,
  TopicProgressRecord,
  UserProfile,
} from '../types.ts';

interface DashboardViewProps {
  profile: UserProfile;
  progressMap: Record<string, TopicProgressRecord>;
  bookmarks: BookmarkRecord[];
  mockExams: MockExamResult[];
  onNavigate: (view: NavView, sectionId?: string) => void;
  onOpenTopic: (topicId: string) => void;
  isSignedIn: boolean;
}

export function DashboardView({
  profile,
  progressMap,
  bookmarks,
  mockExams,
  onNavigate,
  onOpenTopic,
  isSignedIn,
}: DashboardViewProps) {
  const [heroImgFailed, setHeroImgFailed] = useState(false);

  const progressValues = Object.values(progressMap);
  const totalAttempted = progressValues.reduce((acc, r) => acc + r.mcqsAttempted, 0);
  const totalCorrect = progressValues.reduce((acc, r) => acc + r.mcqsCorrect, 0);
  const overallAccuracy = totalAttempted > 0 ? Math.round((totalCorrect / totalAttempted) * 100) : 0;
  const masteredTopics = progressValues.filter((r) => r.mcqsAttempted >= 5 && r.accuracyPercent >= 75).length;
  const startedTopics = progressValues.filter((r) => r.lessonsRead > 0 || r.mcqsAttempted > 0).length;
  const totalStudyMinutes = progressValues.reduce((acc, r) => acc + r.studyMinutes, 0);
  const overallMasteryPct = Math.round((masteredTopics / Math.max(1, ALL_TOPICS.length)) * 100);

  const gsSections = SYLLABUS_SECTIONS.filter((s) => s.id.startsWith('gs-'));

  const chartData = gsSections.map((sec) => {
    const records = sec.topics.map((t) => progressMap[t.id]).filter(Boolean);
    const attempted = records.reduce((a, b) => a + b.mcqsAttempted, 0);
    const correct = records.reduce((a, b) => a + b.mcqsCorrect, 0);
    const accuracy = attempted > 0 ? Math.round((correct / attempted) * 100) : 0;
    const readCount = records.filter((r) => r.lessonsRead > 0).length;
    const completion = Math.round((readCount / Math.max(1, sec.topics.length)) * 100);
    return {
      name: sec.code,
      fullTitle: sec.title,
      અભ્યાસ: completion,
      ચોકસાઈ: accuracy,
    };
  });

  const testedTopics = progressValues
    .filter((r) => r.mcqsAttempted > 0)
    .sort((a, b) => a.accuracyPercent - b.accuracyPercent);

  return (
    <div className="space-y-10">
      {/* HERO SECTION */}
      <section className="relative overflow-hidden rounded-2xl border border-slate-200 bg-blue-950 min-h-[270px] flex items-stretch">
        {!heroImgFailed ? (
          <img
            src="/src/assets/images/hero_gujarat_heritage_1797921727706.jpg"
            alt="ગુજરાત રાણીની વાવ સ્થાપત્ય વારસો"
            referrerPolicy="no-referrer"
            onError={() => setHeroImgFailed(true)}
            className="absolute inset-0 w-full h-full object-cover object-center opacity-55"
          />
        ) : (
          <div className="absolute inset-0 bg-gradient-to-br from-blue-950 via-slate-900 to-indigo-950" />
        )}
        <div className="absolute inset-0 bg-gradient-to-r from-slate-950/92 via-blue-950/78 to-slate-950/35" />

        <div className="relative z-10 flex flex-col justify-between p-6 sm:p-10 max-w-3xl">
          <div>
            <p className="text-xs font-medium tracking-wide text-amber-300 mb-3">
              ગુજરાત CCE 2.0 · પ્રારંભિક પરીક્ષા (Prelims) વિશેષ · NCERT અને GCERT આધારિત
            </p>
            <h1 className="text-2xl sm:text-4xl font-bold text-white leading-tight tracking-tight mb-4">
              પ્રિલિમ્સ માટે સંપૂર્ણ GS (8 વિભાગો) અને CBRT તૈયારી
            </h1>
            <p className="text-sm sm:text-base text-slate-200 leading-relaxed max-w-2xl mb-6">
              ઇતિહાસ, સાંસ્કૃતિક વારસો, ભૂગોળ, વિજ્ઞાન-ટેકનોલોજી, સાંપ્રત પ્રવાહો, બંધારણ, જાહેર વહીવટ-નીતિશાસ્ત્ર
              અને અર્થતંત્ર સહિત CBRT ના ચારેય વિષયો માટે ફેનમેન AI પ્રોફેસર, માઇન્ડ મેપ, One-Page નોટ્સ, 20 MCQ અને WebSankul YouTube લિંક્સ.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              onClick={() => onNavigate('syllabus')}
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-white text-blue-950 text-sm font-semibold rounded-lg hover:bg-blue-50 transition-colors cursor-pointer"
            >
              તમામ પ્રિલિમ્સ વિષયો ખોલો
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              onClick={() => onNavigate('mocks')}
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-white/10 text-white border border-white/25 text-sm font-semibold rounded-lg hover:bg-white/20 transition-colors cursor-pointer"
            >
              પ્રિલિમ્સ CBRT મોક ટેસ્ટ
            </button>
            <button
              onClick={() => onNavigate('planner')}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-slate-200 text-sm font-medium hover:text-white transition-colors cursor-pointer"
            >
              <Calendar className="w-4 h-4" />
              સ્ટડી પ્લાનર
            </button>
          </div>
        </div>
      </section>

      {/* FULL-WIDTH 4-COLUMN KPI STRIP */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="text-xs font-medium text-slate-500 mb-1">પ્રિલિમ્સ વિષયો</div>
          <div className="text-2xl font-bold text-slate-900 tabular-nums font-mono">
            {startedTopics} / {ALL_TOPICS.length}
          </div>
          <div className="text-xs text-slate-500 mt-1">
            નિપુણતા (≥75% ટેસ્ટ): <span className="tabular-nums font-semibold text-slate-700">{overallMasteryPct}%</span>
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="text-xs font-medium text-slate-500 mb-1">MCQ પ્રેક્ટિસ ચોકસાઈ</div>
          <div className="text-2xl font-bold text-blue-900 tabular-nums font-mono">{overallAccuracy}%</div>
          <div className="text-xs text-slate-500 mt-1 tabular-nums">
            પ્રયાસ: {totalAttempted} · સાચા: {totalCorrect}
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="text-xs font-medium text-slate-500 mb-1">પૂર્ણ મોક ટેસ્ટ</div>
          <div className="text-2xl font-bold text-slate-900 tabular-nums font-mono">
            {mockExams.length}
          </div>
          <div className="text-xs text-slate-500 mt-1">CBRT 100 ગુણ અને GS પ્રેક્ટિસ</div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="text-xs font-medium text-slate-500 mb-1">દૈનિક લક્ષ્યાંક · અભ્યાસ સમય</div>
          <div className="text-2xl font-bold text-amber-700 tabular-nums font-mono">
            {profile.dailyHours} કલાક
          </div>
          <div className="text-xs text-slate-500 mt-1 tabular-nums">
            નોંધાયેલ: {totalStudyMinutes} મિનિટ · {profile.prepDays} દિવસ પ્લાન
          </div>
        </div>
      </section>

      {/* PRELIMS CBRT 4-SUBJECT STRUCTURE */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold text-slate-900">પ્રારંભિક પરીક્ષા CBRT માળખું (100 ગુણ)</h2>
            <p className="text-sm text-slate-600 mt-0.5">
              સત્તાવાર CBRT ગુણભાર મુજબ ચારેય મુખ્ય વિષયો — સીધો અભ્યાસ શરૂ કરો.
            </p>
          </div>
          <button
            onClick={() => onNavigate('knowledge-base')}
            className="text-sm font-medium text-blue-900 hover:underline inline-flex items-center gap-1.5 cursor-pointer"
          >
            <BookOpen className="w-4 h-4" />
            NCERT / GCERT પાઠ્યપુસ્તક મેપિંગ
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {PRELIMS_DISTRIBUTION.map((item) => (
            <button
              key={item.subject}
              onClick={() => onNavigate('syllabus', item.sectionId)}
              className="text-left bg-white border border-slate-200 rounded-xl p-5 hover:border-blue-300 transition-colors cursor-pointer group"
            >
              <div className="flex items-center justify-between gap-2 mb-2">
                <span className="text-xs text-slate-500">{item.subject}</span>
                <span className="font-mono text-sm font-bold text-blue-900 tabular-nums">{item.marks} ગુણ</span>
              </div>
              <div className="text-base font-bold text-slate-900 group-hover:text-blue-900">
                {item.labelGu}
              </div>
              <div className="text-xs text-slate-500 mt-2">વિષયો ખોલો →</div>
            </button>
          ))}
        </div>
      </section>

      {/* ALL 8 GS SECTIONS FOR PRELIMS */}
      <section className="space-y-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900">સામાન્ય અભ્યાસ (GS) — તમામ 8 વિભાગો (પ્રિલિમ્સ કવરેજ)</h2>
          <p className="text-sm text-slate-600 mt-0.5">
            આપેલા સંપૂર્ણ અભ્યાસક્રમ મુજબ એકપણ મુદ્દો છોડ્યા વગર NCERT અને GCERT આધારિત વિભાગવાર અભ્યાસ.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 items-stretch">
          {gsSections.map((sec) => {
            const done = sec.topics.filter(
              (t) => progressMap[t.id]?.mcqsAttempted > 0 && progressMap[t.id]?.accuracyPercent >= 75
            ).length;
            return (
              <button
                key={sec.id}
                onClick={() => onNavigate('syllabus', sec.id)}
                className="text-left bg-white border border-slate-200 rounded-xl p-5 hover:border-blue-300 transition-colors flex flex-col justify-between gap-3 cursor-pointer group"
              >
                <div>
                  <div className="text-xs text-slate-500 mb-1 flex items-center justify-between gap-2">
                    <span className="font-mono font-semibold text-blue-900">{sec.code}</span>
                    <span className="font-mono tabular-nums">{sec.topics.length} વિષયો</span>
                  </div>
                  <h3 className="text-sm font-bold text-slate-900 group-hover:text-blue-900 leading-snug">
                    {sec.title}
                  </h3>
                  <p className="text-xs text-slate-600 mt-1.5 line-clamp-2 leading-relaxed">
                    {sec.description}
                  </p>
                </div>
                <div className="pt-2 border-t border-slate-100 text-xs text-slate-500 flex items-center justify-between tabular-nums">
                  <span>નિપુણ: {done}/{sec.topics.length}</span>
                  <span className="text-blue-900 font-medium">ખોલો →</span>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* ANALYTICS & QUICK LINKS */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white border border-slate-200 rounded-xl p-6">
          <div className="mb-5">
            <h2 className="text-base font-bold text-slate-900">GS વિભાગવાર અભ્યાસ અને MCQ ચોકસાઈ</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              ફક્ત વાંચનથી નિપુણતા ગણાતી નથી; વાસ્તવિક MCQ/કસોટી પ્રદર્શન આધારે ગણતરી થાય છે.
            </p>
          </div>

          <div className="h-[280px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#475569' }} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#475569' }} />
                <Tooltip
                  contentStyle={{
                    borderRadius: '8px',
                    border: '1px solid #E2E8F0',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="અભ્યાસ" fill="#94A3B8" radius={[4, 4, 0, 0]} />
                <Bar dataKey="ચોકસાઈ" fill="#1E3A8A" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="mt-5 pt-4 border-t border-slate-100 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            {MASTERY_BANDS.map((band) => (
              <div key={band.label} className={`${band.bg} rounded-lg p-2.5`}>
                <div className={`font-semibold tabular-nums font-mono ${band.color}`}>
                  {band.min}–{band.max}%
                </div>
                <div className="text-slate-700 mt-0.5">{band.label}</div>
              </div>
            ))}
          </div>
        </div>

        <div className="space-y-5">
          <div className="bg-white border border-slate-200 rounded-xl p-6">
            <h3 className="text-base font-bold text-slate-900 mb-3 flex items-center gap-2">
              <Bookmark className="w-4 h-4 text-blue-900" />
              બુકમાર્ક કરેલા વિષયો
            </h3>
            {bookmarks.length === 0 ? (
              <p className="text-sm text-slate-500 leading-relaxed">
                હજુ સુધી કોઈ વિષય બુકમાર્ક કર્યો નથી. અભ્યાસક્રમમાંથી મહત્ત્વના મુદ્દા સેવ કરો.
              </p>
            ) : (
              <ul className="divide-y divide-slate-100">
                {bookmarks.slice(0, 5).map((bm) => (
                  <li key={bm.id} className="py-2">
                    <button
                      onClick={() => onOpenTopic(bm.topicId)}
                      className="text-left w-full group cursor-pointer"
                    >
                      <div className="text-sm font-medium text-slate-800 group-hover:text-blue-900">
                        {bm.title}
                      </div>
                      <div className="text-xs text-slate-500">{bm.sectionTitle}</div>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-6">
            <h3 className="text-base font-bold text-slate-900 mb-3 flex items-center gap-2">
              <GraduationCap className="w-4 h-4 text-amber-700" />
              પુનરાવર્તન જરૂરી વિષયો
            </h3>
            {testedTopics.length === 0 ? (
              <p className="text-sm text-slate-500 leading-relaxed">
                પ્રથમ MCQ પ્રેક્ટિસ પૂર્ણ કરો એટલે અહીં નબળા અને મજબૂત વિષયો દેખાશે.
              </p>
            ) : (
              <ul className="divide-y divide-slate-100">
                {testedTopics.slice(0, 4).map((tp) => {
                  const found = ALL_TOPICS.find((t) => t.id === tp.topicId);
                  const band = getMasteryBand(tp.accuracyPercent);
                  return (
                    <li key={tp.topicId} className="py-2 flex items-center justify-between gap-2">
                      <button
                        onClick={() => onOpenTopic(tp.topicId)}
                        className="text-left text-sm text-slate-800 hover:text-blue-900 truncate cursor-pointer"
                      >
                        {found?.title || tp.topicId}
                      </button>
                      <span className={`text-xs font-mono font-semibold tabular-nums shrink-0 ${band.color}`}>
                        {tp.accuracyPercent}%
                      </span>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-2.5">
            <a
              href={WEBSANKUL_CHANNEL_URL}
              target="_blank"
              rel="noreferrer"
              className="flex items-center justify-between text-sm font-medium text-slate-800 hover:text-blue-900 py-1"
            >
              <span>WebSankul Official YouTube ચેનલ</span>
              <ExternalLink className="w-4 h-4 shrink-0" />
            </a>
            {!isSignedIn && (
              <p className="text-xs text-slate-500 pt-2 border-t border-slate-100">
                હાલમાં તમારો ડેટા બ્રાઉઝરમાં સેવ થાય છે. ક્રોસ-ડિવાઇસ Firestore સિંક માટે ઉપર Google લોગિન કરો.
              </p>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
