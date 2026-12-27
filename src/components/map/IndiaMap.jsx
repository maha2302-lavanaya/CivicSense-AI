import { useState, useMemo } from 'react';
import { MapPin, X } from 'lucide-react';

// Accurate simplified India mainland + Sri Lanka faint reference silhouette in (lat, lng)
// Projected into SVG viewBox 0 0 560 620 using linear bounds matching Indian geography.
const LNG_MIN = 67.2;
const LNG_MAX = 98.2;
const LAT_MIN = 6.2;
const LAT_MAX = 37.6;
const W = 560;
const H = 620;

function project(lat, lng) {
  const x = ((lng - LNG_MIN) / (LNG_MAX - LNG_MIN)) * (W - 40) + 20;
  const y = ((LAT_MAX - lat) / (LAT_MAX - LAT_MIN)) * (H - 40) + 20;
  return [Number(x.toFixed(1)), Number(y.toFixed(1))];
}

// India coastline & border polygon [lat, lng]
const INDIA_OUTLINE = [
  [37.0, 74.7], [36.5, 76.2], [35.6, 77.9], [34.4, 79.1], [33.0, 79.0],
  [31.7, 78.9], [30.7, 80.1], [29.4, 80.3], [28.7, 81.2], [27.9, 82.5],
  [27.4, 84.3], [26.8, 86.2], [26.6, 88.1], [27.3, 88.9], [28.0, 89.0],
  [27.5, 90.4], [27.8, 92.2], [28.9, 93.7], [29.3, 95.8], [28.4, 97.1],
  [27.3, 96.4], [26.2, 95.1], [24.6, 94.6], [22.9, 93.2], [22.1, 92.6],
  [23.7, 92.1], [24.9, 91.6], [25.2, 89.9], [24.1, 88.9], [22.5, 89.0],
  [21.6, 88.0], [21.3, 86.9], [20.1, 86.5], [19.1, 84.8], [17.7, 83.3],
  [16.1, 81.2], [14.4, 80.2], [13.0, 80.3], [11.3, 79.9], [10.3, 79.8],
  [9.2, 79.2], [8.1, 77.5], [8.8, 76.6], [10.1, 76.2], [11.9, 75.4],
  [13.4, 74.7], [15.4, 73.8], [17.4, 73.2], [19.1, 72.8], [20.7, 72.8],
  [21.8, 72.3], [20.9, 70.6], [22.2, 69.0], [23.3, 68.5], [24.3, 69.8],
  [24.9, 71.1], [26.7, 70.0], [28.3, 71.2], [29.9, 73.8], [31.5, 74.6],
  [32.9, 74.4], [34.4, 73.8], [35.8, 74.0],
];

const ANDAMAN_NICOBAR = [
  [13.3, 92.9], [12.4, 92.8], [11.6, 92.7], [10.6, 92.5], [8.1, 93.4], [7.0, 93.8],
];

const LAKSHADWEEP = [
  [11.1, 72.7], [10.5, 72.6], [10.0, 73.0],
];

