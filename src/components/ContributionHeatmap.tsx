import { useMemo } from "react";

interface Props {
  contributionData: Record<string, number>;
}

export function ContributionHeatmap({ contributionData }: Props) {
  const { weeks, maxCount } = useMemo(() => {
    // Build last 12 weeks of dates
    const today = new Date();
    const cells: { date: string; count: number; dayOfWeek: number }[] = [];
    
    for (let i = 83; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(d.getDate() - i);
      const dateStr = d.toISOString().split('T')[0];
      cells.push({
        date: dateStr,
        count: contributionData[dateStr] || 0,
        dayOfWeek: d.getDay()
      });
    }

    // Group into weeks (columns)
    const weeks: typeof cells[] = [];
    let currentWeek: typeof cells = [];
    
    cells.forEach((cell) => {
      if (cell.dayOfWeek === 0 && currentWeek.length > 0) {
        weeks.push(currentWeek);
        currentWeek = [];
      }
      currentWeek.push(cell);
    });
    if (currentWeek.length > 0) weeks.push(currentWeek);

    const maxCount = Math.max(1, ...cells.map(c => c.count));
    return { weeks, maxCount };
  }, [contributionData]);

  function getColor(count: number): string {
    if (count === 0) return 'bg-slate-100 border-slate-200';
    const intensity = count / maxCount;
    if (intensity < 0.25) return 'bg-emerald-200 border-emerald-300';
    if (intensity < 0.5) return 'bg-emerald-400 border-emerald-500';
    if (intensity < 0.75) return 'bg-emerald-600 border-emerald-700';
    return 'bg-emerald-800 border-emerald-900';
  }

  const totalEvents = Object.values(contributionData).reduce((a, b) => a + b, 0);

  return (
    <div className="bg-white border-2 border-slate-900 p-4 shadow-[4px_4px_0px_0px_rgba(15,23,42,1)]">
      <div className="flex justify-between items-center mb-3">
        <p className="text-[10px] uppercase font-bold text-slate-400">Coding Pulse — Last 12 Weeks</p>
        <p className="text-[10px] font-mono font-bold text-emerald-600">{totalEvents} events</p>
      </div>
      
      <div className="flex gap-[3px] justify-center">
        {weeks.map((week, wi) => (
          <div key={wi} className="flex flex-col gap-[3px]">
            {week.map((cell) => (
              <div
                key={cell.date}
                className={`w-[10px] h-[10px] border heatmap-cell ${getColor(cell.count)}`}
                title={`${cell.date}: ${cell.count} events`}
              />
            ))}
          </div>
        ))}
      </div>

      <div className="flex items-center gap-2 mt-3 justify-end">
        <span className="text-[9px] text-slate-400">Less</span>
        <div className="w-[10px] h-[10px] bg-slate-100 border border-slate-200" />
        <div className="w-[10px] h-[10px] bg-emerald-200 border border-emerald-300" />
        <div className="w-[10px] h-[10px] bg-emerald-400 border border-emerald-500" />
        <div className="w-[10px] h-[10px] bg-emerald-600 border border-emerald-700" />
        <div className="w-[10px] h-[10px] bg-emerald-800 border border-emerald-900" />
        <span className="text-[9px] text-slate-400">More</span>
      </div>
    </div>
  );
}
