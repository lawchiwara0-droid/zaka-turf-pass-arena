import React, { useState } from 'react';
import { BookPlus, Check, Copy, FileJson, Trash2, X } from 'lucide-react';
import { CHARACTER_TRACKS } from '../data/territories';
import { Question, TrackId } from '../types/game';

interface TeacherQuestionDrawerProps {
  isOpen: boolean;
  customQuestions: Question[];
  onClose: () => void;
  onAddQuestion: (question: Question) => void;
  onBulkImport: (questions: Question[]) => void;
  onDeleteQuestion: (id: string) => void;
}

const SAMPLE_JSON_TEMPLATE = [
  {
    track: 'primary',
    subject: 'Grade 7 Maths · Percentages',
    question: 'Express 4/5 as a percentage.',
    options: ['45%', '80%', '54%', '75%'],
    correctIndex: 1,
    trapAutopsy:
      'Fraction-to-Percent Rule: Multiply (4 ÷ 5) × 100% = 0.8 × 100% = 80%, not 45%.',
  },
  {
    track: 'olevel',
    subject: 'English 4005 · Concord',
    question: 'Each of the Zaka debate finalists ___ awarded a certificate.',
    options: ['were', 'was', 'are', 'have been'],
    correctIndex: 1,
    trapAutopsy:
      'Concord Trap: "Each" is always singular even when followed by a plural phrase ("of the finalists"), so "was" is correct.',
  },
  {
    track: 'hustler',
    subject: 'Roadrunner Poultry',
    question: 'Why should chicks have clean warm water on arrival in winter?',
    options: [
      'Cold water slows digestion and chills day-old chicks.',
      'Warm water turns into vaccine.',
      'Chicks cannot see cold water.',
      'It replaces starter mash.',
    ],
    correctIndex: 0,
    trapAutopsy:
      'Brooding Trap: Day-old chicks lose body heat fast; lukewarm clean water prevents chilling and improves feed uptake.',
  },
];

