import { translated, type Language } from '../../shared/settings';

export function readQuestions(value: unknown, language: Language) {
  if (!Array.isArray(value)) return [];
  const items: { question: string; answer: string }[] = [];
  for (const row of value) {
    if (!row || typeof row !== 'object') continue;
    // Named templates keep collection-prefixed keys. The live editor strips them.
    const question = translated(row.question ?? row['questions.question'], language);
    const answer = translated(row.answer ?? row['questions.answer'], language);
    if (question && answer) items.push({ question, answer });
    if (items.length === 12) break;
  }
  return items;
}
