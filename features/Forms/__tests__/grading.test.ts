import { describe, it, expect } from 'vitest';
import { gradeForm, isCorrect } from '../lib/grading';
import type { FormQuestion } from '../types';

const q = (over: Partial<FormQuestion>): FormQuestion => ({
  id: 'q1',
  type: 'single_choice',
  prompt: 'p',
  options: ['a', 'b', 'c'],
  correctAnswers: ['1'],
  points: 1,
  required: true,
  ...over,
});

describe('isCorrect', () => {
  it('single_choice', () => {
    expect(isCorrect(q({}), ['1'])).toBe(true);
    expect(isCorrect(q({}), ['0'])).toBe(false);
    expect(isCorrect(q({}), [])).toBe(false);
  });
  it('multiple_choice needs the exact set', () => {
    const m = q({ type: 'multiple_choice', correctAnswers: ['0', '2'] });
    expect(isCorrect(m, ['2', '0'])).toBe(true);
    expect(isCorrect(m, ['0'])).toBe(false);
    expect(isCorrect(m, ['0', '1', '2'])).toBe(false);
  });
  it('short_answer ignores case, spacing and width', () => {
    const s = q({ type: 'short_answer', correctAnswers: ['Ａbc d', 'xyz'] });
    expect(isCorrect(s, ['  ABC   D '])).toBe(true);
    expect(isCorrect(s, ['XYZ'])).toBe(true);
    expect(isCorrect(s, [''])).toBe(false);
    expect(isCorrect(s, ['abc'])).toBe(false);
  });
});

describe('gradeForm', () => {
  it('sums points and ignores unknown or missing answers', () => {
    const qs = [
      q({ id: 'a', points: 2 }),
      q({ id: 'b', correctAnswers: ['0'], points: 3 }),
    ];
    const r = gradeForm(qs, { a: ['1'], zzz: ['0'] });
    expect(r.score).toBe(2);
    expect(r.totalPoints).toBe(5);
    expect(r.correctCount).toBe(1);
    expect(r.percentage).toBe(40);
    expect(r.stored.b).toEqual({ value: [], correct: false, earned: 0 });
  });
  it('handles a form with zero points', () => {
    expect(gradeForm([], {}).percentage).toBe(0);
  });
});
