/**
 * Lightweight text similarity based on Jaccard coefficient of word sets.
 * Returns a score between 0.0 and 1.0 (1.0 = identical).
 */
export const calculateSimilarity = (text1: string, text2: string): number => {
  if (!text1 || !text2) return 0;
  
  const getWords = (str: string) => {
    return new Set(str.toLowerCase().replace(/[^a-z0-9\s]/g, '').split(/\s+/).filter(w => w.length > 2));
  };

  const set1 = getWords(text1);
  const set2 = getWords(text2);

  if (set1.size === 0 || set2.size === 0) return 0;

  let intersectionSize = 0;
  for (const word of set1) {
    if (set2.has(word)) intersectionSize++;
  }

  const unionSize = set1.size + set2.size - intersectionSize;
  if (unionSize === 0) return 0;

  return intersectionSize / unionSize;
};
