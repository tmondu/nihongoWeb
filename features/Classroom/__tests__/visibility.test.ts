import { describe, expect, it } from 'vitest';
import { splitHiddenLessons } from '@/features/Classroom/lib/visibility';

const lesson = (exam_term: string, is_hidden: number) => ({
  exam_term,
  is_hidden,
});

describe('splitHiddenLessons', () => {
  it('marks a term as ended only when all its videos are hidden', () => {
    const result = splitHiddenLessons([
      lesson('2026-12', 1),
      lesson('2026-12', 1),
      lesson('2027-07', 1),
      lesson('2027-07', 0),
    ]);
    expect(result.visible).toEqual([lesson('2027-07', 0)]);
    expect(result.endedTerms).toEqual(['2026-12']);
  });

  it('does not mark an empty list as ended', () => {
    expect(splitHiddenLessons([]).endedTerms).toEqual([]);
  });
});
