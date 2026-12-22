import { Calendar, CheckCircle2, Clock, Plus, RefreshCw, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { ALL_TOPICS } from '../data/syllabus.ts';
import type { StudyTask, UserProfile } from '../types.ts';

interface PlannerViewProps {
  profile: UserProfile;
  tasks: StudyTask[];
  onUpdateProfile: (updates: Pick<UserProfile, 'prepDays' | 'dailyHours' | 'targetExam' | 'displayName'>) => void;
  onAddOrUpdateTask: (task: StudyTask) => void;
  onDeleteTask: (taskId: string) => void;
  onOpenTopic: (topicId: string) => void;
}

export function PlannerView({
  profile,
  tasks,
  onUpdateProfile,
  onAddOrUpdateTask,
  onDeleteTask,
  onOpenTopic,
}: PlannerViewProps) {
  const [prepDays, setPrepDays] = useState(profile.prepDays);
  const [dailyHours, setDailyHours] = useState(profile.dailyHours);
  const [selectedTopicId, setSelectedTopicId] = useState(ALL_TOPICS[0].id);
  const [dayNumber, setDayNumber] = useState(1);
  const [minutes, setMinutes] = useState(60);
  const [savedMsg, setSavedMsg] = useState('');

  const saveConfig = () => {
    onUpdateProfile({
      displayName: profile.displayName,
      prepDays,
      dailyHours,
      targetExam: 'BOTH',
    });
    setSavedMsg('અભ્યાસ લક્ષ્યાંક અપડેટ થયો.');
    setTimeout(() => setSavedMsg(''), 2200);
  };

  const addTask = () => {
    const topic = ALL_TOPICS.find((t) => t.id === selectedTopicId);
    if (!topic) return;
    onAddOrUpdateTask({
      id: `task-${Date.now()}`,
      topicId: topic.id,
      title: topic.title,
      dayNumber,
      plannedMinutes: minutes,
      status: 'PENDING',
    });
  };

  const generateStarterWeek = () => {
    const starter = ALL_TOPICS.filter((t) => t.id.startsWith('gs-his-') || t.id.startsWith('pre-reas-')).slice(0, 7);
    starter.forEach((topic, i) => {
      onAddOrUpdateTask({
        id: `auto-day-${i + 1}-${topic.id}`,
        topicId: topic.id,
        title: topic.title,
        dayNumber: i + 1,
        plannedMinutes: Math.max(30, Math.round(dailyHours * 60)),
        status: 'PENDING',
      });
    });
  };

  const sortedTasks = [...tasks].sort((a, b) => a.dayNumber - b.dayNumber);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">વ્યક્તિગત સ્ટડી પ્લાનર</h1>
          <p className="text-sm text-slate-600 mt-1">
            તમારા સમય અને લક્ષ્ય મુજબ દૈનિક ટાઇમટેબલ, પુનરાવર્તન અને ચૂકી ગયેલા વિષયોનું રી-શેડ્યુલિંગ.
          </p>
        </div>
        <button
          onClick={generateStarterWeek}
          className="inline-flex items-center gap-2 px-4 py-2 bg-slate-900 text-white text-xs font-semibold rounded-lg hover:bg-slate-800 cursor-pointer"
        >
          <Calendar className="w-4 h-4" />
          7-દિવસનો પ્રારંભિક પ્લાન બનાવો
        </button>
      </div>

      {savedMsg && <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs rounded-lg p-3">{savedMsg}</div>}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Profile Config */}
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4 h-fit">
          <h2 className="text-base font-bold text-slate-900">તૈયારી સેટિંગ્સ</h2>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">તૈયારીના દિવસો</label>
            <input
              type="number"
              min={7}
              max={730}
              value={prepDays}
              onChange={(e) => setPrepDays(Math.max(7, Math.min(730, Number(e.target.value))))}
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg font-mono"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">દૈનિક અભ્યાસ કલાકો</label>
            <input
              type="number"
              step={0.5}
              min={0.5}
              max={16}
              value={dailyHours}
              onChange={(e) => setDailyHours(Math.max(0.5, Math.min(16, Number(e.target.value))))}
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg font-mono"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">લક્ષ્ય પરીક્ષા</label>
            <div className="w-full px-3 py-2.5 text-sm border border-slate-200 rounded-lg bg-slate-50 text-slate-800 font-medium">
              પ્રારંભિક પરીક્ષા (CCE 2.0 Prelims — CBRT + 8 GS વિભાગો)
            </div>
          </div>
          <button
            onClick={saveConfig}
            className="w-full py-2.5 bg-blue-900 text-white text-sm font-semibold rounded-lg hover:bg-blue-800 cursor-pointer"
          >
            સેટિંગ્સ સેવ કરો
          </button>
        </div>

        {/* Tasks List & Adder */}
        <div className="lg:col-span-2 bg-white border border-slate-200 rounded-xl p-6 space-y-5">
          <h2 className="text-base font-bold text-slate-900">નવો અભ્યાસ ટાસ્ક ઉમેરો</h2>
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <select
              value={selectedTopicId}
              onChange={(e) => setSelectedTopicId(e.target.value)}
              className="sm:col-span-2 px-3 py-2 text-xs border border-slate-200 rounded-lg bg-white"
            >
              {ALL_TOPICS.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.title}
                </option>
              ))}
            </select>
            <input
              type="number"
              min={1}
              max={730}
              value={dayNumber}
              onChange={(e) => setDayNumber(Math.max(1, Number(e.target.value)))}
              placeholder="દિવસ"
              className="px-3 py-2 text-xs border border-slate-200 rounded-lg font-mono"
            />
            <input
              type="number"
              min={15}
              max={720}
              value={minutes}
              onChange={(e) => setMinutes(Math.max(15, Number(e.target.value)))}
              placeholder="મિનિટ"
              className="px-3 py-2 text-xs border border-slate-200 rounded-lg font-mono"
            />
          </div>
          <button
            onClick={addTask}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-slate-900 text-white text-xs font-semibold rounded-lg hover:bg-slate-800 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            ટાસ્ક ઉમેરો
          </button>

          <div className="border-t border-slate-100 pt-4">
            {sortedTasks.length === 0 ? (
              <p className="text-sm text-slate-500 py-6 text-center">
                હજુ કોઈ ટાસ્ક નથી. ઉપરથી ઉમેરો અથવા “7-દિવસનો પ્રારંભિક પ્લાન બનાવો”.
              </p>
            ) : (
              <ul className="divide-y divide-slate-100">
                {sortedTasks.map((task) => (
                  <li key={task.id} className="py-3 flex flex-wrap items-center justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <div className="text-xs text-slate-500 flex items-center gap-2">
                        <span className="font-mono font-semibold text-blue-900">દિવસ {task.dayNumber}</span>
                        <span>·</span>
                        <span className="inline-flex items-center gap-1 font-mono tabular-nums">
                          <Clock className="w-3 h-3" /> {task.plannedMinutes} મિનિટ
                        </span>
                        <span>·</span>
                        <span
                          className={
                            task.status === 'COMPLETED'
                              ? 'text-emerald-700 font-semibold'
                              : task.status === 'RESCHEDULED'
                              ? 'text-amber-700 font-semibold'
                              : 'text-slate-600'
                          }
                        >
                          {task.status === 'COMPLETED'
                            ? 'પૂર્ણ'
                            : task.status === 'RESCHEDULED'
                            ? 'રી-શેડ્યુલ કરેલ'
                            : 'બાકી'}
                        </span>
                      </div>
                      <button
                        onClick={() => onOpenTopic(task.topicId)}
                        className={`text-sm font-medium text-left hover:text-blue-900 cursor-pointer ${
                          task.status === 'COMPLETED' ? 'line-through text-slate-400' : 'text-slate-900'
                        }`}
                      >
                        {task.title}
                      </button>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        onClick={() =>
                          onAddOrUpdateTask({
                            ...task,
                            status: task.status === 'COMPLETED' ? 'PENDING' : 'COMPLETED',
                          })
                        }
                        title="પૂર્ણ માર્ક કરો"
                        className="p-2 border border-slate-200 rounded-lg hover:bg-emerald-50 text-emerald-700 cursor-pointer"
                      >
                        <CheckCircle2 className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() =>
                          onAddOrUpdateTask({
                            ...task,
                            dayNumber: task.dayNumber + 1,
                            status: 'RESCHEDULED',
                          })
                        }
                        title="આવતા દિવસે ખસેડો"
                        className="p-2 border border-slate-200 rounded-lg hover:bg-amber-50 text-amber-700 cursor-pointer"
                      >
                        <RefreshCw className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => onDeleteTask(task.id)}
                        title="દૂર કરો"
                        className="p-2 border border-slate-200 rounded-lg hover:bg-rose-50 text-rose-700 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
