// Mila is the candidate-facing coach. Copy and avatar were tested in the
// Nov 2025 onboarding experiment (HF-1188): a named coach with a photo had
// +31% conversation starts vs. the generic "Help" widget.

export const persona = {
  name: "Mila",
  title: "Career coach",
  avatarUrl: "https://media.hireflow.eu/team/mila-petrova.jpg",
  // Typing delay makes replies feel less instant / more conversational.
  typingDelayMs: { base: 900, perChar: 18, max: 4500 },
} as const;

export function typingDelay(text: string): number {
  const { base, perChar, max } = persona.typingDelayMs;
  return Math.min(max, base + text.length * perChar);
}
