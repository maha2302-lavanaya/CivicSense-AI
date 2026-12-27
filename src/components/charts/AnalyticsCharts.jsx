import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import {
  CHART_COLORS,
  STATUS_CHART_COLORS,
  PRIORITY_CHART_COLORS,
} from '../../utils/constants.js';

const tooltipStyle = {
  backgroundColor: 'rgba(7, 17, 33, 0.96)',
  border: '1px solid rgba(45, 212, 191, 0.3)',
  borderRadius: '12px',
  color: '#e2e8f0',
  fontSize: '12px',
  boxShadow: '0 10px 30px rgba(0, 0, 0, 0.5)',
};

export function MonthlyTrendChart({ data = [] }) {
  return (
    <div className="h-[290px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 10, right: 12, left: -18, bottom: 0 }}>
          <defs>
            <linearGradient id="gradReported" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#2dd4bf" stopOpacity={0.4} />
              <stop offset="95%" stopColor="#2dd4bf" stopOpacity={0.02} />
            </linearGradient>
            <linearGradient id="gradResolved" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#10b981" stopOpacity={0.35} />
              <stop offset="95%" stopColor="#10b981" stopOpacity={0.02} />
            </linearGradient>
          </defs>
          <CartesianGrid stroke="rgba(148,163,184,0.08)" strokeDasharray="3 4" vertical={false} />
          <XAxis dataKey="label" stroke="#64748b" tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
          <YAxis stroke="#64748b" tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} allowDecimals={false} />
          <Tooltip contentStyle={tooltipStyle} />
          <Legend wrapperStyle={{ fontSize: '12px', color: '#cbd5e1' }} />
          <Area
            type="monotone"
            dataKey="reported"
            name="Reported"
            stroke="#2dd4bf"
            strokeWidth={2.5}
            fill="url(#gradReported)"
            activeDot={{ r: 5, fill: '#5eead4' }}
          />
          <Area
            type="monotone"
            dataKey="resolved"
            name="Resolved"
            stroke="#10b981"
            strokeWidth={2.2}
            fill="url(#gradResolved)"
            activeDot={{ r: 5, fill: '#34d399' }}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

export function CategoryBarChart({ data = [], onSelectCategory = null }) {
  const shortData = data.slice(0, 8).map((d) => ({
    ...d,
    shortName: d.category.length > 18 ? `${d.category.slice(0, 16)}…` : d.category,
  }));

  return (
    <div className="h-[300px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={shortData}
          layout="vertical"
          margin={{ top: 4, right: 18, left: 10, bottom: 4 }}
        >
          <CartesianGrid stroke="rgba(148,163,184,0.08)" strokeDasharray="3 4" horizontal={false} />
          <XAxis type="number" stroke="#64748b" tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} allowDecimals={false} />
          <YAxis
            type="category"
            dataKey="shortName"
            width={126}
            stroke="#64748b"
            tick={{ fontSize: 11, fill: '#cbd5e1' }}
            axisLine={false}
            tickLine={false}
          />
          <Tooltip
            contentStyle={tooltipStyle}
            formatter={(val, name) => [val, name]}
            labelFormatter={(_, payload) => payload?.[0]?.payload?.category || ''}
          />
          <Legend wrapperStyle={{ fontSize: '12px' }} />
          <Bar
            dataKey="resolved"
            name="Resolved"
            stackId="a"
            fill="#10b981"
            radius={[0, 0, 0, 0]}
            onClick={(bar) => onSelectCategory && onSelectCategory(bar.category)}
            className={onSelectCategory ? 'cursor-pointer' : ''}
          />
          <Bar
            dataKey="open"
            name="Open"
            stackId="a"
            fill="#14b8a6"
            radius={[0, 6, 6, 0]}
            onClick={(bar) => onSelectCategory && onSelectCategory(bar.category)}
            className={onSelectCategory ? 'cursor-pointer' : ''}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function StatusDonutChart({ data = [] }) {
  const total = data.reduce((s, d) => s + Number(d.count || 0), 0);

  return (
    <div className="h-[270px] w-full relative">
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie
            data={data}
            dataKey="count"
            nameKey="status"
            cx="50%"
            cy="50%"
            innerRadius={62}
            outerRadius={92}
            paddingAngle={3}
            stroke="#040a14"
            strokeWidth={2}
          >
            {data.map((entry, idx) => (
              <Cell
                key={entry.status}
                fill={STATUS_CHART_COLORS[entry.status] || CHART_COLORS[idx % CHART_COLORS.length]}
              />
            ))}
          </Pie>
          <Tooltip contentStyle={tooltipStyle} />
          <Legend wrapperStyle={{ fontSize: '11px', color: '#cbd5e1' }} />
        </PieChart>
      </ResponsiveContainer>
      <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none pb-6">
        <span className="text-2xl font-bold font-mono text-white">{total}</span>
        <span className="text-[10px] uppercase tracking-wider text-slate-400">Complaints</span>
      </div>
    </div>
  );
}

export function PriorityChart({ data = [] }) {
  return (
    <div className="h-[260px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 12, right: 12, left: -18, bottom: 0 }}>
          <CartesianGrid stroke="rgba(148,163,184,0.08)" strokeDasharray="3 4" vertical={false} />
          <XAxis dataKey="priority" stroke="#64748b" tick={{ fontSize: 12, fill: '#cbd5e1' }} axisLine={false} tickLine={false} />
          <YAxis stroke="#64748b" tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} allowDecimals={false} />
          <Tooltip contentStyle={tooltipStyle} />
          <Bar dataKey="count" name="Reports" radius={[8, 8, 0, 0]} maxBarSize={52}>
            {data.map((entry) => (
              <Cell
                key={entry.priority}
                fill={PRIORITY_CHART_COLORS[entry.priority] || '#2dd4bf'}
              />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function DepartmentSlaChart({ data = [] }) {
  const formatted = data.map((d) => ({
    ...d,
    shortCode: d.code,
  }));

  return (
    <div className="h-[290px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={formatted} margin={{ top: 12, right: 12, left: -12, bottom: 0 }}>
          <CartesianGrid stroke="rgba(148,163,184,0.08)" strokeDasharray="3 4" vertical={false} />
          <XAxis dataKey="shortCode" stroke="#64748b" tick={{ fontSize: 11, fill: '#cbd5e1' }} axisLine={false} tickLine={false} />
          <YAxis stroke="#64748b" tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} unit="%" />
          <Tooltip
            contentStyle={tooltipStyle}
            labelFormatter={(_, payload) => payload?.[0]?.payload?.name || ''}
          />
          <Bar dataKey="resolutionRate" name="Resolution Rate %" fill="#2dd4bf" radius={[8, 8, 0, 0]} maxBarSize={42} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
