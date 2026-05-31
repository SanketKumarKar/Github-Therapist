import { useState, useMemo } from 'react';
import { Search, Stethoscope, Languages, Swords } from 'lucide-react';
import { VitalsPanel } from './components/VitalsPanel';
import { PhaseCarousel } from './components/PhaseCarousel';
import { DiagnosisCard } from './components/DiagnosisCard';
import { ShareCard } from './components/ShareCard';
import { CompareMode } from './components/CompareMode';
import { GithubMetrics, ScanStatus, AppMode } from './types';

export default function App() {
  const [username, setUsername] = useState('');
  const [language, setLanguage] = useState<'english' | 'hinglish'>('english');
  const [status, setStatus] = useState<ScanStatus>('idle');
  const [metrics, setMetrics] = useState<GithubMetrics | null>(null);
  const [streamContent, setStreamContent] = useState('');
  const [mode, setMode] = useState<AppMode>('solo');
  const [showShare, setShowShare] = useState(false);

  // Extract archetype for share card
  const archetype = useMemo(() => {
    // Look specifically for "Title:" or "Archetype:" followed by text, ignoring bold markers
    const match = streamContent.match(/\*\*(?:Title|Archetype)\*\*:\s*\*?\*?([^\*\n]+)/i)
      || streamContent.match(/(?:Title|Archetype):\s*\*?\*?"?([^\*\n]+)"?\*?\*?/i);
    return match?.[1]?.trim() || 'Under Analysis';
  }, [streamContent]);

  const handleScan = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username.trim()) return;

    setStatus('fetching_github');
    setMetrics(null);
    setStreamContent('');

    try {
      // 1. Fetch Github Vitals
      const vitalsRes = await fetch(`/api/github/${username}`);
      if (!vitalsRes.ok) throw new Error('Github user not found or API limits reached.');
      const vitalsData = await vitalsRes.json();
      setMetrics(vitalsData);

      // 2. Start Diagnosis Stream
      setStatus('diagnosing');
      const diagRes = await fetch('/api/diagnose', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...vitalsData, language })
      });

      if (!diagRes.body) throw new Error('No stream body');

      const reader = diagRes.body.getReader();
      const decoder = new TextDecoder("utf-8");
      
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
                if (data.content) {
                  fullText += data.content;
                  setStreamContent(fullText);
                } else if (data.error) {
                  fullText += `\n\n[SYSTEM ERROR]: ${data.error}`;
                  setStreamContent(fullText);
                }
              } catch (err) {
                // Ignore parse errors on partial chunks
              }
            }
          }
        }
      }
      
      setStatus('complete');
    } catch (error: any) {
      setStatus('error');
      setStreamContent(`> _ SYSTEM ERROR:\n\n${error.message}\n\nDiagnosis aborted. Dr. Octocat has left the building.`);
    }
  };

  return (
    <div className="min-h-screen text-slate-900 font-sans p-4 md:p-6 overflow-hidden">
      <div className="max-w-[1400px] mx-auto h-[calc(100vh-2rem)] md:h-[calc(100vh-3rem)] flex flex-col gap-5">
        
        {/* Header & Search */}
        <header className="flex flex-col md:flex-row md:items-center justify-between border-b-2 border-slate-900 pb-4 gap-4 shrink-0">
          <div className="shrink-0">
            <h1 className="text-3xl md:text-4xl font-black tracking-tighter uppercase flex items-center gap-3 font-display">
              <Stethoscope className="w-7 h-7 md:w-8 md:h-8 text-red-600" />
              GitHub Therapist <span className="text-red-600 text-lg">®</span>
            </h1>
            <p className="text-[10px] font-mono uppercase tracking-widest text-slate-500 mt-1">
              v3.0 // dr_octocat_protocol // career_intervention_engine
            </p>
          </div>

          <div className="flex items-center gap-3 flex-wrap">
            {/* Mode toggle */}
            <div className="flex bg-slate-200 border-2 border-slate-900 shadow-[2px_2px_0px_0px_rgba(15,23,42,1)] p-0.5">
              <button
                type="button"
                onClick={() => setMode('solo')}
                className={`px-3 py-1.5 text-xs font-bold uppercase transition-colors flex items-center gap-1.5 ${mode === 'solo' ? 'bg-slate-900 text-white' : 'text-slate-500 hover:text-slate-900'}`}
              >
                <Stethoscope className="w-3 h-3" /> Solo
              </button>
              <button
                type="button"
                onClick={() => setMode('compare')}
                className={`px-3 py-1.5 text-xs font-bold uppercase transition-colors flex items-center gap-1.5 ${mode === 'compare' ? 'bg-red-600 text-white' : 'text-slate-500 hover:text-slate-900'}`}
              >
                <Swords className="w-3 h-3" /> VS Mode
              </button>
            </div>

            {/* Language toggle - only in solo mode */}
            {mode === 'solo' && (
              <div className="hidden md:flex items-center gap-2">
                <span className="text-[10px] uppercase font-bold text-slate-400 flex items-center gap-1">
                  <Languages className="w-3 h-3" />
                </span>
                <div className="flex bg-slate-200 border-2 border-slate-900 shadow-[2px_2px_0px_0px_rgba(15,23,42,1)] p-0.5">
                  <button
                    type="button"
                    onClick={() => setLanguage('english')}
                    className={`px-3 py-1.5 text-xs font-bold uppercase transition-colors ${language === 'english' ? 'bg-slate-900 text-white' : 'text-slate-500 hover:text-slate-900'}`}
                  >
                    EN
                  </button>
                  <button
                    type="button"
                    onClick={() => setLanguage('hinglish')}
                    className={`px-3 py-1.5 text-xs font-bold uppercase transition-colors ${language === 'hinglish' ? 'bg-slate-900 text-white' : 'text-slate-500 hover:text-slate-900'}`}
                  >
                    HI
                  </button>
                </div>
              </div>
            )}

            {/* Separator */}
            {mode === 'solo' && <div className="hidden md:block w-px h-8 bg-slate-300" />}
            
            {/* Search - only in solo mode */}
            {mode === 'solo' && (
              <form onSubmit={handleScan} className="relative w-full md:w-72 group">
                <div className="absolute inset-y-0 left-3 flex items-center pointer-events-none">
                  <Search className="h-4 w-4 text-slate-400 group-focus-within:text-slate-900 transition-colors" />
                </div>
                <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  disabled={status === 'fetching_github' || status === 'diagnosing'}
                  className="w-full bg-white border-2 border-slate-900 p-2.5 pl-10 pr-24 text-sm font-mono text-slate-900 focus:outline-none focus:ring-0 focus:shadow-[4px_4px_0px_0px_rgba(15,23,42,1)] transition-all disabled:opacity-50"
                  placeholder="github_username"
                  required
                />
                <button
                  type="submit"
                  disabled={status === 'fetching_github' || status === 'diagnosing'}
                  className="absolute right-1.5 top-1.5 bottom-1.5 bg-slate-900 hover:bg-slate-800 text-white font-bold px-4 text-xs tracking-wider uppercase transition-colors disabled:opacity-50"
                >
                  Analyze
                </button>
              </form>
            )}
          </div>
        </header>

        {/* Main Content */}
        {mode === 'compare' ? (
          <main className="flex-1 min-h-0 overflow-y-auto pb-8">
            <CompareMode onBack={() => setMode('solo')} />
          </main>
        ) : (
          <main className="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-6 min-h-0">
            <div className="lg:col-span-4 flex flex-col gap-5 overflow-y-auto pr-2 pb-8 h-full min-h-0">
              <VitalsPanel metrics={metrics} status={status} />
            </div>

            <div className="lg:col-span-8 flex flex-col gap-5 h-full min-h-0 pb-8 pr-2 w-full lg:max-w-full overflow-y-auto">
              <PhaseCarousel streamContent={streamContent} status={status} />
              <DiagnosisCard 
                metrics={metrics} 
                status={status} 
                streamContent={streamContent}
                onShare={() => setShowShare(true)} 
              />
            </div>
          </main>
        )}

        {/* Footer */}
        <footer className="flex justify-between items-center text-[10px] uppercase font-bold tracking-widest text-slate-400 shrink-0 pb-2">
          <p>© 2025 GitHub Therapy Lab // Not a substitute for actual coding talent.</p>
          <p className="flex gap-4">
            <span className="text-slate-900">🩺 Dr. Octocat × Groq-Llama-70B</span>
          </p>
        </footer>

      </div>

      {/* Share Modal */}
      {showShare && metrics && (
        <ShareCard 
          metrics={metrics} 
          archetype={archetype}
          onClose={() => setShowShare(false)} 
        />
      )}
    </div>
  );
}
