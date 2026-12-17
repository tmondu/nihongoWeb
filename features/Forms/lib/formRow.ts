import type { RowDataPacket } from 'mysql2';
import type { FormQuestion, PublicForm } from '../types';

export interface FormRow extends RowDataPacket {
  id: number;
  slug: string;
  title: string;
  description: string | null;
  time_limit: number;
  is_published: number;
  is_archived: number;
  allow_multiple_attempts: number;
  show_result_after_submit: number;
  shuffle_questions: number;
  questions: string | FormQuestion[];
}

export function parseQuestions(raw: FormRow['questions']): FormQuestion[] {
  try {
    const v = typeof raw === 'string' ? JSON.parse(raw) : raw;
    return Array.isArray(v) ? v : [];
  } catch {
    return [];
  }
}

/** Strips correctAnswers and explanation so the answer key never reaches the client. */
export function toPublicForm(row: FormRow): PublicForm {
  return {
    slug: row.slug,
    title: row.title,
    description: row.description,
    time_limit: row.time_limit,
    shuffle_questions: Boolean(row.shuffle_questions),
    allow_multiple_attempts: Boolean(row.allow_multiple_attempts),
    show_result_after_submit: Boolean(row.show_result_after_submit),
    questions: parseQuestions(row.questions).map(q => ({
      id: q.id,
      type: q.type,
      prompt: q.prompt,
      options: q.options,
      points: q.points,
      required: q.required,
    })),
  };
}
