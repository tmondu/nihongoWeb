'use client';

import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { Loader2, Send, ChevronUp, ChevronDown } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/shared/ui/components/dialog';
import type { FormResult, PublicForm } from '@/features/Forms/types';
import { FormA4Paper, INK, PAPER, RED } from './FormA4Paper';
import { FormA4Sidebar, formatTime } from './FormA4Sidebar';
import { FormResultView } from './FormResultView';

interface FormRunnerProps {
  form: PublicForm;
  userId: number;
  studentName: string;
}

interface Draft {
  answers: Record<string, string[]>;
  startedAt: number;
  order: string[];
}

const shuffled = <T,>(arr: T[]): T[] => {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

export const FormRunner: React.FC<FormRunnerProps> = ({
  form,
  userId,
  studentName,
}) => {
  const storageKey = `form_${form.slug}_user_${userId}`;
  const limitSec = form.time_limit * 60;

  // Restore the draft (answers, start time and question order) so a reload loses nothing.
  const [draft, setDraft] = useState<Draft>(() => {
    const fresh: Draft = {
      answers: {},
      startedAt: Date.now(),
      order: (form.shuffle_questions
        ? shuffled(form.questions)
        : form.questions
      ).map(q => q.id),
    };
    try {
      const saved = JSON.parse(localStorage.getItem(storageKey) ?? 'null');
      if (
        saved &&
        Array.isArray(saved.order) &&
        saved.order.length === form.questions.length &&
        saved.order.every((id: string) => form.questions.some(q => q.id === id))
      ) {
        return saved as Draft;
      }
    } catch {
      // corrupted draft: start fresh
    }
    return fresh;
  });

  useEffect(() => {
    try {
      localStorage.setItem(storageKey, JSON.stringify(draft));
    } catch {
      // storage full or blocked: autosave is best effort
    }
  }, [draft, storageKey]);

  const questions = useMemo(
    () =>
      draft.order
        .map(id => form.questions.find(q => q.id === id))
        .filter((q): q is NonNullable<typeof q> => Boolean(q)),
    [draft.order, form.questions],
  );

  const [now, setNow] = useState(() => Date.now());
  const [showMissing, setShowMissing] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<FormResult | null>(null);

  const timeLeft =
    limitSec > 0
      ? Math.max(0, limitSec - Math.floor((now - draft.startedAt) / 1000))
      : null;

  useEffect(() => {
    if (result) return;
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, [result]);

  const answeredCount = questions.filter(
    q => (draft.answers[q.id] ?? []).length > 0,
  ).length;
  const missingRequired = questions.filter(
    q => q.required && (draft.answers[q.id] ?? []).length === 0,
  ).length;

  const submit = useCallback(async () => {
    setIsSubmitting(true);
    setError('');
    try {
      const res = await fetch(`/api/forms/${form.slug}/submit`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          answers: draft.answers,
          time_spent: Math.floor((Date.now() - draft.startedAt) / 1000),
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.message || 'Không thể nộp bài');
      }
      localStorage.removeItem(storageKey);
      setResult(data.result as FormResult);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Lỗi kết nối');
    } finally {
      setIsSubmitting(false);
      setConfirmOpen(false);
    }
  }, [draft, form.slug, storageKey]);

  // Time is up: submit whatever is filled in, once.
  const autoSubmitted = useRef(false);
  useEffect(() => {
    if (timeLeft === 0 && !result && !autoSubmitted.current) {
      autoSubmitted.current = true;
      void submit();
    }
  }, [timeLeft, result, submit]);

  const requestSubmit = () => {
    setShowMissing(true);
    if (missingRequired > 0) {
      document
        .querySelector('[class*="ring-[#c4372b]"]')
        ?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      setError(`Còn ${missingRequired} câu bắt buộc chưa làm`);
      return;
    }
    setError('');
    setConfirmOpen(true);
  };

  if (result) {
    return (
      <FormResultView
        title={form.title}
        description={form.description}
        studentName={studentName}
        result={result}
        onRetry={
          form.allow_multiple_attempts
            ? () => window.location.reload()
            : undefined
        }
      />
    );
  }

  return (
    <div className='pb-24'>
      <header
        className='sticky top-0 z-30 flex flex-wrap items-center justify-between gap-2 border-b-2 px-4 py-2 text-sm'
        style={{ background: PAPER, color: INK, borderColor: INK }}
      >
        <span className='font-bold'>{studentName}</span>
        <span className='line-clamp-1 flex-1 text-center font-extrabold'>
          {form.title}
        </span>
        <span className='font-semibold'>
          {answeredCount}/{questions.length}
        </span>
        {timeLeft !== null && (
          <span
            className='rounded px-2 py-0.5 font-bold'
            style={
              timeLeft <= 300 ? { background: RED, color: PAPER } : undefined
            }
          >
            {formatTime(timeLeft)}
          </span>
        )}
        <button
          type='button'
          onClick={requestSubmit}
          className='hidden cursor-pointer rounded border-2 px-3 py-1 font-extrabold sm:block'
          style={{ background: RED, color: PAPER, borderColor: INK }}
        >
          Nộp bài
        </button>
      </header>

      {error && (
        <p
          role='alert'
          className='mx-auto mt-3 max-w-3xl rounded-md px-3 py-2 text-sm font-semibold text-white'
          style={{ background: RED }}
        >
          {error}
        </p>
      )}

      <div className='mx-auto mt-4 grid max-w-7xl gap-6 px-3 xl:grid-cols-12'>
        <div className='xl:col-span-9'>
          <FormA4Paper
            title={form.title}
            description={form.description}
            studentName={studentName}
            questions={questions}
            answers={draft.answers}
            showMissing={showMissing}
            onChange={(id, value) =>
              setDraft(d => ({ ...d, answers: { ...d.answers, [id]: value } }))
            }
          />
        </div>
        <div className='hidden xl:col-span-3 xl:block'>
          <div className='sticky top-16'>
            <FormA4Sidebar
              questions={questions}
              answers={draft.answers}
              timeLeft={timeLeft}
              isSubmitting={isSubmitting}
              onSubmit={requestSubmit}
            />
          </div>
        </div>
      </div>

      {/* Mobile bar */}
      <div className='fixed inset-x-0 bottom-0 z-40 xl:hidden'>
        {sheetOpen && (
          <div className='max-h-[50vh] overflow-y-auto p-3'>
            <FormA4Sidebar
              questions={questions}
              answers={draft.answers}
              timeLeft={timeLeft}
              isSubmitting={isSubmitting}
              onSubmit={requestSubmit}
            />
          </div>
        )}
        <div
          className='flex items-center justify-between gap-3 border-t-2 px-4 py-2'
          style={{ background: PAPER, color: INK, borderColor: INK }}
        >
          <button
            type='button'
            onClick={() => setSheetOpen(o => !o)}
            className='flex cursor-pointer items-center gap-1 text-sm font-bold'
          >
            {sheetOpen ? (
              <ChevronDown className='size-4' />
            ) : (
              <ChevronUp className='size-4' />
            )}
            Đã làm {answeredCount}/{questions.length}
          </button>
          <button
            type='button'
            onClick={requestSubmit}
            disabled={isSubmitting}
            className='flex cursor-pointer items-center gap-1.5 rounded border-2 px-3 py-1.5 text-sm font-extrabold'
            style={{ background: RED, color: PAPER, borderColor: INK }}
          >
            <Send className='size-4' />
            Nộp bài
          </button>
        </div>
      </div>

      <Dialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Nộp bài?</DialogTitle>
          </DialogHeader>
          <p className='text-sm text-(--secondary-color)'>
            Bạn đã làm {answeredCount}/{questions.length} câu.
            {!form.allow_multiple_attempts && ' Bài này chỉ được nộp một lần.'}
          </p>
          <DialogFooter>
            <button
              type='button'
              onClick={() => setConfirmOpen(false)}
              className='cursor-pointer rounded-xl border border-(--border-color) px-4 py-2 text-sm font-semibold'
            >
              Làm tiếp
            </button>
            <button
              type='button'
              onClick={() => void submit()}
              disabled={isSubmitting}
              className='flex cursor-pointer items-center gap-2 rounded-xl bg-(--main-color) px-4 py-2 text-sm font-bold text-(--background-color)'
            >
              {isSubmitting && <Loader2 className='size-4 animate-spin' />}
              Nộp bài
            </button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};
