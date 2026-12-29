import { memo } from "react";

// A decorative wireframe behind the title. Only the report charts represent data.
function sweep(layer: number) {
  const t = layer / 32;
  return `M0 ${139 - t * 32}
    C100 ${136 - t * 31} 122 ${59 + t * 34} 224 ${78 + t * 36}
    S360 ${165 - t * 122} 484 ${71 - t * 22}
    S622 ${95 + t * 49} 727 ${66 - t * 34}
    S820 ${26 + t * 45} 876 ${63 + t * 22}`;
}

export const Masthead = memo(function Masthead() {
  return (
    <div className="masthead">
      <svg aria-hidden="true" viewBox="0 0 820 160" fill="none" className="terrain" preserveAspectRatio="none">
        <defs>
          <pattern id="dots" width="14" height="14" patternUnits="userSpaceOnUse">
            <circle cx="1" cy="1" r="0.9" fill="#90aff1" />
          </pattern>
          <linearGradient id="fade" x1="0" x2="1">
            <stop stopColor="white" stopOpacity="0"/>
            <stop offset=".32" stopColor="white" />
            <stop offset=".85" stopColor="white" />
            <stop offset="1" stopColor="white" stopOpacity="0"/>
          </linearGradient>
          <mask id="edges"><rect width="820" height="160" fill="url(#fade)"/></mask>
        </defs>
        <g mask="url(#edges)">
          <rect width="820" height="160" fill="url(#dots)" opacity=".43"/>
          {Array.from({ length: 33 }, (_, i) =>
            <path key={i} d={sweep(i)} stroke="#4280f6" opacity={0.13 + 0.09 * Math.cos(i / 6)}
              strokeWidth=".85" />
          )}
          <path d={sweep(0)} stroke="#397cf6" strokeWidth="1.45"/>
          {[[224, 78], [484, 71], [727, 66]].map(([cx, cy]) =>
            <g key={cx}>
              <path d={`M${cx} ${cy}V160`} stroke="#94bafc" strokeDasharray="3 4"/>
              <circle cx={cx} cy={cy} r="10" fill="#2563eb" opacity=".09"/>
              <circle cx={cx} cy={cy} r="5" fill="#2563eb" stroke="white" strokeWidth="2"/>
            </g>
          )}
        </g>
      </svg>
      <div className="relative">
        <h1>What could <span className="text-brand">break</span> your idea?</h1>
        <p>Spot hidden risks and test your assumptions before you invest time or money.</p>
      </div>
    </div>
  );
});
