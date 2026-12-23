export function cleanTextForSpeech(markdown: string): string {
  return (
    markdown
      // Remove fenced code blocks
      .replace(/```[\s\S]*?```/g, " I included a snippet on screen. ")
      // Strip inline code ticks
      .replace(/`([^`]+)`/g, "$1")
      // Replace markdown links with label
      .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
      // Strip bold/italic/heading/blockquote/list markers
      .replace(/^#{1,6}\s+/gm, "")
      .replace(/^>\s?/gm, "")
      .replace(/^[-*+]\s+/gm, "")
      .replace(/^\d+\.\s+/gm, "")
      .replace(/[*_~]+/g, "")
      // Strip most pictographic emojis so TTS doesn't say "rocket" mid-sentence
      .replace(/[\p{Extended_Pictographic}\uFE0F]/gu, "")
      // Collapse whitespace
      .replace(/\s+/g, " ")
      .trim()
  );
}

export function pickPreferredVoice(
  voices: SpeechSynthesisVoice[],
  preferredName?: string
): SpeechSynthesisVoice | null {
  if (voices.length === 0) return null;
  if (preferredName) {
    const exact = voices.find((v) => v.name === preferredName);
    if (exact) return exact;
  }

  const rankedHints = [
    "Google US English",
    "Samantha",
    "Daniel",
    "Aria",
    "Jenny",
    "Guy",
    "Moira",
    "Karen",
    "Natural",
    "Online (Natural)",
  ];
  for (const hint of rankedHints) {
    const found = voices.find(
      (v) => v.lang.toLowerCase().startsWith("en") && v.name.includes(hint)
    );
    if (found) return found;
  }

  const english = voices.find((v) => v.lang.toLowerCase().startsWith("en"));
  return english || voices[0] || null;
}

export function isSpeechRecognitionSupported(): boolean {
  if (typeof window === "undefined") return false;
  const w = window as unknown as Record<string, unknown>;
  return Boolean(w.SpeechRecognition || w.webkitSpeechRecognition);
}

export function isSpeechSynthesisSupported(): boolean {
  if (typeof window === "undefined") return false;
  return "speechSynthesis" in window;
}
