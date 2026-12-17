export type FormQuestionType =
  | 'single_choice'
  | 'multiple_choice'
  | 'short_answer';

/** Full question as stored in DB (server / admin only: contains the answer key). */
export interface FormQuestion {
  id: string;
  type: FormQuestionType;
  prompt: string;
  options?: string[];
  /** Option indexes as strings (['0']) for choice types, accepted texts for short_answer. */
  correctAnswers: string[];
  points: number;
  required: boolean;
  explanation?: string;
}

/** Question as sent to students: no answer key, no explanation. */
export type PublicFormQuestion = Omit<
  FormQuestion,
  'correctAnswers' | 'explanation'
>;

export interface PublicForm {
  slug: string;
  title: string;
  description: string | null;
  time_limit: number;
  shuffle_questions: boolean;
  allow_multiple_attempts: boolean;
  show_result_after_submit: boolean;
  questions: PublicFormQuestion[];
}

/** Per-question record saved in form_submissions.answers. */
export interface StoredAnswer {
  value: string[];
  correct: boolean;
  earned: number;
}
export type StoredAnswers = Record<string, StoredAnswer>;

export interface FormResultItem {
  id: string;
  type: FormQuestionType;
  prompt: string;
  options?: string[];
  points: number;
  earned: number;
  correct: boolean;
  user_answer: string[];
  correct_answers: string[];
  explanation?: string;
}

export interface FormResult {
  score: number;
  total_points: number;
  correct_count: number;
  total_questions: number;
  percentage: number;
  time_spent: number;
  /** Only present when the form shows results after submit. */
  items?: FormResultItem[];
}

export interface FormHistoryItem {
  slug: string;
  title: string;
  score: number;
  total_points: number;
  percentage: number;
  show_result: boolean;
  created_at: string;
}
