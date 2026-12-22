import { BookOpen, ExternalLink, Search, Youtube } from 'lucide-react';
import { useMemo, useState } from 'react';
import { OFFICIAL_SOURCES, WEBSANKUL_CHANNEL_URL, WEBSANKUL_HANDLE_URL } from '../data/sources.ts';
import { ALL_TOPICS, SYLLABUS_SECTIONS } from '../data/syllabus.ts';

interface KnowledgeBaseViewProps {
  onOpenTopic?: (topicId: string) => void;
}

export function KnowledgeBaseView({ onOpenTopic }: KnowledgeBaseViewProps) {
  const [sectionFilter, setSectionFilter] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');

  const filteredTopics = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return ALL_TOPICS.filter((topic) => {
      if (sectionFilter !== 'ALL' && topic.sectionId !== sectionFilter) return false;
      if (!q) return true;
      const inTitle = topic.title.toLowerCase().includes(q);
      const inSection = topic.sectionTitle.toLowerCase().includes(q);
      const inSub = topic.subtopics.some((s) => s.toLowerCase().includes(q));
      const inBooks =
        topic.textbook.ncertBook.toLowerCase().includes(q) ||
        topic.textbook.gcertBook.toLowerCase().includes(q) ||
        topic.textbook.ncertClass.toLowerCase().includes(q) ||
        topic.textbook.gcertStd.toLowerCase().includes(q);
      return inTitle || inSection || inSub || inBooks;
    });
  }, [sectionFilter, searchQuery]);

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">NCERT + GCERT અને સત્તાવાર સ્ત્રોત કેન્દ્ર</h1>
        <p className="text-sm text-slate-600 mt-1">
          CCE 2.0 Prelims તૈયારી માટે સ્ત્રોત પ્રાધાન્યતા: 1. સત્તાવાર CCE અભ્યાસક્રમ → 2. GCERT → 3. NCERT → 4. સરકારી પ્રકાશનો → 5. પૂરક શૈક્ષણિક સ્ત્રોતો.
        </p>
      </div>

      {/* YouTube Channel Card */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="text-xs font-semibold text-red-700">સંદર્ભ YouTube ચેનલ</div>
          <h2 className="text-lg font-bold text-slate-900">WebSankul Official (@WebSankulAcademy)</h2>
          <p className="text-sm text-slate-600">
            દરેક પ્રિલિમ્સ અભ્યાસક્રમ વિષય સાથે આ ચેનલની સીધી શોધ અને લેક્ચર લિંક જોડેલી છે.
          </p>
        </div>
        <div className="flex flex-wrap gap-2 shrink-0">
          <a
            href={WEBSANKUL_CHANNEL_URL}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-red-700 text-white text-xs font-semibold rounded-lg hover:bg-red-800"
          >
            <Youtube className="w-4 h-4" />
            ચેનલ ખોલો
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
          <a
            href={WEBSANKUL_HANDLE_URL}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 px-4 py-2 border border-slate-200 text-slate-800 text-xs font-semibold rounded-lg hover:bg-slate-50"
          >
            @WebSankulAcademy
          </a>
        </div>
      </div>

      {/* Official Source Directory */}
      <section className="space-y-3">
        <h2 className="text-lg font-bold text-slate-900">સત્તાવાર પોર્ટલ અને પ્રમાણિત સ્ત્રોતો ({OFFICIAL_SOURCES.length})</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {OFFICIAL_SOURCES.map((src) => (
            <a
              key={src.id}
              href={src.url}
              target="_blank"
              rel="noreferrer"
              className="bg-white border border-slate-200 rounded-xl p-5 hover:border-blue-300 transition-colors flex flex-col justify-between gap-3 group"
            >
              <div>
                <div className="text-xs text-slate-500 mb-1">પ્રાધાન્યતા {src.priority} · {src.name}</div>
                <h3 className="text-sm font-bold text-slate-900 group-hover:text-blue-900">{src.labelGu}</h3>
                <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">{src.descriptionGu}</p>
              </div>
              <div className="text-xs font-medium text-blue-900 inline-flex items-center gap-1">
                <span>{src.url.replace('https://', '')}</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </div>
            </a>
          ))}
        </div>
      </section>

      {/* Complete NCERT + GCERT Textbook Mapping Matrix */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-blue-950">
              <BookOpen className="w-5 h-5" />
              <h2 className="text-lg font-bold text-slate-900">સંપૂર્ણ NCERT + GCERT પાઠ્યપુસ્તક મેપિંગ મેટ્રિક્સ</h2>
            </div>
            <p className="text-xs text-slate-600 mt-1">
              બધા પ્રિલિમ્સ મુદ્દાઓ માટે પુસ્તક, ધોરણ, પ્રકરણ અને પાનાંની ચકાસણી સ્થિતિ. અચકાસાયેલા પ્રકરણ કે પાનાંના નંબર ક્યારેય કલ્પિત કરવામાં આવતા નથી.
            </p>
          </div>
          <div className="text-xs font-mono font-semibold text-slate-600 tabular-nums shrink-0">
            કુલ {filteredTopics.length} / {ALL_TOPICS.length} મુદ્દા
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="sm:col-span-2 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="વિષય, મુદ્દો, NCERT અથવા GCERT પુસ્તક શોધો..."
              className="w-full pl-9 pr-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-900/20"
            />
          </div>
          <select
            value={sectionFilter}
            onChange={(e) => setSectionFilter(e.target.value)}
            className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
          >
            <option value="ALL">બધા વિભાગો ({ALL_TOPICS.length})</option>
            {SYLLABUS_SECTIONS.map((sec) => (
              <option key={sec.id} value={sec.id}>
                {sec.code} — {sec.title} ({sec.topics.length})
              </option>
            ))}
          </select>
        </div>

        <div className="overflow-x-auto border border-slate-200 rounded-lg">
          <table className="w-full text-left border-collapse min-w-[920px]">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold text-slate-700">
                <th className="py-3 px-3 w-[14%]">વિભાગ</th>
                <th className="py-3 px-3 w-[20%]">સત્તાવાર મુદ્દો</th>
                <th className="py-3 px-3 w-[16%]">પેટાવિષયો</th>
                <th className="py-3 px-3 w-[17%]">NCERT ધોરણ / પુસ્તક</th>
                <th className="py-3 px-3 w-[17%]">GCERT ધોરણ / પુસ્તક</th>
                <th className="py-3 px-3 w-[10%]">ચકાસણી / પાનું</th>
                <th className="py-3 px-3 w-[6%]">સ્ત્રોત</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {filteredTopics.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-slate-500">
                    કોઈ મુદ્દો મળ્યો નથી. શોધ શબ્દ અથવા વિભાગ બદલી જુઓ.
                  </td>
                </tr>
              ) : (
                filteredTopics.map((topic) => (
                  <tr key={topic.id} className="hover:bg-slate-50/70 align-top">
                    <td className="py-3 px-3 text-slate-600">
                      <div className="font-semibold text-slate-800">{topic.sectionTitle}</div>
                      <div className="text-[11px] text-slate-500 mt-0.5">{topic.paperLabel}</div>
                    </td>
                    <td className="py-3 px-3">
                      {onOpenTopic ? (
                        <button
                          onClick={() => onOpenTopic(topic.id)}
                          className="font-semibold text-blue-950 hover:text-blue-700 text-left cursor-pointer"
                        >
                          {topic.title}
                        </button>
                      ) : (
                        <span className="font-semibold text-slate-900">{topic.title}</span>
                      )}
                    </td>
                    <td className="py-3 px-3 text-slate-600 leading-relaxed">
                      {topic.subtopics.length > 0 ? topic.subtopics.join(', ') : '—'}
                    </td>
                    <td className="py-3 px-3 text-slate-700">
                      <div className="font-semibold text-slate-900">{topic.textbook.ncertClass}</div>
                      <div className="text-slate-600 mt-0.5">{topic.textbook.ncertBook}</div>
                      <div className="text-[11px] text-slate-500 mt-0.5">પ્રકરણ: {topic.textbook.ncertChapter}</div>
                    </td>
                    <td className="py-3 px-3 text-slate-700">
                      <div className="font-semibold text-slate-900">{topic.textbook.gcertStd}</div>
                      <div className="text-slate-600 mt-0.5">{topic.textbook.gcertBook}</div>
                      <div className="text-[11px] text-slate-500 mt-0.5">પ્રકરણ: {topic.textbook.gcertChapter}</div>
                    </td>
                    <td className="py-3 px-3 text-slate-600">
                      <div
                        className={`font-semibold ${
                          topic.textbook.verificationStatus === 'સત્તાવાર સ્ત્રોત લિંક'
                            ? 'text-emerald-700'
                            : 'text-amber-800'
                        }`}
                      >
                        {topic.textbook.verificationStatus}
                      </div>
                      <div className="text-[11px] text-slate-500 mt-0.5">પાનું: {topic.textbook.pageNumber}</div>
                    </td>
                    <td className="py-3 px-3">
                      <a
                        href={topic.textbook.sourceUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-blue-900 font-semibold hover:underline"
                      >
                        લિંક
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