export default function IndiaMap({
  cities = [],
  selectedCity = 'All',
  onSelectCity = null,
  heightClass = 'h-[430px]',
}) {
  const [hovered, setHovered] = useState(null);

  const indiaPath = useMemo(() => {
    return (
      INDIA_OUTLINE.map(([lat, lng], i) => {
        const [x, y] = project(lat, lng);
        return `${i === 0 ? 'M' : 'L'}${x},${y}`;
      }).join(' ') + ' Z'
    );
  }, []);

  const maxTotal = useMemo(
    () => Math.max(1, ...cities.map((c) => Number(c.total || 0))),
    [cities]
  );

  const plottedCities = useMemo(() => {
    return cities
      .filter((c) => c.lat != null && c.lng != null)
      .map((c) => {
        const [x, y] = project(c.lat, c.lng);
        const ratio = c.total / maxTotal;
        const radius = Math.round(7 + ratio * 15);
        const severity =
          c.critical >= 2 ? 'critical' : c.critical >= 1 || c.high >= 2 ? 'high' : 'normal';
        const color =
          severity === 'critical'
            ? '#f43f5e'
            : severity === 'high'
            ? '#f59e0b'
            : '#2dd4bf';
        return { ...c, x, y, radius, severity, color };
      });
  }, [cities, maxTotal]);

  const activeInfo = hovered;

  return (
    <div className={`relative w-full ${heightClass} rounded-2xl bg-navy-950/70 border border-teal-400/15 overflow-hidden flex items-center justify-center`}>
      {/* Subtle coordinate grid lines */}
      <div className="absolute inset-0 grid-bg opacity-60 pointer-events-none" />
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_45%,rgba(20,184,166,0.12),transparent_65%)] pointer-events-none" />

      {/* Top Left Legend */}
      <div className="absolute top-3.5 left-3.5 z-10 flex flex-col gap-1.5 rounded-xl bg-navy-900/90 border border-slate-700/70 px-3 py-2 text-[11px] backdrop-blur-md">
        <span className="font-semibold text-slate-200 flex items-center gap-1.5">
          <MapPin className="w-3.5 h-3.5 text-teal-400" />
          India Civic Hotspots
        </span>
        <div className="flex items-center gap-3 text-slate-400">
          <span className="inline-flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-rose-500" /> Critical
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-amber-400" /> Elevated
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-teal-400" /> Normal
          </span>
        </div>
      </div>

      {/* Clear city filter button */}
      {selectedCity && selectedCity !== 'All' && onSelectCity && (
        <button
          onClick={() => onSelectCity('All')}
          className="absolute top-3.5 right-3.5 z-10 inline-flex items-center gap-1.5 rounded-xl bg-teal-500/20 border border-teal-400/40 px-3 py-1.5 text-xs font-semibold text-teal-200 hover:bg-teal-500/30 transition-colors"
        >
          Filter: {selectedCity}
          <X className="w-3.5 h-3.5" />
        </button>
      )}

      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="w-full h-full max-w-[520px] select-none relative z-[1]"
        role="img"
        aria-label="Interactive civic issue density map of India"
      >
        <defs>
          <linearGradient id="indiaFill" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#10294b" stopOpacity="0.95" />
            <stop offset="100%" stopColor="#08162b" stopOpacity="0.92" />
          </linearGradient>
          <filter id="glowBubble" x="-60%" y="-60%" width="220%" height="220%">
            <feGaussianBlur stdDeviation="4" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {/* Faint latitude/longitude reference lines */}
        {[10, 15, 20, 25, 30, 35].map((lat) => {
          const [, y] = project(lat, LNG_MIN);
          return (
            <line
              key={`lat-${lat}`}
              x1="20"
              x2={W - 20}
              y1={y}
              y2={y}
              stroke="rgba(45, 212, 191, 0.08)"
              strokeDasharray="3 5"
            />
          );
        })}

        {/* Main India silhouette */}
        <path
          d={indiaPath}
          fill="url(#indiaFill)"
          stroke="rgba(45, 212, 191, 0.45)"
          strokeWidth="1.6"
          strokeLinejoin="round"
        />

        {/* Islands */}
        {ANDAMAN_NICOBAR.map(([lat, lng], idx) => {
          const [x, y] = project(lat, lng);
          return <circle key={`an-${idx}`} cx={x} cy={y} r={idx < 3 ? 2.4 : 1.7} fill="#14325b" stroke="rgba(45,212,191,0.45)" strokeWidth="0.8" />;
        })}
        {LAKSHADWEEP.map(([lat, lng], idx) => {
          const [x, y] = project(lat, lng);
          return <circle key={`lk-${idx}`} cx={x} cy={y} r={1.8} fill="#14325b" stroke="rgba(45,212,191,0.45)" strokeWidth="0.8" />;
        })}

        {/* Subtle network connection arcs from top hotspot */}
        {plottedCities.length > 1 &&
          plottedCities.slice(1, 7).map((c) => (
            <line
              key={`arc-${c.city}`}
              x1={plottedCities[0].x}
              y1={plottedCities[0].y}
              x2={c.x}
              y2={c.y}
              stroke="rgba(45, 212, 191, 0.12)"
              strokeWidth="1"
              strokeDasharray="3 4"
            />
          ))}

        {/* Hotspot city bubbles */}
        {plottedCities.map((c) => {
          const isSelected = selectedCity === c.city;
          const isHovered = hovered?.city === c.city;
          return (
            <g
              key={`${c.city}-${c.state}`}
              className="cursor-pointer transition-transform duration-150"
              onMouseEnter={() => setHovered(c)}
              onMouseLeave={() => setHovered(null)}
              onClick={() => onSelectCity && onSelectCity(isSelected ? 'All' : c.city)}
            >
              {/* Outer pulse ring */}
              <circle
                cx={c.x}
                cy={c.y}
                r={c.radius + (isHovered || isSelected ? 7 : 4)}
                fill={c.color}
                fillOpacity={isHovered || isSelected ? 0.24 : 0.13}
                className={c.severity === 'critical' ? 'animate-pulse' : ''}
              />
              {/* Main marker */}
              <circle
                cx={c.x}
                cy={c.y}
                r={c.radius}
                fill={c.color}
                fillOpacity={isHovered || isSelected ? 0.92 : 0.72}
                stroke={isSelected ? '#ffffff' : '#040a14'}
                strokeWidth={isSelected ? 2.2 : 1.3}
                filter="url(#glowBubble)"
              />
              {/* Count label inside larger bubbles */}
              <text
                x={c.x}
                y={c.y + 3.5}
                textAnchor="middle"
                className="fill-navy-950 font-mono text-[9px] font-bold pointer-events-none"
              >
                {c.total}
              </text>
              {/* City label for prominent hubs or hover */}
              {(isHovered || isSelected || c.total >= maxTotal * 0.75) && (
                <text
                  x={c.x}
                  y={c.y - c.radius - 7}
                  textAnchor="middle"
                  className="fill-slate-100 text-[10px] font-semibold pointer-events-none"
                  style={{ textShadow: '0 1px 6px rgba(2,6,23,0.95)' }}
                >
                  {c.city}
                </text>
              )}
            </g>
          );
        })}
      </svg>

      {/* Hover Tooltip Panel */}
      {activeInfo && (
        <div className="absolute bottom-3.5 right-3.5 z-20 w-56 rounded-xl bg-navy-900/95 border border-teal-400/35 p-3.5 shadow-card backdrop-blur-md animate-fade-in pointer-events-none">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-sm font-bold text-white">{activeInfo.city}</p>
              <p className="text-[11px] text-slate-400">{activeInfo.state}</p>
            </div>
            <span
              className="w-2.5 h-2.5 rounded-full mt-1"
              style={{ backgroundColor: activeInfo.color }}
            />
          </div>
          <div className="grid grid-cols-2 gap-2 mt-3 text-[11px]">
            <div className="rounded-lg bg-navy-800/80 p-2">
              <p className="text-slate-400">Total</p>
              <p className="font-mono text-sm font-bold text-white">{activeInfo.total}</p>
            </div>
            <div className="rounded-lg bg-navy-800/80 p-2">
              <p className="text-slate-400">Resolved</p>
              <p className="font-mono text-sm font-bold text-emerald-300">
                {activeInfo.resolutionRate}%
              </p>
            </div>
            <div className="rounded-lg bg-navy-800/80 p-2">
              <p className="text-slate-400">Open</p>
              <p className="font-mono text-sm font-bold text-amber-300">{activeInfo.open}</p>
            </div>
            <div className="rounded-lg bg-navy-800/80 p-2">
              <p className="text-slate-400">Critical</p>
              <p className="font-mono text-sm font-bold text-rose-300">{activeInfo.critical}</p>
            </div>
          </div>
          {onSelectCity && (
            <p className="text-[10px] text-teal-300/90 mt-2 text-center">
              Click bubble to filter by {activeInfo.city}
            </p>
          )}
        </div>
      )}

      {!activeInfo && (
        <div className="absolute bottom-3.5 left-3.5 text-[11px] text-slate-500">
          Hover a city node to inspect metrics{onSelectCity ? ' · Click to filter' : ''}
        </div>
      )}
    </div>
  );
}
