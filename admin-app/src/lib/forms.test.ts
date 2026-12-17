import { describe, it, expect } from 'vitest';
import { normalizeSlug, parseImportText, sanitizeQuestions } from './forms';

describe('normalizeSlug', () => {
  it('strips accents and symbols', () => {
    expect(normalizeSlug(' Bài Test N5 #1 Đề ')).toBe('bai-test-n5-1-de');
  });
});

describe('parseImportText + sanitizeQuestions', () => {
  const text = `1. 猫は何ですか?
a. dog
*b. cat
Giải thích: 猫 = mèo

2. Chọn số chẵn
*a. 2
b. 3
*c. 4

3. 犬 đọc là gì?
= いぬ | イヌ`;

  it('parses the three question types', () => {
    const r = sanitizeQuestions(parseImportText(text));
    if ('error' in r) throw new Error(r.error);
    expect(r.questions.map(q => q.type)).toEqual([
      'single_choice',
      'multiple_choice',
      'short_answer',
    ]);
    expect(r.questions[0].correctAnswers).toEqual(['1']);
    expect(r.questions[0].explanation).toBe('猫 = mèo');
    expect(r.questions[1].correctAnswers).toEqual(['0', '2']);
    expect(r.questions[2].correctAnswers).toEqual(['いぬ', 'イヌ']);
  });

  it('rejects bad input', () => {
    expect('error' in sanitizeQuestions([])).toBe(true);
    // single_choice without a correct option
    expect(
      'error' in
        sanitizeQuestions([
          {
            type: 'single_choice',
            prompt: 'x',
            options: ['a', 'b'],
            correctAnswers: [],
          },
        ]),
    ).toBe(true);
    // index out of range
    expect(
      'error' in
        sanitizeQuestions([
          {
            type: 'single_choice',
            prompt: 'x',
            options: ['a', 'b'],
            correctAnswers: ['5'],
          },
        ]),
    ).toBe(true);
  });
});
