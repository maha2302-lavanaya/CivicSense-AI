import { Sparkles, Cpu } from 'lucide-react';

export default function AiBadge({ provider = 'rule-based', modeLabel = '', compact = false }) {
  const isGemini = provider === 'gemini';
  const label = modeLabel || (isGemini ? 'Gemini AI' : 'Rule-Based Fallback');

  return (
    <span
      title={
        isGemini
          ? 'Generated via Google Gemini API through secure backend integration.'
          : 'GEMINI_API_KEY is not configured. Generated transparently via CivicSense explainable rule-based engine.'
      }
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold whitespace-nowrap ${
        isGemini
          ? 'bg-teal-500/15 text-teal-300 border-teal-400/40'
          : 'bg-amber-500/10 text-amber-200 border-amber-400/30'
      }`}
    >
      {isGemini ? <Sparkles className="w-3 h-3" /> : <Cpu className="w-3 h-3" />}
      {compact ? (isGemini ? 'Gemini AI' : 'Rule-Based') : label}
    </span>
  );
}
