import type {
  FormQuestion,
  FormResult,
  FormResultItem,
  StoredAnswers,
} from '../types';

export function normalizeText(s: string): string {
  return s.normalize('NFKC').trim().replace(/\s+/g, ' ').toLowerCase();
}

/** All-or-nothing: multiple_choice needs the exact same set of options. */
export function isCorrect(q: FormQuestion, value: string[]): boolean {
  if (q.type === 'short_answer') {
    const given = normalizeText(value[0] ?? '');
    return (
      given !== '' && q.correctAnswers.some(a => normalizeText(a) === given)
    );
  }
  const given = new Set(value);
  const key = new Set(q.correctAnswers);
  if (given.size === 0 || given.size !== key.size) return false;
  for (const v of given) if (!key.has(v)) return false;
  return true;
}

export interface GradeOutcome {
  stored: StoredAnswers;
  score: number;
  totalPoints: number;
  correctCount: number;
  percentage: number;
}

export function gradeForm(
  questions: FormQuestion[],
  submitted: Record<string, string[]>,
): GradeOutcome {
  const stored: StoredAnswers = {};
  let score = 0;
  let totalPoints = 0;
  let correctCount = 0;

  for (const q of questions) {
    const raw = submitted[q.id];
    const value = Array.isArray(raw)
      ? raw.filter(v => typeof v === 'string').map(v => v.slice(0, 500))
      : [];
    const correct = isCorrect(q, value);
    const earned = correct ? q.points : 0;
    stored[q.id] = { value, correct, earned };
    score += earned;
    totalPoints += q.points;
    if (correct) correctCount++;
  }

  const percentage =
    totalPoints > 0 ? Math.round((score / totalPoints) * 100) : 0;
  return { stored, score, totalPoints, correctCount, percentage };
}

/** Builds the student-facing result. Pass showDetails=false to hide the answer key. */
export function buildResult(
  questions: FormQuestion[],
  stored: StoredAnswers,
  meta: {
    score: number;
    total_points: number;
    correct_count: number;
    percentage: number;
    time_spent: number;
  },
  showDetails: boolean,
): FormResult {
  const result: FormResult = {
    ...meta,
    total_questions: questions.length,
  };
  if (showDetails) {
    result.items = questions.map<FormResultItem>(q => {
      const s = stored[q.id];
      return {
        id: q.id,
        type: q.type,
        prompt: q.prompt,
        options: q.options,
        points: q.points,
        earned: s?.earned ?? 0,
        correct: s?.correct ?? false,
        user_answer: s?.value ?? [],
        correct_answers: q.correctAnswers,
        explanation: q.explanation,
      };
    });
  }
  return result;
}
