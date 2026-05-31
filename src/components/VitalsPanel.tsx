import { useEffect, useState } from "react";
import { Activity, Search, Calendar, GitBranch, Zap } from "lucide-react";
import { GithubMetrics } from "../types";
import { ContributionHeatmap } from "./ContributionHeatmap";

// Animated counter hook
function useAnimatedCount(target: number, duration = 800) {
  const [count, setCount] = useState(0);
  useEffect(() => {
    if (target === 0) { setCount(0); return; }
    const start = 0;
    const startTime = Date.now();
    const tick = () => {
      const elapsed = Date.now() - startTime;
      const progress = Math.min(elapsed / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3); // ease-out cubic
      setCount(Math.round(start + (target - start) * eased));
      if (progress < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }, [target, duration]);
  return count;
}

function getSeverityColor(value: number, thresholds: [number, number]): string {
  if (value <= thresholds[0]) return 'text-emerald-600';
  if (value <= thresholds[1]) return 'text-amber-500';
  return 'text-red-600';
}

function getHealthColor(score: number): string {
  if (score >= 70) return 'text-emerald-600';
  if (score >= 40) return 'text-amber-500';
  return 'text-red-600';
}

function getHealthBorderColor(score: number): string {
  if (score >= 70) return 'border-emerald-600';
  if (score >= 40) return 'border-amber-500';
  return 'border-red-600';
}

export function VitalsPanel({
  metrics,
  status
}: {
  metrics: GithubMetrics | null;
  status: string;
}) {
  const animRepos = useAnimatedCount(metrics?.repoCount || 0);
  const animStars = useAnimatedCount(metrics?.stars || 0);
  const animHealth = useAnimatedCount(metrics?.healthScore || 0);
  const animFollowers = useAnimatedCount(metrics?.followers || 0);

  if (!metrics && status === 'idle') {
    return (
      <div className="flex-1 flex flex-col items-center justify-center text-slate-400 font-mono text-sm border-2 border-slate-900 bg-white p-8 shadow-[4px_4px_0px_0px_rgba(15,23,42,1)]">
        <Activity className="w-12 h-12 mb-4 opacity-50" />
        <p className="font-bold">AWAITING PATIENT DATA</p>
        <p className="text-xs opacity-50 mt-2">Enter a GitHub username to begin analysis.</p>
      </div>
    );
  }

  if (status === 'fetching_github') {
    return (
      <div className="flex-1 flex flex-col items-center justify-center text-red-600 font-mono text-sm border-2 border-slate-900 bg-white p-8 shadow-[4px_4px_0px_0px_rgba(15,23,42,1)] overflow-hidden relative">
        <div className="scan-line" />
        <Search className="w-12 h-12 mb-4 animate-bounce" />
        <p className="font-bold tracking-widest uppercase">Retrieving Vitals...</p>
        <p className="text-xs text-slate-400 mt-2 animate-pulse">Scanning GitHub servers</p>
      </div>
    );
  }

  if (!metrics) return null;

  const fatalityRate = Math.round((metrics.abandonedRepos / Math.max(metrics.repoCount, 1)) * 100);
  const accountAge = Math.round((Date.now() - new Date(metrics.createdAt).getTime()) / (365.25 * 24 * 60 * 60 * 1000));

  return (
    <>
      {/* PATIENT PROFILE CARD */}
      <div className="bg-white border-2 border-slate-900 p-5 shadow-[4px_4px_0px_0px_rgba(15,23,42,1)] shrink-0">
        <div className="flex justify-between items-start mb-4">
          <div className="flex-1 min-w-0">
            <p className="text-xs uppercase font-bold text-slate-400">Patient Name</p>
            <h2 className="text-2xl font-bold truncate">@{metrics.username}</h2>
            {metrics.bio && (
              <p className="text-xs text-slate-500 mt-1 line-clamp-2 italic">"{metrics.bio}"</p>
            )}
          </div>
          <img 
            src={metrics.avatar} 
            alt="Avatar" 
            className="w-14 h-14 bg-slate-200 border-2 border-slate-900 grayscale hover:grayscale-0 transition-all duration-300 object-cover pulse-ring ml-3 shrink-0" 
          />
        </div>
        <div className="grid grid-cols-3 gap-3 border-t border-slate-100 pt-4">
          <div>
            <p className="text-[10px] uppercase font-bold text-slate-400">Name</p>
            <p className="font-semibold text-sm truncate">{metrics.name || 'Unknown'}</p>
          </div>
          <div>
            <p className="text-[10px] uppercase font-bold text-slate-400">Followers</p>
            <p className="font-semibold text-sm count-up">{animFollowers}</p>
          </div>
          <div>
            <p className="text-[10px] uppercase font-bold text-slate-400 flex items-center gap-1"><Calendar className="w-3 h-3" /> Age</p>
            <p className="font-semibold text-sm">{accountAge}y</p>
          </div>
        </div>
      </div>

      {/* GITHUB HEALTH SCORE — BIG DISPLAY */}
      <div className={`bg-white border-2 border-slate-900 p-5 shadow-[4px_4px_0px_0px_rgba(15,23,42,1)] shrink-0`}>
        <p className="text-[10px] uppercase font-bold text-slate-400 mb-2">GitHub Health Score</p>
        <div className="flex items-center gap-4">
          <div className={`text-5xl font-black ${getHealthColor(metrics.healthScore)} count-up`}>
            {animHealth}
          </div>
          <div className="flex-1">
            <div className="w-full h-3 bg-slate-100 border border-slate-200">
              <div
                className={`h-full transition-all duration-1000 ease-out ${
                  metrics.healthScore >= 70 ? 'bg-emerald-500' : metrics.healthScore >= 40 ? 'bg-amber-500' : 'bg-red-500'
                }`}
                style={{ width: `${metrics.healthScore}%` }}
              />
            </div>
            <p className="text-[10px] text-slate-400 mt-1 font-mono">
              {metrics.healthScore >= 70 ? 'STABLE' : metrics.healthScore >= 40 ? 'CONCERNING' : 'CRITICAL'} CONDITION
            </p>
          </div>
        </div>
      </div>

      {/* VITAL METRICS BENTO */}
      <div className="flex-1 grid grid-cols-2 gap-4">
        <div className="bg-white border-2 border-slate-900 p-4 flex flex-col justify-between shadow-[4px_4px_0px_0px_rgba(15,23,42,1)]">
          <p className="text-[10px] uppercase font-bold text-slate-400">Total Repos</p>
          <div className="text-3xl font-black text-slate-900 count-up">{animRepos}</div>
        </div>
        
        <div className="bg-white border-2 border-slate-900 p-4 flex flex-col justify-between shadow-[4px_4px_0px_0px_rgba(15,23,42,1)]">
          <p className="text-[10px] uppercase font-bold text-slate-400">Stars</p>
          <div className="text-3xl font-black text-slate-900 count-up">{animStars}</div>
        </div>

        <div className="bg-white border-2 border-slate-900 p-4 flex flex-col justify-between shadow-[4px_4px_0px_0px_rgba(15,23,42,1)]">
          <p className="text-[10px] uppercase font-bold text-slate-400">Fatality Rate</p>
          <div className="flex items-baseline gap-1">
             <div className={`text-3xl font-black ${getSeverityColor(fatalityRate, [30, 60])}`}>{fatalityRate}%</div>
          </div>
          <p className="text-[10px] leading-tight text-slate-500 italic">Abandoned within 6 mos.</p>
        </div>

        <div className="bg-white border-2 border-slate-900 p-4 flex flex-col justify-between shadow-[4px_4px_0px_0px_rgba(15,23,42,1)]">
          <p className="text-[10px] uppercase font-bold text-slate-400">README Quality</p>
          <div className={`text-3xl font-black ${metrics.readmeScore >= 7 ? 'text-emerald-600' : metrics.readmeScore >= 4 ? 'text-amber-500' : 'text-red-500'}`}>
            {metrics.readmeScore}<span className="text-sm text-slate-300 italic">/10</span>
          </div>
          <p className="text-[10px] leading-tight text-slate-500 italic">Real score from top repos.</p>
        </div>

        {/* Recent activity card */}
        <div className="bg-white border-2 border-slate-900 p-4 flex flex-col justify-between shadow-[4px_4px_0px_0px_rgba(15,23,42,1)]">
          <p className="text-[10px] uppercase font-bold text-slate-400 flex items-center gap-1"><Zap className="w-3 h-3" /> Recent (30d)</p>
          <div className="text-3xl font-black text-slate-900">{metrics.recentCommits}</div>
          <p className="text-[10px] leading-tight text-slate-500 italic">commits this month</p>
        </div>

        {/* Top day card */}
        <div className="bg-white border-2 border-slate-900 p-4 flex flex-col justify-between shadow-[4px_4px_0px_0px_rgba(15,23,42,1)]">
          <p className="text-[10px] uppercase font-bold text-slate-400 flex items-center gap-1"><GitBranch className="w-3 h-3" /> Peak Day</p>
          <div className="text-lg font-black text-slate-900 truncate">{metrics.topDay}</div>
          <p className="text-[10px] leading-tight text-slate-500 italic">most active day</p>
        </div>

        {/* Side Project Graveyard */}
        <div className="col-span-2 bg-slate-900 text-emerald-400 p-4 font-mono text-xs border-2 border-slate-900 shadow-[4px_4px_0px_0px_rgba(15,23,42,1)] flex flex-col min-h-[120px]">
          <p className="mb-2 border-b border-emerald-900 pb-1 font-bold">SIDE PROJECT GRAVEYARD</p>
          <div className="space-y-1 opacity-80 flex-1 overflow-y-auto pr-1">
             <p>- {metrics.worstRepoName} <span className="text-red-400">(Decomposing)</span></p>
             {metrics.languages.slice(0, 4).map((lang, i) => (
                <p key={i}>- {lang.toLowerCase()}_project <span className="text-amber-400">(Abandoned)</span></p>
             ))}
          </div>
          <p className="mt-2 pt-2 border-t border-emerald-900 text-amber-500">⏱ Avg gap: {metrics.commitGap} days between commits</p>
        </div>
      </div>

      {/* Contribution Heatmap */}
      <ContributionHeatmap contributionData={metrics.contributionData} />

      {/* Languages */}
      <div className="bg-white border-2 border-slate-900 p-4 shadow-[4px_4px_0px_0px_rgba(15,23,42,1)] shrink-0">
        <p className="text-[10px] uppercase font-bold text-slate-400 mb-2">Language Arsenal</p>
        <div className="flex flex-wrap gap-1.5">
          {metrics.languages.map((lang, i) => (
            <span key={i} className="px-2 py-0.5 text-xs font-mono font-bold bg-slate-100 border border-slate-300 text-slate-700">
              {lang}
            </span>
          ))}
        </div>
      </div>
    </>
  );
}
