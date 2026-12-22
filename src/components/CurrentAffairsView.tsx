import { ExternalLink, Globe, Loader2, RefreshCw } from 'lucide-react';
import { useEffect, useState } from 'react';
import { getNewsCachedItem, setNewsCachedItem } from '../lib/cache.ts';

const CATEGORIES = [
  'ગુજરાત',
  'ભારત',
  'આંતરરાષ્ટ્રીય',
  'અર્થતંત્ર',
  'વિજ્ઞાન અને ટેકનોલોજી',
  'પર્યાવરણ',
  'રાજકારણ અને શાસન',
  'સરકારી યોજનાઓ',
  'રમતગમત',
  'મહત્ત્વના અહેવાલો',
];

const TIMEFRAMES = ['તાજેતરના દૈનિક સમાચાર', 'સાપ્તાહિક રિવિઝન', 'માસિક સંકલન'];

interface NewsPayload {
  markdown: string;
  sources: Array<{ url: string; title: string }>;
  fetchedAt: string;
}

export function CurrentAffairsView() {
  const [category, setCategory] = useState(CATEGORIES[0]);
  const [timeframe, setTimeframe] = useState(TIMEFRAMES[0]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [data, setData] = useState<NewsPayload | null>(() =>
    getNewsCachedItem<NewsPayload>(`${CATEGORIES[0]}_${TIMEFRAMES[0]}`)
  );

  useEffect(() => {
    const key = `${category}_${timeframe}`;
    const hit = getNewsCachedItem<NewsPayload>(key);
    if (hit) {
      setData(hit);
      setError(null);
      return;
    }
    setData(null);
    void fetchGroundedNews(category, timeframe, false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [category, timeframe]);

  const fetchGroundedNews = async (cat = category, tf = timeframe, force = true) => {
    const key = `${cat}_${tf}`;
    if (!force) {
      const hit = getNewsCachedItem<NewsPayload>(key);
      if (hit) {
        setData(hit);
        return;
      }
    }
    setLoading(true);
    setError(null);
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 45000);
    try {
      const resp = await fetch('/api/ai/current-affairs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ category: cat, timeframe: tf, force }),
        signal: controller.signal,
      });
      const res = await resp.json();
      if (!resp.ok) {
        setError(res?.error || 'સાંપ્રત પ્રવાહો લાવવામાં ખામી આવી.');
        return;
      }
      setData(res);
      setNewsCachedItem(key, res);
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

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">સાંપ્રત પ્રવાહો એન્જિન (પ્રમાણિત વેબ સ્ત્રોતો)</h1>
          <p className="text-sm text-slate-600 mt-1">
            Google Search ગ્રાઉન્ડિંગ દ્વારા તારીખ સહિતના વાસ્તવિક સમાચાર અને સત્તાવાર લિંક્સ — કોઈ કાલ્પનિક ઘટનાઓ નહીં.
          </p>
        </div>
        <button
          onClick={() => fetchGroundedNews()}
          disabled={loading}
          className="inline-flex items-center gap-2 px-5 py-2.5 bg-blue-900 text-white text-sm font-semibold rounded-lg hover:bg-blue-800 cursor-pointer disabled:opacity-60 shrink-0"
        >
          {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />}
          તાજા સમાચાર લાવો
        </button>
      </div>

      {/* Category & Timeframe Controls */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
        <div className="flex flex-wrap gap-1.5">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              onClick={() => setCategory(cat)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg cursor-pointer transition-colors ${
                category === cat ? 'bg-blue-900 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100">
          {TIMEFRAMES.map((tf) => (
            <button
              key={tf}
              onClick={() => setTimeframe(tf)}
              className={`px-3 py-1 text-xs font-medium rounded-md cursor-pointer ${
                timeframe === tf ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              {tf}
            </button>
          ))}
        </div>
      </div>

      {error && <div className="bg-rose-50 border border-rose-200 text-rose-800 text-sm rounded-xl p-4">{error}</div>}

      {!data && !loading && (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center space-y-3">
          <Globe className="w-8 h-8 text-blue-900 mx-auto" />
          <p className="text-sm text-slate-700">
            <strong>{category}</strong> ({timeframe}) માટે સત્તાવાર સ્ત્રોત આધારિત સાંપ્રત પ્રવાહો મેળવવા ઉપર “તાજા સમાચાર લાવો” પર ક્લિક કરો.
          </p>
        </div>
      )}

      {loading && (
        <div className="bg-white border border-slate-200 rounded-xl p-14 text-center flex flex-col items-center gap-3 text-sm text-slate-600">
          <Loader2 className="w-7 h-7 animate-spin text-blue-900" />
          પ્રમાણિત સ્ત્રોતોમાંથી તાજા સાંપ્રત પ્રવાહો શોધાઈ રહ્યા છે...
        </div>
      )}

      {data && !loading && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <article className="lg:col-span-2 bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <div className="text-xs text-slate-500 border-b border-slate-100 pb-3">
              શ્રેણી: {category} · {timeframe} · મેળવેલ: {new Date(data.fetchedAt).toLocaleString('gu-IN')}
            </div>
            <div className="text-sm text-slate-800 leading-relaxed whitespace-pre-wrap">{data.markdown}</div>
          </article>

          <aside className="bg-white border border-slate-200 rounded-xl p-6 space-y-3 h-fit">
            <h2 className="text-sm font-bold text-slate-900">ચકાસાયેલ સંદર્ભ લિંક્સ</h2>
            {data.sources.length === 0 ? (
              <p className="text-xs text-slate-500">આ પરિણામમાં અલગ URL citations મળ્યા નથી.</p>
            ) : (
              <ul className="divide-y divide-slate-100">
                {data.sources.map((src, i) => (
                  <li key={i} className="py-2">
                    <a
                      href={src.url}
                      target="_blank"
                      rel="noreferrer"
                      className="text-xs text-blue-900 hover:underline flex items-start justify-between gap-2"
                    >
                      <span className="line-clamp-2">{src.title}</span>
                      <ExternalLink className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                    </a>
                  </li>
                ))}
              </ul>
            )}
          </aside>
        </div>
      )}
    </div>
  );
}
