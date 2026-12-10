/** Extra class for long words, so they shrink to fit instead of breaking mid-word. */
export function wordSizeClass(word: string): string {
  const longest = Math.max(...word.split(/\s+/).map((part) => part.length));
  if (longest > 12) return ' xlong';
  if (longest > 8) return ' long';
  return '';
}
