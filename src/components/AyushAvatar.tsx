import { useId } from "react";
import type { AvatarMood } from "../types";

interface AyushAvatarProps {
  mood: AvatarMood;
  size?: "sm" | "md" | "lg" | "xl";
  className?: string;
}

const SIZE_MAP = {
  sm: { box: "w-9 h-9", px: 36 },
  md: { box: "w-12 h-12", px: 48 },
  lg: { box: "w-16 h-16", px: 64 },
  xl: { box: "w-24 h-24", px: 96 },
};

export function AyushAvatar({ mood, size = "md", className = "" }: AyushAvatarProps) {
  const uid = useId().replace(/:/g, "");
  const coreId = `coreGrad-${uid}`;
  const ringId = `ringGrad-${uid}`;
  const visorId = `visorGrad-${uid}`;
  const { box } = SIZE_MAP[size];
  const isCelebrating = mood === "celebrating";
  const isListening = mood === "listening";
  const isThinking = mood === "thinking";
  const isSpeaking = mood === "speaking";

  const glowClass = isCelebrating
    ? "shadow-[0_0_28px_rgba(245,158,11,0.45)]"
    : isListening
      ? "shadow-[0_0_26px_rgba(59,130,246,0.5)]"
      : isSpeaking
        ? "shadow-[0_0_24px_rgba(59,130,246,0.42)]"
        : isThinking
          ? "shadow-[0_0_20px_rgba(99,102,241,0.38)]"
          : "shadow-[0_6px_18px_rgba(59,130,246,0.28)]";

  return (
    <div
      className={`relative inline-flex items-center justify-center shrink-0 select-none ${box} ${className}`}
      role="img"
      aria-label={`AyushAI is ${mood}`}
    >
      {/* Expanding listening acoustic rings */}
      {isListening && (
        <>
          <span
            aria-hidden="true"
            className="anim-listen-ring absolute inset-0 rounded-full border-2 border-blue-400/70"
          />
          <span
            aria-hidden="true"
            className="anim-listen-ring absolute inset-0 rounded-full border border-amber-400/60"
            style={{ animationDelay: "0.75s" }}
          />
        </>
      )}

      {/* Celebratory warm amber halo */}
      {isCelebrating && (
        <span
          aria-hidden="true"
          className="anim-spark-burst absolute -inset-1 rounded-full bg-gradient-to-tr from-amber-400/40 via-blue-400/30 to-amber-300/40 blur-md"
        />
      )}

      {/* Outer subtle breathing ambient ring */}
      <div
        className={`relative w-full h-full rounded-full transition-shadow duration-300 ${glowClass} ${
          isCelebrating ? "anim-celebrate" : size !== "sm" ? "anim-float" : ""
        }`}
      >
        <svg viewBox="0 0 100 100" className="w-full h-full overflow-visible">
          <defs>
            <radialGradient id={coreId} cx="38%" cy="32%" r="68%">
              <stop
                offset="0%"
                stopColor={isCelebrating ? "#38BDF8" : isListening ? "#60A5FA" : "#3B82F6"}
              />
              <stop offset="52%" stopColor="#1E3A8A" />
              <stop offset="100%" stopColor="#0F172A" />
            </radialGradient>
            <linearGradient id={ringId} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor={isCelebrating ? "#FBBF24" : "#60A5FA"} />
              <stop offset="50%" stopColor={isListening ? "#F59E0B" : "#93C5FD"} />
              <stop offset="100%" stopColor="#3B82F6" />
            </linearGradient>
            <radialGradient id={visorId} cx="50%" cy="40%" r="60%">
              <stop offset="0%" stopColor="#1E293B" stopOpacity="0.95" />
              <stop offset="100%" stopColor="#0B1120" stopOpacity="0.98" />
            </radialGradient>
          </defs>

          {/* Outer metallic / twilight bezel */}
          <circle
            cx="50"
            cy="50"
            r="46"
            fill={`url(#${coreId})`}
            stroke={`url(#${ringId})`}
            strokeWidth={isListening || isSpeaking ? "3" : "2.2"}
          />

          {/* Orbiting JARVIS arc */}
          <g
            style={{ transformOrigin: "50px 50px" }}
            className={isThinking ? "anim-orbit-fast" : "anim-orbit"}
          >
            <path
              d="M 50 6 A 44 44 0 0 1 88 28"
              fill="none"
              stroke={isCelebrating ? "#FBBF24" : isThinking ? "#F59E0B" : "#60A5FA"}
              strokeWidth="2.5"
              strokeLinecap="round"
              opacity={isThinking || isListening || isCelebrating ? "0.95" : "0.65"}
            />
          </g>

          {/* Secondary counter-orbit arc for thinking & speaking */}
          {(isThinking || isSpeaking || isListening) && (
            <g style={{ transformOrigin: "50px 50px" }} className="anim-orbit-reverse">
              <path
                d="M 50 94 A 44 44 0 0 1 14 74"
                fill="none"
                stroke={isListening ? "#38BDF8" : "#F59E0B"}
                strokeWidth="2"
                strokeLinecap="round"
                opacity="0.8"
              />
            </g>
          )}

          {/* Friendly dark glass face visor */}
          <rect
            x="20"
            y="28"
            width="60"
            height="44"
            rx="20"
            fill={`url(#${visorId})`}
            stroke="rgba(148, 163, 184, 0.3)"
            strokeWidth="1.2"
          />

          {/* Subtle glass highlight on top edge */}
          <path
            d="M 32 33 Q 50 29 68 33"
            fill="none"
            stroke="rgba(255,255,255,0.22)"
            strokeWidth="2"
            strokeLinecap="round"
          />

          {/* EYES */}
          {isCelebrating ? (
            <>
              <path
                d="M 31 47 Q 37 39 43 47"
                fill="none"
                stroke="#FCD34D"
                strokeWidth="4"
                strokeLinecap="round"
              />
              <path
                d="M 57 47 Q 63 39 69 47"
                fill="none"
                stroke="#FCD34D"
                strokeWidth="4"
                strokeLinecap="round"
              />
            </>
          ) : isThinking ? (
            <>
              <ellipse cx="40" cy="44" rx="4.2" ry="4.5" fill="#93C5FD" />
              <ellipse cx="64" cy="44" rx="4.2" ry="4.5" fill="#93C5FD" />
              <circle cx="41.5" cy="42.5" r="1.4" fill="#FFFFFF" />
              <circle cx="65.5" cy="42.5" r="1.4" fill="#FFFFFF" />
            </>
          ) : isListening ? (
            <>
              <circle cx="37" cy="45" r="5" fill="#38BDF8" />
              <circle cx="63" cy="45" r="5" fill="#38BDF8" />
              <circle cx="37" cy="45" r="2.2" fill="#FFFFFF" />
              <circle cx="63" cy="45" r="2.2" fill="#FFFFFF" />
            </>
          ) : (
            <g className="anim-blink">
              <rect x="33" y="40" width="8" height="10" rx="4" fill="#60A5FA" />
              <rect x="59" y="40" width="8" height="10" rx="4" fill="#60A5FA" />
              <circle cx="36" cy="43" r="1.5" fill="#E0F2FE" />
              <circle cx="62" cy="43" r="1.5" fill="#E0F2FE" />
            </g>
          )}

          {/* MOUTH / EXPRESSION */}
          {isSpeaking ? (
            <g fill="#60A5FA">
              <rect className="anim-wave-1" x="40" y="55" width="4" height="9" rx="2" />
              <rect className="anim-wave-2" x="48" y="53" width="4" height="13" rx="2" fill="#FBBF24" />
              <rect className="anim-wave-3" x="56" y="55" width="4" height="9" rx="2" />
            </g>
          ) : isListening ? (
            <circle
              cx="50"
              cy="60"
              r="3.2"
              fill="none"
              stroke="#F59E0B"
              strokeWidth="2.4"
            />
          ) : isThinking ? (
            <path
              d="M 42 60 Q 50 58 57 61"
              fill="none"
              stroke="#93C5FD"
              strokeWidth="2.8"
              strokeLinecap="round"
            />
          ) : isCelebrating ? (
            <path
              d="M 39 55 Q 50 68 61 55"
              fill="none"
              stroke="#FCD34D"
              strokeWidth="3.4"
              strokeLinecap="round"
            />
          ) : (
            <path
              d="M 41 56.5 Q 50 64.5 59 56.5"
              fill="none"
              stroke="#93C5FD"
              strokeWidth="3"
              strokeLinecap="round"
            />
          )}

          {/* Celebratory sparkle accents */}
          {isCelebrating && (
            <>
              <path
                d="M 10 18 L 12 12 L 14 18 L 20 20 L 14 22 L 12 28 L 10 22 L 4 20 Z"
                fill="#FBBF24"
              />
              <path
                d="M 86 14 L 87.5 10 L 89 14 L 93 15.5 L 89 17 L 87.5 21 L 86 17 L 82 15.5 Z"
                fill="#38BDF8"
              />
              <circle cx="90" cy="78" r="3" fill="#FBBF24" />
            </>
          )}
        </svg>
      </div>
    </div>
  );
}
