import { Card } from "@/components/ui/Card";
import type { MenstrualCycleResponse } from "@/lib/api";

export function CycleTrendChart({ cycles }: { cycles: MenstrualCycleResponse[] }) {
  const completed = cycles.filter(cycle => cycle.is_complete && cycle.cycle_length_days).slice(0, 6).reverse();
  if (completed.length < 3) {
    return <Card padding="lg" className="border-[#e9ddd7] bg-[#fffefa]">
      <p className="text-[10px] font-bold uppercase tracking-[.15em] text-[#806b6c]">Your cycle pattern</p>
      <h3 className="mt-2 font-display text-xl text-[#34272b]">A little more history will make this clearer</h3>
      <p className="mt-1 text-sm text-[#796c6c]">Log at least three complete cycles to see how your own cycle lengths compare over time. No cycle length is predicted from missing entries.</p>
      <p className="mt-3 text-xs text-[#927d79]">{completed.length} of 3 complete cycles logged</p>
    </Card>;
  }

  const values = completed.map(cycle => cycle.cycle_length_days as number);
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = Math.max(max - min, 1);
  const points = values.map((value, index) => ({
    x: 18 + (index * 264) / Math.max(values.length - 1, 1),
    y: 91 - ((value - min) / span) * 64,
    value,
  }));
  return <Card padding="lg" className="border-[#e9ddd7] bg-[#fffefa]">
    <div className="flex flex-wrap items-end justify-between gap-3">
      <div>
        <p className="text-[10px] font-bold uppercase tracking-[.15em] text-[#806b6c]">Your cycle pattern</p>
        <h3 className="mt-2 font-display text-2xl text-[#34272b]">Recent cycle lengths</h3>
        <p className="mt-1 text-sm text-[#796c6c]">A personal history view. It does not diagnose a condition.</p>
      </div>
      <div className="rounded-2xl bg-[#f7f1ec] px-4 py-3 text-right">
        <span className="block text-[10px] font-semibold uppercase tracking-wider text-[#806b6c]">Average</span>
        <strong className="font-display text-2xl text-[#4c2b3c]">{Math.round(values.reduce((sum, value) => sum + value, 0) / values.length)} days</strong>
      </div>
    </div>
    <div className="mt-5 rounded-2xl bg-[#f9f4ef] px-3 py-4">
      <svg viewBox="0 0 300 112" role="img" aria-label={`Cycle lengths from oldest to newest: ${values.map(value => `${value} days`).join(", ")}`} className="h-32 w-full overflow-visible">
        <line x1="18" y1="91" x2="282" y2="91" stroke="#dfd2c9" strokeWidth="1" />
        <polyline points={points.map(point => `${point.x},${point.y}`).join(" ")} fill="none" stroke="#8d596c" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        {points.map((point, index) => <g key={`${completed[index].id}-${index}`}>
          <circle cx={point.x} cy={point.y} r="5.5" fill="#fffefa" stroke="#8d596c" strokeWidth="3" />
          <text x={point.x} y={Math.max(13, point.y - 10)} textAnchor="middle" fill="#60434d" fontSize="9" fontWeight="700">{point.value}d</text>
          <text x={point.x} y="108" textAnchor="middle" fill="#927d79" fontSize="7">{new Date(`${completed[index].cycle_start_date}T12:00:00`).toLocaleDateString(undefined, { month: "short" })}</text>
        </g>)}
      </svg>
    </div>
    <p className="mt-3 text-xs text-[#796c6c]">Showing {completed.length} complete cycles · shortest {min} days · longest {max} days. Estimates and incomplete cycles are not included.</p>
  </Card>;
}
