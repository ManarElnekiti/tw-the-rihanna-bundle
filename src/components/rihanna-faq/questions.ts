import { collectionRowFields, translated, type Language, type Translation } from '../../shared/settings';

export function readQuestions(value: unknown, language: Language) {
  const items: { question: string; answer: string }[] = [];
  for (const get of collectionRowFields(value, 'questions', 'rihanna-faq')) {
    const question = translated(get('question') as Translation | undefined, language);
    const answer = translated(get('answer') as Translation | undefined, language);
    if (question && answer) items.push({ question, answer });
    if (items.length === 12) break;
  }
  return items;
}
