import { useMemo } from "react";
import { GithubMetrics } from "../types";
import { Share2, Download } from "lucide-react";

export function DiagnosisCard({
  metrics,
  status,
  streamContent,
  onShare
}: {
  metrics: GithubMetrics | null;
  status: string;
  streamContent: string;
  onShare: () => void;
}) {
  if (status !== 'complete' || !metrics) return null;

  const confidence = Math.max(10, Math.min(99, 100 - metrics.abandonedRepos * 2 - (metrics.commitGap > 10 ? 20 : 0)));

  // Extract archetype from AI response
  const archetype = useMemo(() => {
    const match = streamContent.match(/\*\*(?:Title|Archetype)\*\*:\s*\*?\*?([^\*\n]+)/i) 
      || streamContent.match(/(?:Title|Archetype):\s*\*?\*?"?([^\*\n]+)"?\*?\*?/i);
    return match?.[1]?.trim() || 'Under Analysis';
  }, [streamContent]);

  // Extract recovery steps from Phase 5
  const recoverySteps = useMemo(() => {
    const phase5Match = streamContent.match(/Phase 5[^]*$/i);
    if (!phase5Match) return [];
    const steps = phase5Match[0].match(/\d+\.\s+\*?\*?(.+?)(?:\*?\*?\n|$)/g);
    if (!steps) return [];
    return steps.slice(0, 5).map(s => 
      s.replace(/^\d+\.\s+/, '').replace(/\*\*/g, '').trim()
    );
  }, [streamContent]);

  return (
    <div className="grid grid-cols-1 md:grid-cols-12 gap-6 shrink-0 mt-0">
      {/* Recovery Plan */}
      <div className="md:col-span-7 bg-white border-2 border-slate-900 p-5 shadow-[4px_4px_0px_0px_rgba(15,23,42,1)] overflow-y-auto hidden md:block max-h-56">
        <div className="flex justify-between items-center mb-3">
           <p className="text-xs uppercase font-bold text-slate-400">💊 30-Day Recovery Plan</p>
           <button 
             onClick={onShare}
             className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-400 hover:text-red-600 transition-colors group" 
             title="Share Diagnosis"
           >
             <Share2 className="w-4 h-4 group-hover:scale-110 transition-transform" /> Share
           </button>
        </div>
        <div className="space-y-3">
          {recoverySteps.length > 0 ? (
            recoverySteps.map((step, i) => (
              <div key={i} className="flex gap-4">
                <div className="w-8 h-8 rounded-full border-2 border-slate-900 flex items-center justify-center font-bold text-xs shrink-0 bg-slate-50">
                  {String(i + 1).padStart(2, '0')}
                </div>
                <p className="text-sm font-medium text-slate-800 leading-relaxed">{step}</p>
              </div>
            ))
          ) : (
            <>
              <div className="flex gap-4">
                <div className="w-8 h-8 rounded-full border-2 border-slate-900 flex items-center justify-center font-bold text-xs shrink-0">01</div>
                <p className="text-sm font-medium text-slate-800">Check the Prescription phase above for your personalized plan</p>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Hiring Confidence + Archetype */}
      <div className="md:col-span-5 flex flex-col gap-4">
        <div className="bg-emerald-50 border-2 border-emerald-900 p-5 flex flex-col justify-center items-center text-center shadow-[4px_4px_0px_0px_rgba(6,78,59,1)]">
          <p className="text-[10px] uppercase font-bold text-emerald-800 mb-2">Hiring Confidence</p>
          <div className="relative w-24 h-24 flex items-center justify-center">
             <svg className="absolute w-full h-full transform -rotate-90">
                <circle cx="48" cy="48" r="42" stroke="currentColor" strokeWidth="7" fill="transparent" className="text-emerald-200" />
                <circle cx="48" cy="48" r="42" stroke="currentColor" strokeWidth="7" fill="transparent" strokeDasharray="264" strokeDashoffset={264 - (264 * confidence) / 100} className="text-emerald-600 transition-all duration-1000 ease-out" strokeLinecap="square" />
             </svg>
             <span className="text-2xl font-black text-emerald-900">{confidence}%</span>
          </div>
          <p className="text-[10px] text-emerald-700 mt-2 font-bold uppercase tracking-wider">
            {confidence >= 70 ? '✅ Mostly Hireable' : confidence >= 50 ? '⚠️ Stable but risky' : '🚩 Unhireable'}
          </p>
        </div>

        {/* Archetype badge */}
        <div className="bg-slate-900 text-white border-2 border-slate-900 p-4 shadow-[4px_4px_0px_0px_rgba(15,23,42,1)] text-center">
          <p className="text-[10px] uppercase font-bold text-slate-500 mb-1">🎭 Developer Archetype</p>
          <p className="text-lg font-black tracking-tight">{archetype}</p>
        </div>
      </div>
    </div>
  );
}
