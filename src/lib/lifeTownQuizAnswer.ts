import type { QuizQuestion } from '../types';

export type QuizAnswerValue =
  | { type: 'choice'; value: number }
  | { type: 'number'; value: number }
  | { type: 'ordering'; value: number[] }
  | { type: 'true_false_group'; value: boolean[] };

export const evaluateQuizAnswer = (
  question: QuizQuestion,
  answer: QuizAnswerValue
): boolean | null => {
  const response = question.response || { type: 'choice' as const };

  switch (answer.type) {
    case 'choice':
      if (response.type !== 'choice') return null;
      return Number.isInteger(answer.value) &&
        answer.value >= 0 &&
        answer.value < question.options.length
        ? answer.value === question.correctIndex
        : null;
    case 'number':
      if (response.type !== 'number' || !Number.isFinite(answer.value)) return null;
      return Math.abs(answer.value - response.answer) <
        Math.max(Number.EPSILON * 10, Math.abs(response.answer) * Number.EPSILON * 10);
    case 'ordering': {
      if (response.type !== 'ordering') return null;
      const expected = response.correctOrder;
      const value = answer.value;
      const validIndices = new Set(value);
      if (
        expected.length !== response.items.length ||
        new Set(expected).size !== expected.length ||
        expected.some((index) => !Number.isInteger(index) || index < 0 || index >= response.items.length) ||
        value.length !== response.items.length ||
        validIndices.size !== value.length ||
        value.some((index) => !Number.isInteger(index) || index < 0 || index >= response.items.length)
      ) {
        return null;
      }
      return expected.length === value.length && value.every((index, position) => index === expected[position]);
    }
    case 'true_false_group':
      if (response.type !== 'true_false_group' || answer.value.length !== response.statements.length) {
        return null;
      }
      return answer.value.every((value, index) => value === response.statements[index].isTrue);
  }
};
