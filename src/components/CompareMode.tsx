import { useState } from "react";
import { Swords, Loader2 } from "lucide-react";
import { motion } from "framer-motion";
import Markdown from "react-markdown";
import { GithubMetrics } from "../types";

interface Props {
  onBack: () => void;
}

export function CompareMode({ onBack }: Props) {
  const [usernameA, setUsernameA] = useState('');
  const [usernameB, setUsernameB] = useState('');
  const [language, setLanguage] = useState<'english' | 'hinglish'>('english');
  const [status, setStatus] = useState<'idle' | 'loading' | 'streaming' | 'complete' | 'error'>('idle');
  const [metricsA, setMetricsA] = useState<GithubMetrics | null>(null);
  const [metricsB, setMetricsB] = useState<GithubMetrics | null>(null);
  const [streamContent, setStreamContent] = useState('');

  const handleCompare = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!usernameA.trim() || !usernameB.trim()) return;

    setStatus('loading');
    setMetricsA(null);
    setMetricsB(null);
    setStreamContent('');

    try {
      const res = await fetch('/api/compare', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ usernameA: usernameA.trim(), usernameB: usernameB.trim(), language })
      });

      if (!res.body) throw new Error('No stream body');

      const reader = res.body.getReader();
      const decoder = new TextDecoder('utf-8');
      let done = false;
      let fullText = '';

      while (!done) {
        const { value, done: readerDone } = await reader.read();
        done = readerDone;
        if (value) {
          const chunk = decoder.decode(value);
          const lines = chunk.split('\n');
          for (const line of lines) {
            if (line.startsWith('data: ') && line !== 'data: [DONE]') {
              try {
                const data = JSON.parse(line.replace('data: ', ''));
                if (data.type === 'metrics') {
                  setMetricsA(data.metricsA);
                  setMetricsB(data.metricsB);
                  setStatus('streaming');
                } else if (data.content) {
                  fullText += data.content;
                  setStreamContent(fullText);
                  if (status !== 'streaming') setStatus('streaming');
                } else if (data.error) {
                  throw new Error(data.error);
                }
              } catch (err: any) {
                if (err.message && !err.message.includes('JSON')) throw err;
              }
            }
          }
        }
      }
      setStatus('complete');
    } catch (error: any) {
      setStatus('error');
      setStreamContent(`> SYSTEM ERROR: ${error.message}`);
    }
  };

  function StatBar({ label, valueA, valueB, unit }: { label: string; valueA: number; valueB: number; unit?: string }) {
    const max = Math.max(valueA, valueB, 1);
    const pctA = (valueA / max) * 100;
    const pctB = (valueB / max) * 100;
    const winnerA = valueA > valueB;
    const winnerB = valueB > valueA;

    return (
      <div className="mb-3">
        <p className="text-[10px] uppercase font-bold text-slate-400 mb-1">{label}</p>
        <div className="flex items-center gap-3">
          <span className={`text-xs font-mono font-bold w-12 text-right ${winnerA ? 'text-emerald-600' : 'text-slate-500'}`}>
            {valueA}{unit}
          </span>
          <div className="flex-1 flex gap-1 h-4">
            <div className="flex-1 bg-slate-100 border border-slate-200 flex justify-end overflow-hidden">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${pctA}%` }}
                transition={{ duration: 0.8, ease: "easeOut" }}
                className={`h-full ${winnerA ? 'bg-emerald-500' : 'bg-slate-400'}`}
              />
            </div>
            <div className="flex-1 bg-slate-100 border border-slate-200 flex justify-start overflow-hidden">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${pctB}%` }}
                transition={{ duration: 0.8, ease: "easeOut" }}
                className={`h-full ${winnerB ? 'bg-red-500' : 'bg-slate-400'}`}
              />
            </div>
          </div>
          <span className={`text-xs font-mono font-bold w-12 ${winnerB ? 'text-red-600' : 'text-slate-500'}`}>
            {valueB}{unit}
          </span>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6 h-full">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Swords className="w-6 h-6 text-red-600" />
          <h2 className="text-xl font-black uppercase tracking-tight">Head-to-Head</h2>
        </div>
        <button
          onClick={onBack}
          className="text-xs font-bold uppercase tracking-wider text-slate-500 hover:text-slate-900 transition-colors"
        >
          ← Back to Solo
        </button>
      </div>

      {/* Input form */}
      <form onSubmit={handleCompare} className="grid grid-cols-1 md:grid-cols-[1fr_auto_1fr_auto] gap-3 items-end">
        <div>
          <label className="text-[10px] uppercase font-bold text-slate-400 block mb-1">Player A</label>
          <input
            type="text"
            value={usernameA}
            onChange={(e) => setUsernameA(e.target.value)}
            disabled={status === 'loading' || status === 'streaming'}
            className="w-full bg-white border-2 border-slate-900 p-3 text-sm font-mono focus:outline-none focus:shadow-[4px_4px_0px_0px_rgba(15,23,42,1)] transition-all disabled:opacity-50"
            placeholder="username_1"
            required
          />
        </div>
        <div className="hidden md:flex items-center justify-center">
          <span className="text-2xl font-black text-red-600 vs-glow">VS</span>
        </div>
        <div>
          <label className="text-[10px] uppercase font-bold text-slate-400 block mb-1">Player B</label>
          <input
            type="text"
            value={usernameB}
            onChange={(e) => setUsernameB(e.target.value)}
            disabled={status === 'loading' || status === 'streaming'}
            className="w-full bg-white border-2 border-slate-900 p-3 text-sm font-mono focus:outline-none focus:shadow-[4px_4px_0px_0px_rgba(15,23,42,1)] transition-all disabled:opacity-50"
            placeholder="username_2"
            required
          />
        </div>
        <button
          type="submit"
          disabled={status === 'loading' || status === 'streaming'}
          className="bg-red-600 hover:bg-red-700 text-white font-bold px-6 py-3 text-xs tracking-wider uppercase transition-colors disabled:opacity-50 border-2 border-red-800 shadow-[4px_4px_0px_0px_rgba(127,29,29,1)] active:translate-y-0.5 active:shadow-[0px_0px_0px_0px_rgba(127,29,29,1)]"
        >
          {status === 'loading' ? <Loader2 className="w-4 h-4 animate-spin mx-auto" /> : 'FIGHT'}
        </button>
      </form>

      {/* Language toggle */}
      <div className="flex items-center gap-2">
        <span className="text-[10px] uppercase font-bold text-slate-400">Language:</span>
        <div className="flex bg-slate-200 border-2 border-slate-900 shadow-[2px_2px_0px_0px_rgba(15,23,42,1)] p-0.5">
          <button
            type="button"
            onClick={() => setLanguage('english')}
            className={`px-3 py-1 text-xs font-bold uppercase transition-colors ${language === 'english' ? 'bg-slate-900 text-white' : 'text-slate-500 hover:text-slate-900'}`}
          >
            EN
          </button>
          <button
            type="button"
            onClick={() => setLanguage('hinglish')}
            className={`px-3 py-1 text-xs font-bold uppercase transition-colors ${language === 'hinglish' ? 'bg-slate-900 text-white' : 'text-slate-500 hover:text-slate-900'}`}
          >
            HI
          </button>
        </div>
      </div>

      {/* Results */}
      <div className="flex-1 min-h-0 overflow-y-auto">
        {status === 'idle' && (
          <div className="h-full flex flex-col items-center justify-center text-slate-400 border-2 border-slate-900 bg-white p-12 shadow-[4px_4px_0px_0px_rgba(15,23,42,1)]">
            <Swords className="w-16 h-16 mb-4 opacity-30" />
            <p className="font-bold uppercase tracking-widest text-sm">Enter two usernames to begin</p>
            <p className="text-xs mt-2 opacity-50">May the best dev win.</p>
          </div>
        )}

        {status === 'loading' && (
          <div className="h-full flex flex-col items-center justify-center text-red-600 border-2 border-slate-900 bg-white p-12 shadow-[4px_4px_0px_0px_rgba(15,23,42,1)] relative overflow-hidden">
            <div className="scan-line" />
            <Loader2 className="w-12 h-12 animate-spin mb-4" />
            <p className="font-bold uppercase tracking-widest text-sm">Fetching both profiles...</p>
          </div>
        )}

        {(status === 'streaming' || status === 'complete' || status === 'error') && (
          <div className="space-y-6">
            {/* Stat comparison bars */}
            {metricsA && metricsB && (
              <div className="bg-white border-2 border-slate-900 p-5 shadow-[4px_4px_0px_0px_rgba(15,23,42,1)]">
                <div className="flex justify-between items-center mb-4">
                  <div className="flex items-center gap-3">
                    <img src={metricsA.avatar} alt="" className="w-8 h-8 border-2 border-slate-900 grayscale" />
                    <span className="font-bold text-sm text-emerald-700">@{metricsA.username}</span>
                  </div>
                  <span className="text-xl font-black text-red-600 vs-glow">VS</span>
                  <div className="flex items-center gap-3">
                    <span className="font-bold text-sm text-red-700">@{metricsB.username}</span>
                    <img src={metricsB.avatar} alt="" className="w-8 h-8 border-2 border-slate-900 grayscale" />
                  </div>
                </div>
                <StatBar label="Health Score" valueA={metricsA.healthScore} valueB={metricsB.healthScore} />
                <StatBar label="Stars" valueA={metricsA.stars} valueB={metricsB.stars} />
                <StatBar label="Repos" valueA={metricsA.repoCount} valueB={metricsB.repoCount} />
                <StatBar label="Followers" valueA={metricsA.followers} valueB={metricsB.followers} />
                <StatBar label="Recent Commits (30d)" valueA={metricsA.recentCommits} valueB={metricsB.recentCommits} />
                <StatBar label="README Score" valueA={metricsA.readmeScore} valueB={metricsB.readmeScore} unit="/10" />
              </div>
            )}

            {/* AI Verdict stream */}
            <div className="bg-white border-2 border-slate-900 p-6 shadow-[4px_4px_0px_0px_rgba(15,23,42,1)]">
              <div className="absolute inset-x-0 top-0 h-2 bg-gradient-to-r from-emerald-500 via-red-500 to-amber-500" />
              <div className="markdown-body prose prose-slate max-w-none text-sm font-medium leading-relaxed prose-headings:font-display prose-headings:font-bold prose-headings:uppercase">
                <Markdown>{streamContent}</Markdown>
                {status === 'streaming' && (
                  <span className="inline-block w-2.5 h-4 bg-red-500 ml-1 cursor-blink align-middle" />
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
