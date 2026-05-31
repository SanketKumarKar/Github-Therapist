import { useEffect, useState, useCallback } from "react";
import Markdown from "react-markdown";
import { ChevronLeft, ChevronRight, Loader2 } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

export function PhaseCarousel({
  streamContent,
  status
}: {
  streamContent: string;
  status: string;
}) {
  const [activePhaseIndex, setActivePhaseIndex] = useState(0);

  // Parse stream content into phases
  const parts = streamContent.split(/(### (?:🔥|💀|👔|🎭|💊|⚔️|🏆|🎤|📚|🌟)?\s*Phase \d+.*)/i);
  let phases: { title: string; content: string }[] = [];
  
  if (parts.length <= 1 && streamContent.trim()) {
    phases = [{ title: "Initializing...", content: streamContent }];
  } else {
    for (let i = 1; i < parts.length; i += 2) {
      phases.push({ 
        title: parts[i].replace('###', '').trim(), 
        content: parts[i+1]?.trim() || '' 
      });
    }
  }

  // Auto-advance to the latest phase when diagnosing
  useEffect(() => {
    if (status === 'diagnosing' && phases.length > 0) {
      setActivePhaseIndex(phases.length - 1);
    } else if (status === 'complete') {
      setActivePhaseIndex(0);
    }
  }, [phases.length, status]);

  const handlePrev = useCallback(() => setActivePhaseIndex(p => Math.max(0, p - 1)), []);
  const handleNext = useCallback(() => setActivePhaseIndex(p => Math.min(phases.length - 1, p + 1)), [phases.length]);

  // Keyboard navigation
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (status !== 'complete' && status !== 'diagnosing') return;
      if (e.key === 'ArrowLeft') handlePrev();
      if (e.key === 'ArrowRight') handleNext();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [status, handlePrev, handleNext]);

  if (status === 'idle' || status === 'fetching_github') {
    return (
      <div className="flex-1 bg-slate-900 border-2 border-slate-900 flex flex-col justify-center items-center shadow-[4px_4px_0px_0px_rgba(15,23,42,1)] h-full min-h-[300px] relative overflow-hidden">
        {status === 'fetching_github' ? (
          <>
            <div className="scan-line" />
            <Loader2 className="w-10 h-10 text-slate-500 animate-spin mb-4" />
          </>
        ) : (
          <div className="w-10 h-10 border-2 border-slate-700 rounded-full mb-4 animate-pulse" />
        )}
        <p className="text-slate-500 font-mono animate-pulse uppercase tracking-widest text-sm">
          {status === 'fetching_github' ? 'Scanning GitHub vitals...' : 'Awaiting Input'}
        </p>
        {status === 'idle' && (
          <p className="text-slate-700 font-mono text-xs mt-3 max-w-xs text-center">
            Dr. Octocat is ready. Enter a username above to begin your session.
          </p>
        )}
      </div>
    );
  }

  const currentPhase = phases[activePhaseIndex];

  return (
    <div className="flex-1 flex flex-col h-full min-h-[300px] relative">
      <div className="flex justify-between items-center mb-4">
        <h3 className="font-bold uppercase tracking-widest text-slate-500 text-sm">Diagnostic Phases</h3>
        <div className="flex items-center gap-3">
          {/* Phase indicator dots */}
          <div className="hidden sm:flex items-center gap-1.5">
            {phases.map((_, i) => (
              <button
                key={i}
                onClick={() => setActivePhaseIndex(i)}
                className={`w-2.5 h-2.5 border transition-all ${
                  i === activePhaseIndex 
                    ? 'bg-red-500 border-red-600 phase-dot-active' 
                    : i < activePhaseIndex 
                      ? 'bg-slate-900 border-slate-900' 
                      : 'bg-slate-200 border-slate-300'
                }`}
                title={`Phase ${i + 1}`}
              />
            ))}
          </div>
          <p className="text-xs font-mono font-bold text-slate-400 bg-white border-2 border-slate-900 px-2 py-0.5 shadow-[2px_2px_0px_0px_rgba(15,23,42,1)]">
             {phases.length > 0 ? `${activePhaseIndex + 1} / ${phases.length}` : '0 / 0'}
          </p>
          <div className="flex gap-1">
            <button 
              onClick={handlePrev} 
              disabled={activePhaseIndex === 0}
              className="bg-white border-2 border-slate-900 p-1 hover:bg-slate-100 disabled:opacity-50 disabled:cursor-not-allowed shadow-[2px_2px_0px_0px_rgba(15,23,42,1)] transition-all active:translate-y-0.5 active:shadow-[0px_0px_0px_0px_rgba(15,23,42,1)]"
            >
              <ChevronLeft className="w-4 h-4 text-slate-900" />
            </button>
            <button 
              onClick={handleNext} 
              disabled={phases.length === 0 || activePhaseIndex === phases.length - 1}
              className="bg-white border-2 border-slate-900 p-1 hover:bg-slate-100 disabled:opacity-50 disabled:cursor-not-allowed shadow-[2px_2px_0px_0px_rgba(15,23,42,1)] transition-all active:translate-y-0.5 active:shadow-[0px_0px_0px_0px_rgba(15,23,42,1)]"
            >
              <ChevronRight className="w-4 h-4 text-slate-900" />
            </button>
          </div>
        </div>
      </div>

      <div className="flex-1 relative overflow-hidden bg-white border-2 border-slate-900 shadow-[4px_4px_0px_0px_rgba(15,23,42,1)]">
        <div className="absolute inset-x-0 top-0 h-2 bg-gradient-to-r from-red-500 via-amber-500 to-emerald-500" />
        
        <AnimatePresence mode="wait">
          {currentPhase ? (
              <motion.div
              key={activePhaseIndex}
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              transition={{ duration: 0.2 }}
              drag="x"
              dragConstraints={{ left: 0, right: 0 }}
              dragElastic={0.2}
              onDragEnd={(_e, { offset, velocity }) => {
                const swipe = Math.abs(offset.x) * velocity.x;
                if (swipe < -100) {
                  handleNext();
                } else if (swipe > 100) {
                  handlePrev();
                }
              }}
              className="p-6 h-full flex flex-col w-full absolute inset-0 cursor-grab active:cursor-grabbing"
            >
              <h2 className="text-xl font-bold font-display uppercase border-b-2 border-slate-100 pb-3 mb-4 text-slate-900 shrink-0">
                {currentPhase.title}
              </h2>
              <div className="flex-1 overflow-y-auto pr-2" onPointerDownCapture={(e) => e.stopPropagation()}>
                <div className="markdown-body prose prose-slate max-w-none text-sm font-medium leading-relaxed prose-p:mb-4 prose-headings:font-display prose-headings:font-bold prose-headings:uppercase prose-pre:bg-slate-900 prose-pre:text-slate-100 prose-pre:border-2 prose-pre:border-slate-900 prose-li:marker:text-slate-900">
                  <Markdown>{currentPhase.content}</Markdown>
                  {status === 'diagnosing' && activePhaseIndex === phases.length - 1 && (
                    <span className="inline-block w-2.5 h-4 bg-red-500 ml-1 cursor-blink align-middle" />
                  )}
                </div>
              </div>
            </motion.div>
          ) : (
            <div className="p-6 h-full flex flex-col items-center justify-center text-slate-400 font-mono text-sm uppercase tracking-widest">
              <Loader2 className="w-6 h-6 animate-spin mb-3" />
              Processing data stream...
            </div>
          )}
        </AnimatePresence>
      </div>

      {/* Keyboard hint */}
      {status === 'complete' && phases.length > 1 && (
        <p className="text-[10px] text-slate-400 font-mono mt-2 text-right">
          ← → arrow keys to navigate • swipe to browse
        </p>
      )}
    </div>
  );
}