export const TeacherQuestionDrawer: React.FC<TeacherQuestionDrawerProps> = ({
  isOpen,
  customQuestions,
  onClose,
  onAddQuestion,
  onBulkImport,
  onDeleteQuestion,
}) => {
  const [activeTab, setActiveTab] = useState<'form' | 'json' | 'bank'>('form');
  const [track, setTrack] = useState<TrackId>('primary');
  const [subject, setSubject] = useState('Grade 7 English · Revision');
  const [questionText, setQuestionText] = useState('');
  const [optA, setOptA] = useState('');
  const [optB, setOptB] = useState('');
  const [optC, setOptC] = useState('');
  const [optD, setOptD] = useState('');
  const [correctIndex, setCorrectIndex] = useState(0);
  const [trapAutopsy, setTrapAutopsy] = useState('');
  const [jsonInput, setJsonInput] = useState('');
  const [feedbackMsg, setFeedbackMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(
    null
  );
  const [copiedExport, setCopiedExport] = useState(false);

  if (!isOpen) return null;

  const handleQuickAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!questionText.trim() || !optA.trim() || !optB.trim() || !optC.trim() || !optD.trim()) {
      setFeedbackMsg({ type: 'err', text: 'Fill in the question and all 4 options.' });
      return;
    }

    const resolvedLevel =
      track === 'primary' ? 'primary' : track === 'olevel' ? 'secondary' : 'adult';
    const newQ: Question = {
      id: `custom-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      track,
      level: resolvedLevel,
      role: track,
      subject: subject.trim() || 'Weekly ZIMSEC Drill',
      question: questionText.trim(),
      options: [optA.trim(), optB.trim(), optC.trim(), optD.trim()],
      correctIndex,
      trapAutopsy:
        trapAutopsy.trim() ||
        'Teacher Note: Review the key rule carefully so you do not fall for the distractor.',
      isCustom: true,
    };

    onAddQuestion(newQ);
    setQuestionText('');
    setOptA('');
    setOptB('');
    setOptC('');
    setOptD('');
    setTrapAutopsy('');
    setFeedbackMsg({
      type: 'ok',
      text: 'Saved offline! This question will appear automatically in missions.',
    });
  };

  const handleJsonImport = () => {
    try {
      const parsed = JSON.parse(jsonInput);
      if (!Array.isArray(parsed)) {
        setFeedbackMsg({ type: 'err', text: 'JSON must be an array [ {...}, ... ].' });
        return;
      }
      const validTracks: TrackId[] = ['primary', 'olevel', 'hustler', 'educator', 'elder'];
      const imported: Question[] = [];
      for (const item of parsed) {
        if (
          item &&
          typeof item.question === 'string' &&
          Array.isArray(item.options) &&
          item.options.length === 4 &&
          typeof item.correctIndex === 'number' &&
          item.correctIndex >= 0 &&
          item.correctIndex <= 3
        ) {
          const itemTrack: TrackId = validTracks.includes(item.track) ? item.track : 'olevel';
          const itemLevel =
            itemTrack === 'primary' ? 'primary' : itemTrack === 'olevel' ? 'secondary' : 'adult';
          imported.push({
            id: `custom-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
            track: itemTrack,
            level: itemLevel,
            role: itemTrack,
            subject: typeof item.subject === 'string' ? item.subject : 'Teacher Custom Pack',
            question: item.question.trim(),
            options: [
              String(item.options[0]),
              String(item.options[1]),
              String(item.options[2]),
              String(item.options[3]),
            ],
            correctIndex: item.correctIndex,
            trapAutopsy:
              typeof item.trapAutopsy === 'string' && item.trapAutopsy.trim()
                ? item.trapAutopsy.trim()
                : 'Teacher Custom Note: Compare every option carefully against the syllabus rule.',
            isCustom: true,
          });
        }
      }

      if (imported.length === 0) {
        setFeedbackMsg({
          type: 'err',
          text: 'No valid questions found. Check options array (4 items) and correctIndex (0-3).',
        });
        return;
      }

      onBulkImport(imported);
      setJsonInput('');
      setFeedbackMsg({
        type: 'ok',
        text: `Imported ${imported.length} custom question${imported.length > 1 ? 's' : ''} offline.`,
      });
    } catch {
      setFeedbackMsg({ type: 'err', text: 'Invalid JSON syntax. Load the sample template to verify.' });
    }
  };

  const handleCopyExport = async () => {
    const payload = JSON.stringify(customQuestions, null, 2);
    try {
      await navigator.clipboard.writeText(payload);
      setCopiedExport(true);
      setTimeout(() => setCopiedExport(false), 2000);
    } catch {
      setFeedbackMsg({ type: 'err', text: 'Clipboard blocked — copy manually from JSON tab.' });
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/70 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="teacher-drawer-title"
    >
      <div className="flex h-full w-full max-w-xl flex-col border-l border-white/10 bg-[#111622] shadow-2xl">
        {/* Drawer Header */}
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
          <div>
            <h2
              id="teacher-drawer-title"
              className="font-display text-2xl font-bold tracking-wide text-[#F4F1EA]"
            >
              Teacher Custom Question Loader
            </h2>
            <p className="text-xs text-slate-400">
              Saved offline on this device · Works with zero internet
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close teacher drawer"
            className="flex h-10 w-10 items-center justify-center rounded-lg border border-white/10 text-slate-300 hover:bg-white/10 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Mode Segmented Controls */}
        <div className="border-b border-white/10 px-5 py-3">
          <div className="grid grid-cols-3 gap-1.5 rounded-lg bg-[#0B0E14] p-1">
            <button
              type="button"
              onClick={() => {
                setActiveTab('form');
                setFeedbackMsg(null);
              }}
              className={`min-h-[40px] rounded-md px-3 text-xs font-semibold transition ${
                activeTab === 'form'
                  ? 'bg-amber-500 text-black'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              Quick Add
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveTab('json');
                setFeedbackMsg(null);
              }}
              className={`min-h-[40px] rounded-md px-3 text-xs font-semibold transition ${
                activeTab === 'json'
                  ? 'bg-amber-500 text-black'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              Paste JSON
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveTab('bank');
                setFeedbackMsg(null);
              }}
              className={`min-h-[40px] rounded-md px-3 text-xs font-semibold transition ${
                activeTab === 'bank'
                  ? 'bg-amber-500 text-black'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              Saved ({customQuestions.length})
            </button>
          </div>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
          {feedbackMsg && (
            <div
              className={`rounded-lg border px-3.5 py-2.5 text-sm font-medium ${
                feedbackMsg.type === 'ok'
                  ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
                  : 'border-red-500/40 bg-red-500/10 text-red-300'
              }`}
            >
              {feedbackMsg.text}
            </div>
          )}

          {activeTab === 'form' && (
            <form onSubmit={handleQuickAdd} className="space-y-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <label className="block">
                  <span className="text-xs font-semibold text-slate-300">Character Track</span>
                  <select
                    value={track}
                    onChange={(e) => setTrack(e.target.value as TrackId)}
                    className="mt-1 w-full rounded-lg border border-white/15 bg-[#0B0E14] px-3 py-2.5 text-sm text-[#F4F1EA] focus:border-amber-400 focus:outline-none"
                  >
                    {CHARACTER_TRACKS.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="block">
                  <span className="text-xs font-semibold text-slate-300">Subject / Topic</span>
                  <input
                    type="text"
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    placeholder="e.g. English 4005 · Tenses"
                    className="mt-1 w-full rounded-lg border border-white/15 bg-[#0B0E14] px-3 py-2.5 text-sm text-[#F4F1EA] focus:border-amber-400 focus:outline-none"
                  />
                </label>
              </div>

              <label className="block">
                <span className="text-xs font-semibold text-slate-300">Question Prompt</span>
                <textarea
                  rows={3}
                  value={questionText}
                  onChange={(e) => setQuestionText(e.target.value)}
                  placeholder="Enter weekly ZIMSEC or street-smarts question..."
                  className="mt-1 w-full rounded-lg border border-white/15 bg-[#0B0E14] px-3 py-2.5 text-sm text-[#F4F1EA] focus:border-amber-400 focus:outline-none"
                />
              </label>

              <div className="space-y-2.5">
                <span className="block text-xs font-semibold text-slate-300">
                  Options (tap circle to mark the correct answer)
                </span>
                {[
                  { idx: 0, label: 'A', val: optA, set: setOptA },
                  { idx: 1, label: 'B', val: optB, set: setOptB },
                  { idx: 2, label: 'C', val: optC, set: setOptC },
                  { idx: 3, label: 'D', val: optD, set: setOptD },
                ].map((opt) => (
                  <div key={opt.idx} className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setCorrectIndex(opt.idx)}
                      aria-label={`Mark option ${opt.label} as correct`}
                      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border text-sm font-bold transition ${
                        correctIndex === opt.idx
                          ? 'border-emerald-400 bg-emerald-500 text-black'
                          : 'border-white/15 bg-[#0B0E14] text-slate-400 hover:text-white'
                      }`}
                    >
                      {opt.label}
                    </button>
                    <input
                      type="text"
                      value={opt.val}
                      onChange={(e) => opt.set(e.target.value)}
                      placeholder={`Option ${opt.label}`}
                      className="w-full rounded-lg border border-white/15 bg-[#0B0E14] px-3 py-2.5 text-sm text-[#F4F1EA] focus:border-amber-400 focus:outline-none"
                    />
                  </div>
                ))}
              </div>

              <label className="block">
                <span className="text-xs font-semibold text-slate-300">
                  2-Line Trap Autopsy (Shown when learner picks a distractor)
                </span>
                <textarea
                  rows={2}
                  value={trapAutopsy}
                  onChange={(e) => setTrapAutopsy(e.target.value)}
                  placeholder="Explain why the wrong option is an exam or street trap..."
                  className="mt-1 w-full rounded-lg border border-white/15 bg-[#0B0E14] px-3 py-2.5 text-sm text-[#F4F1EA] focus:border-amber-400 focus:outline-none"
                />
              </label>

              <button
                type="submit"
                className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-lg bg-amber-500 px-4 py-2.5 text-sm font-bold text-black transition hover:bg-amber-400"
              >
                <BookPlus className="h-4 w-4" aria-hidden="true" />
                Save Question Offline
              </button>
            </form>
          )}

          {activeTab === 'json' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs text-slate-300">
                  Paste a JSON array of questions to load an entire weekly department pack at once.
                </span>
                <button
                  type="button"
                  onClick={() => setJsonInput(JSON.stringify(SAMPLE_JSON_TEMPLATE, null, 2))}
                  className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-white/15 bg-[#0B0E14] px-3 py-1.5 text-xs font-semibold text-amber-300 hover:bg-white/10"
                >
                  <FileJson className="h-3.5 w-3.5" aria-hidden="true" />
                  Load Sample Template
                </button>
              </div>

              <textarea
                rows={11}
                value={jsonInput}
                onChange={(e) => setJsonInput(e.target.value)}
                placeholder='[ { "track": "olevel", "subject": "Maths 4004", "question": "...", "options": ["A","B","C","D"], "correctIndex": 0, "trapAutopsy": "..." } ]'
                className="w-full rounded-lg border border-white/15 bg-[#0B0E14] p-3 font-mono text-xs text-slate-200 focus:border-amber-400 focus:outline-none"
              />

              <button
                type="button"
                onClick={handleJsonImport}
                className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-lg bg-emerald-500 px-4 py-2.5 text-sm font-bold text-black transition hover:bg-emerald-400"
              >
                Import Questions to Offline Bank
              </button>
            </div>
          )}

          {activeTab === 'bank' && (
            <div className="space-y-3">
              {customQuestions.length > 0 && (
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => void handleCopyExport()}
                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-white/15 bg-[#0B0E14] px-3 py-1.5 text-xs font-semibold text-amber-300 hover:bg-white/10"
                  >
                    {copiedExport ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
                        <span>Copied JSON</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Export JSON Pack</span>
                      </>
                    )}
                  </button>
                </div>
              )}

              {customQuestions.length === 0 ? (
                <div className="rounded-lg border border-white/10 bg-[#0B0E14] p-6 text-center text-sm text-slate-400">
                  No custom teacher questions saved yet. Use Quick Add or Paste JSON to load weekly ZIMSEC drills.
                </div>
              ) : (
                customQuestions.map((q) => (
                  <div
                    key={q.id}
                    className="rounded-lg border border-white/10 bg-[#0B0E14] p-3.5"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-amber-300">
                          {q.track.toUpperCase()} · {q.subject}
                        </div>
                        <p className="mt-1 text-sm font-medium text-[#F4F1EA]">{q.question}</p>
                        <p className="mt-1 text-xs text-emerald-400">
                          Answer: {q.options[q.correctIndex]}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => onDeleteQuestion(q.id)}
                        aria-label="Delete custom question"
                        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-white/10 text-slate-400 hover:border-red-500/40 hover:bg-red-500/10 hover:text-red-400"
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
