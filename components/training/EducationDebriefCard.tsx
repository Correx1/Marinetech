'use client';

import { useEffect, useState } from 'react';
import { useGlobalSystem } from '@/context/GlobalSystemContext';
import {
  EDUCATION_CARD_LIST,
  EducationCardCategory,
  EducationCardData,
  getEducationCard,
} from '@/lib/simulation/educationCards';
import { maritimeAudio } from '@/lib/simulation/audio';
import {
  AlertTriangle,
  Award,
  BookOpen,
  CheckCircle2,
  ChevronRight,
  Compass,
  GraduationCap,
  ShieldCheck,
  Sparkles,
  Wrench,
  X,
  XCircle,
} from 'lucide-react';

type LibraryFilter = 'all' | 'recent' | EducationCardCategory;

function QuizSection({
  card,
  alreadyMastered,
  onMastered,
}: {
  card: EducationCardData;
  alreadyMastered: boolean;
  onMastered: () => void;
}) {
  const { soundEnabled, volume } = useGlobalSystem();
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);

  const isCorrect = selectedIdx === card.quickCheck.correctIndex;
  const hasAnswered = selectedIdx !== null;

  const handleSelect = (idx: number) => {
    setSelectedIdx(idx);
    if (idx === card.quickCheck.correctIndex) {
      if (soundEnabled) {
        maritimeAudio.playSuccess(volume);
      }
      onMastered();
    }
  };

  return (
    <div className="rounded-xl bg-[#070d18] border border-slate-800 p-4 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-sky-400 shrink-0" />
          <span className="text-xs font-semibold uppercase tracking-wider text-sky-300">
            Quick Chief Engineer Check
          </span>
        </div>
        {alreadyMastered && (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-500/35 text-emerald-300 text-[11px] font-medium">
            <Award className="w-3 h-3" />
            <span>Mastered</span>
          </span>
        )}
      </div>

      <p className="text-xs sm:text-sm font-medium text-slate-100 leading-relaxed">
        {card.quickCheck.question}
      </p>

      <div className="space-y-2">
        {card.quickCheck.options.map((opt, idx) => {
          const picked = selectedIdx === idx;
          const correctChoice = idx === card.quickCheck.correctIndex;
          let cls =
            'bg-[#0d1729] border-slate-800 text-slate-300 hover:border-slate-600 hover:text-slate-100';

          if (hasAnswered) {
            if (picked && correctChoice) {
              cls = 'bg-emerald-500/15 border-emerald-500/50 text-emerald-200';
            } else if (picked && !correctChoice) {
              cls = 'bg-amber-500/15 border-amber-500/50 text-amber-200';
            } else if (isCorrect && correctChoice) {
              cls = 'bg-emerald-500/15 border-emerald-500/50 text-emerald-200';
            }
          }

          return (
            <button
              key={opt}
              type="button"
              onClick={() => handleSelect(idx)}
              className={`w-full text-left rounded-lg border px-3 py-2 text-xs transition-colors flex items-start gap-2.5 ${cls}`}
            >
              <span className="font-mono font-semibold text-slate-400 shrink-0 mt-0.5">
                {String.fromCharCode(65 + idx)}.
              </span>
              <span className="flex-1 leading-relaxed">{opt}</span>
              {hasAnswered && picked && correctChoice && (
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
              )}
              {hasAnswered && picked && !correctChoice && (
                <XCircle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
              )}
            </button>
          );
        })}
      </div>

      {hasAnswered && (
        <div
          className={`rounded-lg border px-3 py-2 text-xs leading-relaxed ${
            isCorrect
              ? 'bg-emerald-950/35 border-emerald-500/35 text-emerald-200'
              : 'bg-amber-950/35 border-amber-500/35 text-amber-200'
          }`}
        >
          {isCorrect ? (
            <span>
              <strong className="text-emerald-300">Spot on! </strong>
              {card.quickCheck.explanation}
            </span>
          ) : (
            <span>
              <strong className="text-amber-300">Not quite — try another answer. </strong>
              Hint: focus on machinery protection &amp; standard marine watchkeeping priority.
            </span>
          )}
        </div>
      )}
    </div>
  );
}

