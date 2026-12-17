'use client';

import React, { useMemo } from 'react';
import { Link } from '@/core/i18n/routing';
import { CheckCircle2 } from 'lucide-react';
import type { FormResult } from '@/features/Forms/types';
import { FormA4Paper, INK, PAPER, RED } from './FormA4Paper';

interface FormResultViewProps {
  title: string;
  description?: string | null;
  studentName?: string;
  result: FormResult;
  /** Allow another attempt (forms with allow_multiple_attempts). */
  onRetry?: () => void;
}

export const FormResultView: React.FC<FormResultViewProps> = ({
  title,
  description,
  studentName,
  result,
  onRetry,
}) => {
  const items = result.items;
  const review = useMemo(
    () => (items ? Object.fromEntries(items.map(i => [i.id, i])) : undefined),
    [items],
  );
  const answers = useMemo(
    () =>
      items ? Object.fromEntries(items.map(i => [i.id, i.user_answer])) : {},
    [items],
  );

  const actions = (
    <div className='mx-auto mt-6 flex max-w-3xl flex-wrap justify-center gap-3'>
      {onRetry && (
        <button
          type='button'
          onClick={onRetry}
          className='cursor-pointer rounded-2xl border-2 border-(--main-color) px-5 py-2 text-sm font-bold text-(--main-color)'
        >
          Làm lại
        </button>
      )}
      <Link
        href='/form'
        className='rounded-2xl border border-(--border-color) bg-(--card-color) px-5 py-2 text-sm font-semibold text-(--secondary-color) hover:text-(--main-color)'
      >
        Bài đã làm
      </Link>
    </div>
  );

  if (items && review) {
    return (
      <div className='px-3 py-6'>
        <FormA4Paper
          title={title}
          description={description}
          studentName={studentName}
          questions={items.map(i => ({
            id: i.id,
            type: i.type,
            prompt: i.prompt,
            options: i.options,
            points: i.points,
            required: false,
          }))}
          answers={answers}
          review={review}
          scoreLabel={`${result.score}/${result.total_points}`}
        />
        {actions}
      </div>
    );
  }

  // Result hidden by the admin: only a receipt.
  return (
    <div className='px-3 py-10'>
      <div
        className='mx-auto max-w-md rounded-sm border border-[#1d1d1b]/30 p-8 text-center shadow-lg'
        style={{ background: PAPER, color: INK }}
      >
        <CheckCircle2 className='mx-auto size-12' style={{ color: RED }} />
        <h2 className='mt-4 text-xl font-extrabold'>Đã ghi nhận bài làm</h2>
        <p className='mt-2 text-sm opacity-70'>{title}</p>
        <p className='mt-3 text-sm opacity-70'>
          Giáo viên sẽ công bố kết quả sau.
        </p>
      </div>
      {actions}
    </div>
  );
};
