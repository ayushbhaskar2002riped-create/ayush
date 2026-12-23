interface BrandLogoProps {
  compact?: boolean;
  tone?: "light" | "dark";
}

export function BrandLogo({ compact = false, tone = "light" }: BrandLogoProps) {
  const titleColor = tone === "light" ? "text-white" : "text-slate-900";
  const subColor = tone === "light" ? "text-slate-300/85" : "text-slate-500";

  return (
    <div className="flex items-center gap-3 shrink-0 select-none">
      <div className="relative flex items-center justify-center w-9 h-9 rounded-xl bg-gradient-to-br from-blue-500 via-blue-600 to-indigo-700 shadow-[0_0_20px_rgba(59,130,246,0.45)] shrink-0">
        <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none" aria-hidden="true">
          <path
            d="M12 2.5L14.3 9.2L21 11.5L14.3 13.8L12 20.5L9.7 13.8L3 11.5L9.7 9.2L12 2.5Z"
            fill="#FFFFFF"
          />
          <circle cx="18.2" cy="5.6" r="1.5" fill="#FBBF24" />
        </svg>
      </div>
      <div className="flex flex-col leading-tight min-w-0">
        <span
          className={`font-display font-bold tracking-tight whitespace-nowrap ${
            compact ? "text-[15px]" : "text-[17px]"
          } ${titleColor}`}
        >
          AyushAI <span className="text-blue-400">OS</span>
        </span>
        {!compact && (
          <span className={`text-[11px] font-medium whitespace-nowrap ${subColor}`}>
            Powered by Gemini • Created by Ayush
          </span>
        )}
      </div>
    </div>
  );
}
