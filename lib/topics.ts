import definitions from "./topics.json";

// Only use product and audience vocabulary. Keep outcomes, funding, names and dates out of features.
export const vocabulary = Object.entries(definitions).map(([topic, source]) => {
  const [words, ...phrases] = source.split("|");
  const regex = [...new Set([...words.trim().split(/\s+/), ...phrases])]
    .filter(Boolean).map(s => s.replace(/[.*+?^$()|[\]\\]/g, "\\$&")).join("|");
  return { topic, pattern: new RegExp("\\b(?:" + regex + ")\\b", "i") };
});

export function topics(text: string) {
  const normalized = text.normalize("NFKC").replace(/[^\p{L}\p{N}]+/gu, " ").trim();
  return vocabulary.filter(item => item.pattern.test(normalized)).map(item => item.topic);
}
