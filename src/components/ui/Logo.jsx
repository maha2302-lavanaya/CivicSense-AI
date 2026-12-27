export default function Logo({ size = 'md', showTagline = false }) {
  const iconSize = size === 'sm' ? 'w-7 h-7' : size === 'lg' ? 'w-10 h-10' : 'w-8 h-8';
  const textSize = size === 'sm' ? 'text-base' : size === 'lg' ? 'text-2xl' : 'text-lg';

  return (
    <div className="inline-flex items-center gap-2.5 select-none">
      <div
        className={`${iconSize} rounded-xl bg-gradient-to-br from-navy-800 to-navy-950 border border-teal-400/35 shadow-glow flex items-center justify-center shrink-0`}
      >
        <svg viewBox="0 0 32 32" className="w-[70%] h-[70%]" fill="none">
          <path
            d="M16 3L27 9.2V22.8L16 29L5 22.8V9.2L16 3Z"
            stroke="#2dd4bf"
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <circle cx="16" cy="16" r="4.2" fill="#14b8a6" />
          <path
            d="M16 7.5V11.2M23.2 12L20 13.8M23.2 20L20 18.2M16 24.5V20.8M8.8 20L12 18.2M8.8 12L12 13.8"
            stroke="#5eead4"
            strokeWidth="1.6"
            strokeLinecap="round"
            opacity="0.7"
          />
        </svg>
      </div>
      <div className="leading-tight">
        <div className={`${textSize} font-bold tracking-tight text-white flex items-center gap-1`}>
          <span>CivicSense</span>
          <span className="text-teal-400">AI</span>
        </div>
        {showTagline && (
          <p className="text-[10px] font-medium uppercase tracking-[0.14em] text-slate-400">
            India Civic Intelligence
          </p>
        )}
      </div>
    </div>
  );
}
