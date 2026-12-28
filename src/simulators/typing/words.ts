export const COMMON_WORDS: readonly string[] = [
  'diameter', 'thin', 'hung', 'born', 'brass', 'break', 'trunk', 'breeze', 'thread', 'family',
  'satisfied', 'handle', 'curious', 'suddenly', 'chance', 'group', 'machinery', 'worse', 'crowd', 'current',
  'forgotten', 'world', 'careful', 'discovery', 'swept', 'charge', 'within', 'water', 'driven', 'paper',
  'research', 'window', 'shadow', 'quiet', 'bridge', 'harbor', 'silver', 'lesson', 'narrow', 'winter',
  'signal', 'matter', 'garden', 'flight', 'simple', 'corner', 'moment', 'forest', 'bright', 'motion',
  'system', 'stream', 'branch', 'travel', 'circle', 'reason', 'planet', 'memory', 'silent', 'smooth',
  'meadow', 'pocket', 'mirror', 'castle', 'valley', 'spirit', 'ribbon', 'coffee', 'record', 'nature',
  'island', 'energy', 'cotton', 'gentle', 'candle', 'detail', 'finish', 'future', 'before', 'second',
  'column', 'letter', 'object', 'pencil', 'season', 'timber', 'yellow', 'butter', 'engine', 'growth',
  'health', 'ladder', 'market', 'origin', 'person', 'quartz', 'rocket', 'screen', 'tunnel', 'wonder',
  'author', 'basket', 'camera', 'desert', 'fabric', 'glider', 'helmet', 'income', 'jacket', 'kernel',
  'launch', 'marble', 'notice', 'option', 'parade', 'quoted', 'render', 'sample', 'temple', 'update',
  'vessel', 'walker', 'yearly', 'zipper', 'across', 'behind', 'change', 'dinner', 'effort', 'follow',
  'ground', 'height', 'impact', 'junior', 'kindly', 'listen', 'middle', 'nearly', 'orange', 'period',
  'rather', 'strong', 'theory', 'unique', 'visual', 'wealth', 'absent', 'beyond', 'custom', 'define',
  'enough', 'former', 'hidden', 'insect', 'jungle', 'length', 'manual', 'number', 'output', 'puzzle',
  'relief', 'steady', 'target', 'useful', 'volume', 'wisdom', 'answer', 'button', 'clever', 'driver',
  'expand', 'flower', 'guitar', 'honest', 'inside', 'keeper', 'linked', 'modern', 'normal', 'origin',
];

export function shuffleWords(count: number, excludeLast?: string): string[] {
  const pool = [...COMMON_WORDS];
  for (let i = pool.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  const result: string[] = [];
  let idx = 0;
  while (result.length < count) {
    const candidate = pool[idx % pool.length];
    idx += 1;
    if (result.length === 0 && candidate === excludeLast) continue;
    if (result.length > 0 && result[result.length - 1] === candidate) continue;
    result.push(candidate);
  }
  return result;
}
