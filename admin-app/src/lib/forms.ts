export type FormQuestionType =
  | 'single_choice'
  | 'multiple_choice'
  | 'short_answer';

export interface FormQuestion {
  id: string;
  type: FormQuestionType;
  prompt: string;
  options?: string[];
  /** Option indexes as strings for choice types, accepted texts for short_answer. */
  correctAnswers: string[];
  points: number;
  required: boolean;
  explanation?: string;
}

export const MAX_QUESTIONS = 200;
export const MAX_OPTIONS = 10;
const TYPES: FormQuestionType[] = [
  'single_choice',
  'multiple_choice',
  'short_answer',
];

export const newQuestionId = () =>
  `q${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

export const randomSlug = () =>
  `t-${Math.random().toString(36).slice(2, 8).padEnd(6, '0')}`;

/** "Bài Test N5 #1" -> "bai-test-n5-1" */
export function normalizeSlug(input: string): string {
  return input
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/đ/gi, 'd')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64);
}

const str = (v: unknown, max: number) =>
  typeof v === 'string' ? v.trim().slice(0, max) : '';

/** Validates and normalises questions from the editor or a JSON import. */
export function sanitizeQuestions(
  raw: unknown,
): { questions: FormQuestion[] } | { error: string } {
  if (!Array.isArray(raw) || raw.length === 0) {
    return { error: 'Cần ít nhất 1 câu hỏi' };
  }
  if (raw.length > MAX_QUESTIONS) {
    return { error: `Tối đa ${MAX_QUESTIONS} câu hỏi` };
  }

  const ids = new Set<string>();
  const questions: FormQuestion[] = [];

  for (let i = 0; i < raw.length; i++) {
    const r = raw[i] as Record<string, unknown> | null;
    const n = i + 1;
    if (!r || typeof r !== 'object')
      return { error: `Câu ${n}: sai định dạng` };

    const type = r.type as FormQuestionType;
    if (!TYPES.includes(type))
      return { error: `Câu ${n}: loại câu hỏi không hợp lệ` };

    const prompt = str(r.prompt, 2000);
    if (!prompt) return { error: `Câu ${n}: thiếu nội dung câu hỏi` };

    let id = str(r.id, 40) || newQuestionId();
    while (ids.has(id)) id = newQuestionId();
    ids.add(id);

    const q: FormQuestion = {
      id,
      type,
      prompt,
      correctAnswers: [],
      points: Math.min(100, Math.max(1, Math.round(Number(r.points)) || 1)),
      required: r.required !== false,
    };
    const explanation = str(r.explanation, 2000);
    if (explanation) q.explanation = explanation;

    const answers = Array.isArray(r.correctAnswers) ? r.correctAnswers : [];

    if (type === 'short_answer') {
      q.correctAnswers = answers
        .map(a => str(String(a ?? ''), 500))
        .filter(Boolean);
      if (q.correctAnswers.length === 0) {
        return { error: `Câu ${n}: cần ít nhất 1 đáp án đúng` };
      }
    } else {
      const options = (Array.isArray(r.options) ? r.options : []).map(o =>
        str(String(o ?? ''), 500),
      );
      if (
        options.length < 2 ||
        options.length > MAX_OPTIONS ||
        options.some(o => !o)
      ) {
        return {
          error: `Câu ${n}: cần 2-${MAX_OPTIONS} lựa chọn, không để trống`,
        };
      }
      q.options = options;
      const idx = [...new Set(answers.map(a => Number(a)))];
      if (
        idx.length === 0 ||
        idx.some(x => !Number.isInteger(x) || x < 0 || x >= options.length)
      ) {
        return { error: `Câu ${n}: chưa chọn đáp án đúng` };
      }
      if (type === 'single_choice' && idx.length !== 1) {
        return { error: `Câu ${n}: câu 1 đáp án chỉ được có 1 đáp án đúng` };
      }
      q.correctAnswers = idx.sort((a, b) => a - b).map(String);
    }
    questions.push(q);
  }
  return { questions };
}

/**
 * Plain-text import. Blocks separated by blank lines:
 *   1. Câu hỏi?
 *   a. Sai
 *   *b. Đúng            (* marks correct; 2+ stars = multiple_choice)
 *   Giải thích: ...     (optional)
 * A block with "= đáp án" (or "Đáp án: ...") instead of options is short_answer.
 */
export function parseImportText(text: string): unknown[] {
  const out: unknown[] = [];
  for (const block of text.split(/\r?\n\s*\r?\n/)) {
    const lines = block
      .split(/\r?\n/)
      .map(l => l.trim())
      .filter(Boolean);
    if (lines.length === 0) continue;

    const prompt = lines[0].replace(/^\d+\s*[.)]\s*/, '');
    const options: string[] = [];
    const correct: string[] = [];
    const accepted: string[] = [];
    let explanation = '';

    for (const line of lines.slice(1)) {
      const opt = line.match(/^(\*)?\s*[A-Za-z]\s*[.)]\s*(.+)$/);
      const ans = line.match(/^(?:=|Đáp án\s*:)\s*(.+)$/i);
      const exp = line.match(/^Giải thích\s*:\s*(.+)$/i);
      if (exp) explanation = exp[1];
      else if (ans) accepted.push(...ans[1].split('|').map(s => s.trim()));
      else if (opt) {
        if (opt[1]) correct.push(String(options.length));
        options.push(opt[2]);
      }
    }

    if (options.length === 0) {
      out.push({
        type: 'short_answer',
        prompt,
        correctAnswers: accepted,
        explanation,
      });
    } else {
      out.push({
        type: correct.length > 1 ? 'multiple_choice' : 'single_choice',
        prompt,
        options,
        correctAnswers: correct,
        explanation,
      });
    }
  }
  return out;
}
