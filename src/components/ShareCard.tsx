import { useRef } from "react";
import { Download, Twitter, Instagram, X } from "lucide-react";
import { GithubMetrics } from "../types";
import html2canvas from "html2canvas";

interface Props {
  metrics: GithubMetrics;
  archetype: string;
  onClose: () => void;
}

export function ShareCard({ metrics, archetype, onClose }: Props) {
  const cardRef = useRef<HTMLDivElement>(null);

  const confidence = Math.max(10, Math.min(99, 100 - metrics.abandonedRepos * 2 - (metrics.commitGap > 10 ? 20 : 0)));

  const handleDownload = async () => {
    if (!cardRef.current) return;
    try {
      const canvas = await html2canvas(cardRef.current, {
        backgroundColor: '#0f172a',
        scale: 2,
        useCORS: true,
        allowTaint: true,
        logging: false
      });
      const link = document.createElement('a');
      link.download = `github-therapy-${metrics.username}.png`;
      link.href = canvas.toDataURL('image/png');
      link.click();
    } catch (err) {
      console.error('Screenshot failed:', err);
    }
  };

  const shareText = `🩺 My GitHub Therapy Report:
🏥 Health Score: ${metrics.healthScore}/100
🎭 Archetype: ${archetype || 'Under Analysis'}
👔 Hiring Confidence: ${confidence}%

Get diagnosed at github-therapist.dev`;

  const handleInstagram = async () => {
    if (!cardRef.current) return;
    try {
      const canvas = await html2canvas(cardRef.current, {
        backgroundColor: '#0f172a',
        scale: 2,
        useCORS: true,
        allowTaint: true,
        logging: false
      });
      
      canvas.toBlob(async (blob) => {
        if (!blob) return;
        const file = new File([blob], 'github-therapy.png', { type: 'image/png' });
        
        // Try native Web Share (mobile)
        if (navigator.share && navigator.canShare && navigator.canShare({ files: [file] })) {
          try {
            await navigator.share({
              files: [file],
              title: 'GitHub Therapy',
              text: shareText
            });
            return;
          } catch (e) {
            console.log('User cancelled share');
          }
        } else {
          // Fallback for desktop: Copy to clipboard
          try {
            await navigator.clipboard.write([
              new ClipboardItem({ 'image/png': blob })
            ]);
            alert('📸 Image copied to clipboard! Paste it directly into an Instagram DM or story.');
          } catch (e) {
            // Ultimate fallback: just download
            const link = document.createElement('a');
            link.download = 'github-therapy-ig.png';
            link.href = URL.createObjectURL(blob);
            link.click();
            alert('📸 Image saved! Open Instagram to upload it.');
          }
        }
      }, 'image/png');
    } catch (err) {
      console.error('Instagram share failed:', err);
    }
  };

  const handleTweet = () => {
    const url = `https://twitter.com/intent/tweet?text=${encodeURIComponent(shareText)}`;
    window.open(url, '_blank');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm" onClick={onClose}>
      <div className="relative max-w-lg w-full" onClick={(e) => e.stopPropagation()}>
        
        {/* Close button */}
        <button onClick={onClose} className="absolute -top-3 -right-3 z-10 bg-white border-2 border-slate-900 p-1.5 shadow-[3px_3px_0px_0px_rgba(15,23,42,1)] hover:bg-red-50 transition-colors">
          <X className="w-4 h-4" />
        </button>

        {/* The card to screenshot */}
        <div ref={cardRef} className="share-card-bg p-8 border-2 border-slate-700">
          {/* Header */}
          <div className="flex items-center gap-2 mb-6">
            <span className="text-2xl">🩺</span>
            <div>
              <h3 className="text-white font-black text-lg tracking-tight">GITHUB THERAPY</h3>
              <p className="text-slate-500 text-[10px] font-mono uppercase">Diagnostic Report Card</p>
            </div>
          </div>

          {/* Patient info */}
          <div className="flex items-center gap-4 mb-6 pb-6 border-b border-slate-700">
            <img 
              src={metrics.avatar} 
              alt="Avatar" 
              className="w-16 h-16 border-2 border-slate-600 grayscale"
              crossOrigin="anonymous"
            />
            <div>
              <p className="text-white font-bold text-xl">@{metrics.username}</p>
              <p className="text-slate-400 text-sm">{metrics.name || 'Anonymous Patient'}</p>
            </div>
          </div>

          {/* Stats grid */}
          <div className="grid grid-cols-3 gap-4 mb-6">
            <div className="text-center">
              <p className="text-3xl font-black text-white">{metrics.healthScore}</p>
              <p className="text-[10px] text-slate-500 uppercase font-bold">Health Score</p>
            </div>
            <div className="text-center">
              <p className="text-3xl font-black text-emerald-400">{confidence}%</p>
              <p className="text-[10px] text-slate-500 uppercase font-bold">Hirability</p>
            </div>
            <div className="text-center">
              <p className="text-3xl font-black text-amber-400">{metrics.stars}</p>
              <p className="text-[10px] text-slate-500 uppercase font-bold">Stars</p>
            </div>
          </div>

          {/* Archetype */}
          <div className="bg-slate-800/50 border border-slate-700 p-4 mb-6 text-center">
            <p className="text-[10px] text-slate-500 uppercase font-bold mb-1">Developer Archetype</p>
            <p className="text-white font-black text-lg">{archetype || '???'}</p>
          </div>

          {/* Bottom stats */}
          <div className="flex justify-between text-xs text-slate-500 font-mono">
            <span>{metrics.repoCount} repos • {metrics.abandonedRepos} abandoned</span>
            <span>{metrics.languages.slice(0, 3).join(' / ')}</span>
          </div>

          {/* Watermark */}
          <div className="mt-4 pt-4 border-t border-slate-800 flex justify-between items-center">
            <p className="text-[10px] text-slate-600 font-mono">github-therapist.dev</p>
            <p className="text-[10px] text-slate-600 font-mono">🩺 Dr. Octocat</p>
          </div>
        </div>

        {/* Action buttons */}
        <div className="flex gap-3 mt-4">
          <button
            onClick={handleDownload}
            className="flex-1 flex items-center justify-center gap-2 bg-white border-2 border-slate-900 p-3 font-bold text-sm uppercase tracking-wider hover:bg-slate-100 shadow-[4px_4px_0px_0px_rgba(15,23,42,1)] transition-all active:translate-y-0.5 active:shadow-[0px_0px_0px_0px_rgba(15,23,42,1)]"
          >
            <Download className="w-4 h-4" /> Save PNG
          </button>
          <button
            onClick={handleInstagram}
            className="flex-1 flex items-center justify-center gap-2 bg-gradient-to-r from-purple-500 via-pink-500 to-orange-500 text-white border-2 border-slate-900 p-3 font-bold text-sm uppercase tracking-wider hover:opacity-90 shadow-[4px_4px_0px_0px_rgba(15,23,42,1)] transition-all active:translate-y-0.5 active:shadow-[0px_0px_0px_0px_rgba(15,23,42,1)]"
          >
            <Instagram className="w-4 h-4" /> Instagram
          </button>
          <button
            onClick={handleTweet}
            className="flex-1 flex items-center justify-center gap-2 bg-slate-900 text-white border-2 border-slate-900 p-3 font-bold text-sm uppercase tracking-wider hover:bg-slate-800 shadow-[4px_4px_0px_0px_rgba(15,23,42,1)] transition-all active:translate-y-0.5 active:shadow-[0px_0px_0px_0px_rgba(15,23,42,1)]"
          >
            <Twitter className="w-4 h-4" /> Tweet
          </button>
        </div>
      </div>
    </div>
  );
}
