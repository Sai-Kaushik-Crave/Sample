function normalize(word: string): string {
  const letters = word.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
  // Treat "Grapes" and "Grape" as the same answer.
  return letters.length > 3 && letters.endsWith('s') ? letters.slice(0, -1) : letters;
}

function editDistance(a: string, b: string): number {
  let previous = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const current = [i];
    for (let j = 1; j <= b.length; j++) {
      const substitution = previous[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1);
      current[j] = Math.min(previous[j] + 1, current[j - 1] + 1, substitution);
    }
    previous = current;
  }
  return previous[b.length];
}

function allowedTypos(length: number): number {
  if (length <= 4) return 0;
  if (length <= 8) return 1;
  return 2;
}

/**
 * Whether Mr. White's guess matches the Civilians' word. Forgives case, spaces,
 * punctuation, plurals and small typos — but a guess that is at least as close to
 * the Undercover word (e.g. "T-Shirt" when the words are Shirt / T-Shirt) is wrong.
 */
export function isCorrectGuess(guess: string, civilianWord: string, undercoverWord: string): boolean {
  const normalizedGuess = normalize(guess);
  if (!normalizedGuess) return false;
  const civilian = normalize(civilianWord);
  const toCivilian = editDistance(normalizedGuess, civilian);
  const toUndercover = editDistance(normalizedGuess, normalize(undercoverWord));
  return toCivilian <= allowedTypos(civilian.length) && toCivilian < toUndercover;
}
