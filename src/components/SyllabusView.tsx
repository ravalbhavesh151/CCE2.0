import {
  Bookmark,
  ChevronDown,
  ChevronRight,
  ExternalLink,
  Search,
  Youtube,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { getMasteryBand } from '../data/sources.ts';
import { SYLLABUS_SECTIONS } from '../data/syllabus.ts';
import type { BookmarkRecord, TopicProgressRecord } from '../types.ts';

type PrelimsGroupFilter = 'ALL' | 'CBRT' | 'GS';

interface SyllabusViewProps {
  initialSectionId?: string | null;
  progressMap: Record<string, TopicProgressRecord>;
  bookmarks: BookmarkRecord[];
  onToggleBookmark: (topicId: string, title: string, sectionTitle: string) => void;
  onOpenTopic: (topicId: string) => void;
}

export function SyllabusView({
  initialSectionId,
  progressMap,
  bookmarks,
  onToggleBookmark,
  onOpenTopic,
}: SyllabusViewProps) {
  const [groupFilter, setGroupFilter] = useState<PrelimsGroupFilter>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedSections, setExpandedSections] = useState<Record<string, boolean>>(() =>
    initialSectionId ? { [initialSectionId]: true } : { 'gs-history': true }
  );

  useEffect(() => {
    if (initialSectionId) {
      setExpandedSections({ [initialSectionId]: true });
      setGroupFilter(initialSectionId.startsWith('gs-') ? 'GS' : 'CBRT');
    }
  }, [initialSectionId]);

  const bookmarkedSet = useMemo(() => new Set(bookmarks.map((b) => b.topicId)), [bookmarks]);

  const visibleSections = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return SYLLABUS_SECTIONS.filter((sec) => {
      if (groupFilter === 'CBRT') return sec.id.startsWith('prelims-');
      if (groupFilter === 'GS') return sec.id.startsWith('gs-');
      return true;
    })
      .map((sec) => {
        if (!q) return sec;
        const filtered = sec.topics.filter(
          (t) =>
            t.title.toLowerCase().includes(q) ||
            t.subtopics.some((st) => st.toLowerCase().includes(q)) ||
            sec.title.toLowerCase().includes(q) ||
            sec.englishTitle.toLowerCase().includes(q)
        );
        return { ...sec, topics: filtered };
      })
      .filter((sec) => sec.topics.length > 0);
  }, [groupFilter, searchQuery]);

  const toggleSection = (id: string) => {
    setExpandedSections((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const totalTopicsShown = visibleSections.reduce((sum, s) => sum + s.topics.length, 0);

  return (
    <div className="space-y-6">
      {/* Header & Controls */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">પ્રિલિમ્સ સંપૂર્ણ અભ્યાસક્રમ</h1>
          <p className="text-sm text-slate-600 mt-1">
            તમામ 4 CBRT વિષયો અને સામાન્ય અભ્યાસ (GS) ના તમામ 8 વિભાગો — દરેક વિષય સાથે AI પ્રોફેસર, ફેનમેન નોટ્સ, માઇન્ડ મેપ, 20 MCQ અને WebSankul YouTube લિંક.
          </p>
        </div>

        <div className="text-xs text-slate-500 tabular-nums shrink-0">
          કુલ <span className="font-semibold text-slate-900">{totalTopicsShown}</span> પ્રિલિમ્સ વિષયો
        </div>
      </div>

      {/* Category Filter + Search */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-white border border-slate-200 rounded-xl p-3">
        <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg">
          {[
            { id: 'ALL' as PrelimsGroupFilter, label: 'બધા પ્રિલિમ્સ વિષયો (12 વિભાગ)' },
            { id: 'GS' as PrelimsGroupFilter, label: 'GS વિભાગો (8)' },
            { id: 'CBRT' as PrelimsGroupFilter, label: 'CBRT વિષયો (4)' },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setGroupFilter(tab.id)}
              className={`px-3.5 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                groupFilter === tab.id
                  ? 'bg-white text-blue-950 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="relative w-full lg:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="વિષય અથવા પેટાવિષય શોધો..."
            className="w-full pl-9 pr-3 py-2 text-sm border border-slate-200 rounded-lg bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
          />
        </div>
      </div>

      {/* Expandable Sections */}
      <div className="space-y-4">
        {visibleSections.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-xl p-10 text-center text-sm text-slate-500">
            તમારી શોધ મુજબ કોઈ વિષય મળ્યો નથી.
          </div>
        ) : (
          visibleSections.map((sec) => {
            const isOpen = !!expandedSections[sec.id] || searchQuery.trim().length > 0;
            const secCompleted = sec.topics.filter(
              (t) => progressMap[t.id]?.mcqsAttempted > 0 && progressMap[t.id]?.accuracyPercent >= 75
            ).length;

            return (
              <div key={sec.id} className="bg-white border border-slate-200 rounded-xl overflow-hidden">
                <button
                  onClick={() => toggleSection(sec.id)}
                  className="w-full px-6 py-4 flex items-center justify-between gap-4 text-left hover:bg-slate-50 transition-colors cursor-pointer"
                >
                  <div className="min-w-0">
                    <div className="text-xs text-slate-500 mb-0.5 flex flex-wrap items-center gap-2">
                      <span className="font-mono font-semibold text-blue-900">{sec.code}</span>
                      <span aria-hidden="true">·</span>
                      <span>{sec.paper}</span>
                      {sec.marksLabel && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono font-semibold text-amber-700">{sec.marksLabel}</span>
                        </>
                      )}
                    </div>
                    <h2 className="text-base sm:text-lg font-bold text-slate-900">{sec.title}</h2>
                    <p className="text-xs text-slate-500 mt-0.5 line-clamp-1">{sec.description}</p>
                  </div>

                  <div className="flex items-center gap-4 shrink-0">
                    <span className="hidden sm:inline text-xs font-mono text-slate-500 tabular-nums">
                      {secCompleted}/{sec.topics.length} નિપુણ
                    </span>
                    {isOpen ? (
                      <ChevronDown className="w-5 h-5 text-slate-400" />
                    ) : (
                      <ChevronRight className="w-5 h-5 text-slate-400" />
                    )}
                  </div>
                </button>

                {isOpen && (
                  <div className="border-t border-slate-100 divide-y divide-slate-100">
                    {sec.topics.map((topic, idx) => {
                      const prog = progressMap[topic.id];
                      const isBookmarked = bookmarkedSet.has(topic.id);
                      const band = prog?.mcqsAttempted > 0 ? getMasteryBand(prog.accuracyPercent) : null;

                      return (
                        <div
                          key={topic.id}
                          className="px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50/70 transition-colors"
                        >
                          <div className="min-w-0 flex-1">
                            <div className="flex items-start gap-2.5">
                              <span className="text-xs font-mono text-slate-400 pt-1 tabular-nums shrink-0">
                                {String(idx + 1).padStart(2, '0')}.
                              </span>
                              <div className="min-w-0">
                                <button
                                  onClick={() => onOpenTopic(topic.id)}
                                  className="text-left text-sm font-semibold text-slate-900 hover:text-blue-900 transition-colors cursor-pointer"
                                >
                                  {topic.title}
                                </button>
                                <div className="text-xs text-slate-500 mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5">
                                  <span>{topic.textbook.gcertBook}</span>
                                  {topic.isSupportingPractice && (
                                    <>
                                      <span aria-hidden="true">·</span>
                                      <span className="text-amber-700 font-medium">સહાયક પ્રેક્ટિસ</span>
                                    </>
                                  )}
                                  {band && (
                                    <>
                                      <span aria-hidden="true">·</span>
                                      <span className={`font-medium tabular-nums ${band.color}`}>
                                        {prog.accuracyPercent}% ({band.label})
                                      </span>
                                    </>
                                  )}
                                </div>
                                {topic.subtopics.length > 0 && (
                                  <div className="text-xs text-slate-600 mt-1.5 leading-relaxed">
                                    {topic.subtopics.join(' · ')}
                                  </div>
                                )}
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center gap-2 shrink-0 pl-6 sm:pl-0">
                            <a
                              href={topic.youtubeUrl}
                              target="_blank"
                              rel="noreferrer"
                              title="WebSankul YouTube પર જુઓ"
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-red-700 bg-red-50 hover:bg-red-100 rounded-lg transition-colors whitespace-nowrap shrink-0"
                            >
                              <Youtube className="w-3.5 h-3.5" />
                              વિડિયો
                              <ExternalLink className="w-3 h-3" />
                            </a>

                            <button
                              onClick={() => onToggleBookmark(topic.id, topic.title, sec.title)}
                              aria-label="બુકમાર્ક ટૉગલ કરો"
                              className={`p-1.5 rounded-lg border transition-colors cursor-pointer ${
                                isBookmarked
                                  ? 'border-blue-200 bg-blue-50 text-blue-900'
                                  : 'border-slate-200 text-slate-400 hover:text-slate-700 hover:bg-slate-100'
                              }`}
                            >
                              <Bookmark className="w-4 h-4" fill={isBookmarked ? 'currentColor' : 'none'} />
                            </button>

                            <button
                              onClick={() => onOpenTopic(topic.id)}
                              className="inline-flex items-center gap-1 px-3.5 py-1.5 text-xs font-semibold text-white bg-blue-900 hover:bg-blue-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                            >
                              શીખો
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