export default function EducationDebriefCard() {
  const {
    activeEducationCard,
    educationModalOpen,
    educationHistory,
    masteredQuizIds,
    activeFaults,
    openEducationCard,
    closeEducationModal,
    dismissEducationBanner,
    recordQuizMastery,
    clearFault,
  } = useGlobalSystem();

  const [showLibrary, setShowLibrary] = useState(false);
  const [filter, setFilter] = useState<LibraryFilter>('all');

  useEffect(() => {
    if (!educationModalOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        closeEducationModal();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [educationModalOpen, closeEducationModal]);

  const currentCard = activeEducationCard ? getEducationCard(activeEducationCard.cardId) : null;
  const totalCards = EDUCATION_CARD_LIST.length;

  const filteredCards = EDUCATION_CARD_LIST.filter(item => {
    if (filter === 'all') return true;
    if (filter === 'recent') return educationHistory.includes(item.id);
    if (filter === 'operation') return item.category === 'operation' || item.category === 'drill';
    return item.category === filter;
  });

  // Compact Floating Pill (never pushes down canvas or overlaps Toaster at bottom-left)
  if (activeEducationCard && currentCard && !educationModalOpen) {
    const isLiveIssue = activeEducationCard.phase === 'active';
    const borderAccent = isLiveIssue
      ? currentCard.severity === 'critical'
        ? 'border-l-rose-500 border-rose-500/40'
        : 'border-l-amber-400 border-amber-500/35'
      : 'border-l-emerald-400 border-emerald-500/35';

    return (
      <div
        className={`fixed bottom-5 right-5 z-40 w-[345px] max-w-[calc(100vw-2rem)] rounded-xl bg-[#0b1526]/95 backdrop-blur border border-l-4 shadow-2xl p-3.5 transition-all ${borderAccent}`}
      >
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-1.5 min-w-0">
            {isLiveIssue ? (
              <Wrench
                className={`w-3.5 h-3.5 shrink-0 ${
                  currentCard.severity === 'critical' ? 'text-rose-400' : 'text-amber-400'
                }`}
              />
            ) : (
              <GraduationCap className="w-3.5 h-3.5 shrink-0 text-emerald-400" />
            )}
            <span
              className={`text-[10px] font-mono font-semibold uppercase tracking-wider truncate ${
                isLiveIssue
                  ? currentCard.severity === 'critical'
                    ? 'text-rose-300'
                    : 'text-amber-300'
                  : 'text-emerald-300'
              }`}
            >
              {isLiveIssue ? 'Live Troubleshoot Guide' : 'Chief Engineer Debrief'}
            </span>
          </div>

          <button
            type="button"
            onClick={dismissEducationBanner}
            className="p-0.5 rounded text-slate-400 hover:text-slate-100 hover:bg-slate-800/80 transition-colors"
            aria-label="Dismiss debrief notification"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>

        <h4 className="text-xs font-semibold text-slate-100 mt-1.5 leading-snug">
          {currentCard.title}
        </h4>
        <p className="text-[11px] text-slate-400 mt-1 line-clamp-2 leading-relaxed">
          {activeEducationCard.contextNote || currentCard.tagline}
        </p>

        <div className="flex items-center justify-between gap-2 mt-3">
          <span className="text-[10px] font-mono tabular-nums text-slate-500">
            {masteredQuizIds.length}/{totalCards} mastered
          </span>

          <button
            type="button"
            onClick={() => {
              setShowLibrary(false);
              openEducationCard(
                activeEducationCard.cardId,
                activeEducationCard.phase,
                activeEducationCard.contextNote
              );
            }}
            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors ${
              isLiveIssue
                ? 'bg-sky-600 hover:bg-sky-500 text-white'
                : 'bg-emerald-600 hover:bg-emerald-500 text-white'
            }`}
          >
            <span>{isLiveIssue ? 'Troubleshoot & Learn' : 'Open Debrief Card'}</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    );
  }

  if (!educationModalOpen || !currentCard) {
    return null;
  }

  const isLive = activeEducationCard?.phase === 'active';
  const relatedFaultActive = currentCard.relatedFaultId
    ? Boolean(activeFaults[currentCard.relatedFaultId])
    : false;
  const isMastered = masteredQuizIds.includes(currentCard.id);

  const severityBadgeClass =
    currentCard.severity === 'critical'
      ? 'bg-rose-500/15 border-rose-500/35 text-rose-300'
      : currentCard.severity === 'warning'
        ? 'bg-amber-500/15 border-amber-500/35 text-amber-300'
        : currentCard.severity === 'success'
          ? 'bg-emerald-500/15 border-emerald-500/35 text-emerald-300'
          : 'bg-sky-500/15 border-sky-500/35 text-sky-300';

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5"
      onClick={closeEducationModal}
      role="dialog"
      aria-modal="true"
      aria-label="Chief Engineer Troubleshooting and Education Card"
    >
      <div
        className="max-w-2xl w-full max-h-[90vh] flex flex-col rounded-2xl bg-[#0b1526] border border-slate-700/80 shadow-2xl overflow-hidden"
        onClick={e => e.stopPropagation()}
      >
        {/* Top Modal Header */}
        <div className="px-5 py-4 border-b border-slate-800 bg-[#0d1729] flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-sky-500/15 border border-sky-500/30 flex items-center justify-center shrink-0">
              <GraduationCap className="w-5 h-5 text-sky-400" />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={`inline-flex items-center px-2 py-0.5 rounded border text-[10px] font-mono font-semibold uppercase tracking-wider ${severityBadgeClass}`}
                >
                  {showLibrary ? 'CASE LIBRARY' : currentCard.badge}
                </span>
              </div>
              <h2 className="text-sm sm:text-base font-semibold text-slate-100 mt-1 truncate">
                {showLibrary ? 'Chief Engineer Troubleshooting & Learning Library' : currentCard.title}
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <span
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#070d18] border border-slate-800 text-[11px] font-mono tabular-nums text-emerald-300"
              title="Complete the Quick Check inside each card to collect badges"
            >
              <Award className="w-3.5 h-3.5 text-emerald-400" />
              <span>
                {masteredQuizIds.length}/{totalCards}
              </span>
            </span>

            <button
              type="button"
              onClick={() => setShowLibrary(prev => !prev)}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-xs font-medium transition-colors ${
                showLibrary
                  ? 'bg-sky-500/20 border-sky-500/45 text-sky-300'
                  : 'bg-[#070d18] border-slate-700 hover:border-slate-500 text-slate-300'
              }`}
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span>{showLibrary ? 'Back to Card' : 'All Cards'}</span>
            </button>

            <button
              type="button"
              onClick={closeEducationModal}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-100 hover:bg-slate-800 transition-colors"
              aria-label="Close modal"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Scrollable Body */}
        <div className="p-5 overflow-y-auto space-y-4">
          {showLibrary ? (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-1.5">
                {(
                  [
                    { id: 'all', label: `All (${totalCards})` },
                    { id: 'recent', label: `Recent (${educationHistory.length})` },
                    { id: 'fault', label: 'Faults (12)' },
                    { id: 'protection', label: 'Trips & Protections (6)' },
                    { id: 'operation', label: 'Ops & Drills (5)' },
                  ] as const
                ).map(tab => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setFilter(tab.id)}
                    className={`px-2.5 py-1 rounded-lg border text-xs font-medium transition-colors ${
                      filter === tab.id
                        ? 'bg-sky-500/20 border-sky-500/45 text-sky-300'
                        : 'bg-[#070d18] border-slate-800 text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              {filteredCards.length === 0 ? (
                <div className="rounded-xl border border-slate-800 bg-[#070d18] p-6 text-center text-xs text-slate-400">
                  No recent events recorded yet in this session. Inject a fault, start the engine, or
                  run a drill to build your log!
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {filteredCards.map(item => {
                    const mastered = masteredQuizIds.includes(item.id);
                    const dotColor =
                      item.severity === 'critical'
                        ? 'bg-rose-400'
                        : item.severity === 'warning'
                          ? 'bg-amber-400'
                          : item.severity === 'success'
                            ? 'bg-emerald-400'
                            : 'bg-sky-400';

                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          setShowLibrary(false);
                          openEducationCard(
                            item.id,
                            item.relatedFaultId && activeFaults[item.relatedFaultId]
                              ? 'active'
                              : 'resolved'
                          );
                        }}
                        className={`text-left rounded-xl border p-3 transition-colors hover:border-sky-500/50 ${
                          item.id === currentCard.id
                            ? 'bg-sky-500/10 border-sky-500/45'
                            : 'bg-[#070d18] border-slate-800'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2 min-w-0">
                            <span className={`w-2 h-2 rounded-full shrink-0 ${dotColor}`} />
                            <span className="text-[10px] font-mono uppercase tracking-wider text-slate-400 truncate">
                              {item.category}
                            </span>
                          </div>
                          {mastered && (
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                          )}
                        </div>
                        <div className="text-xs font-semibold text-slate-100 mt-1.5 leading-snug">
                          {item.title}
                        </div>
                        <div className="text-[11px] text-slate-400 mt-1 line-clamp-2">
                          {item.tagline}
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          ) : (
            <>
              {/* Live Status vs Debrief Banner */}
              <div
                className={`rounded-xl border px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs ${
                  isLive
                    ? 'bg-amber-950/30 border-amber-500/35 text-amber-200'
                    : 'bg-emerald-950/30 border-emerald-500/35 text-emerald-200'
                }`}
              >
                <div className="flex items-center gap-2">
                  {isLive ? (
                    <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
                  ) : (
                    <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
                  )}
                  <span className="font-medium">
                    {activeEducationCard?.contextNote ||
                      (isLive
                        ? 'LIVE EVENT — Follow the troubleshooting guide below to stabilize the plant.'
                        : 'DEBRIEF — Review what happened & real shipboard engineering practice.')}
                  </span>
                </div>
              </div>

              {/* 1. What Happened & Live Clues */}
              <div className="rounded-xl bg-[#070d18] border border-slate-800 p-4 space-y-2.5">
                <div className="flex items-center gap-2">
                  <Compass className="w-4 h-4 text-sky-400 shrink-0" />
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-200">
                    What Happened (Physics &amp; Root Cause)
                  </h3>
                </div>
                <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                  {currentCard.whatHappened}
                </p>

                <div className="pt-1">
                  <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
                    Gauges, Visuals &amp; Audio Clues
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {currentCard.whatToNotice.map(clue => (
                      <span
                        key={clue}
                        className="inline-flex items-center px-2.5 py-1 rounded-lg bg-[#0d1729] border border-slate-800 text-[11px] text-slate-300"
                      >
                        {clue}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              {/* 2. Immediate ECR Troubleshooting Steps */}
              <div className="rounded-xl bg-[#070d18] border border-slate-800 p-4 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Wrench className="w-4 h-4 text-amber-400 shrink-0" />
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-200">
                      Immediate ECR Troubleshooting Steps
                    </h3>
                  </div>

                  {relatedFaultActive && currentCard.relatedFaultId && (
                    <button
                      type="button"
                      onClick={() => clearFault(currentCard.relatedFaultId!)}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-semibold transition-colors"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Clear Fault &amp; Debrief</span>
                    </button>
                  )}
                </div>

                <ol className="space-y-2">
                  {currentCard.immediateSteps.map((step, idx) => (
                    <li
                      key={step}
                      className="flex items-start gap-2.5 text-xs sm:text-sm text-slate-200 leading-relaxed"
                    >
                      <span className="w-5 h-5 rounded-md bg-sky-500/15 border border-sky-500/30 text-sky-300 font-mono text-[11px] font-semibold flex items-center justify-center shrink-0 mt-0.5">
                        {idx + 1}
                      </span>
                      <span>{step}</span>
                    </li>
                  ))}
                </ol>
              </div>

              {/* 3. Real-World Shipboard Experience & Prevention */}
              <div className="rounded-xl bg-sky-950/25 border border-sky-500/30 p-4 space-y-2.5">
                <div className="flex items-center gap-2">
                  <GraduationCap className="w-4 h-4 text-sky-300 shrink-0" />
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-sky-200">
                    At Sea — Real Shipboard Experience
                  </h3>
                </div>
                <p className="text-xs sm:text-sm text-slate-200 leading-relaxed">
                  {currentCard.realWorldExperience}
                </p>
                <div className="pt-1 border-t border-sky-500/20 text-[11px] text-sky-200/90 leading-relaxed">
                  <strong className="text-sky-300">Prevention Best Practice: </strong>
                  {currentCard.prevention}
                </div>
              </div>

              {/* 4. Interactive Chief Engineer Check */}
              <QuizSection
                key={currentCard.id}
                card={currentCard}
                alreadyMastered={isMastered}
                onMastered={() => recordQuizMastery(currentCard.id)}
              />
            </>
          )}
        </div>
      </div>
    </div>
  );
}
