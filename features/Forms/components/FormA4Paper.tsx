'use client';

import React from 'react';
import { cn } from '@/shared/utils/utils';
import type {
  FormResultItem,
  PublicFormQuestion,
} from '@/features/Forms/types';
import { Ring } from './Ring';

export const PAPER = '#fffdf7';
export const INK = '#1d1d1b';
export const RED = '#c4372b';

const CIRCLED = ['①', '②', '③', '④', '⑤', '⑥', '⑦', '⑧', '⑨', '⑩'];
export const optionMark = (i: number) => CIRCLED[i] ?? String(i + 1);

interface FormA4PaperProps {
  title: string;
  description?: string | null;
  studentName?: string;
  questions: PublicFormQuestion[];
  answers: Record<string, string[]>;
  onChange?: (questionId: string, value: string[]) => void;
  /** Highlight required questions that are still empty. */
  showMissing?: boolean;
  /** When set, the paper is read-only and marked in red ink. */
  review?: Record<string, FormResultItem>;
  /** Red handwritten score shown in the top corner in review mode. */
  scoreLabel?: string;
}

export const FormA4Paper: React.FC<FormA4PaperProps> = ({
  title,
  description,
  studentName,
  questions,
  answers,
  onChange,
  showMissing,
  review,
  scoreLabel,
}) => {
  const readOnly = Boolean(review);

  return (
    <article
      className='relative mx-auto w-full max-w-3xl overflow-hidden rounded-sm border border-[#1d1d1b]/30 px-5 py-8 shadow-lg sm:px-10 sm:py-12'
      style={{ background: PAPER, color: INK }}
    >
      <div
        aria-hidden='true'
        className='pointer-events-none absolute inset-0 flex items-center justify-center text-[9rem] font-black tracking-widest opacity-[0.035] select-none'
      >
        Mondu
      </div>

      <header className='relative mb-8 border-b-2 border-[#1d1d1b] pb-4'>
        <h2 className='pr-24 text-xl leading-snug font-extrabold sm:text-2xl'>
          {title}
        </h2>
        {description && (
          <p className='mt-2 text-sm whitespace-pre-line opacity-75'>
            {description}
          </p>
        )}
        {studentName && (
          <p className='mt-3 text-xs font-semibold opacity-70'>
            氏名 / Họ tên: <span className='underline'>{studentName}</span>
          </p>
        )}
        {scoreLabel && (
          <div
            className='absolute top-0 right-0 -rotate-6 rounded-full border-[3px] px-4 py-1 text-2xl font-black'
            style={{ color: RED, borderColor: RED }}
          >
            {scoreLabel}
          </div>
        )}
      </header>

      <ol className='relative space-y-8'>
        {questions.map((q, idx) => {
          const value = answers[q.id] ?? [];
          const item = review?.[q.id];
          const missing =
            showMissing && q.required && value.length === 0 && !readOnly;
          return (
            <li
              key={q.id}
              id={`fq-${idx}`}
              className={cn(
                'scroll-mt-24 rounded-md p-2 sm:p-3',
                missing && 'bg-[#c4372b]/10 ring-2 ring-[#c4372b]',
              )}
            >
              <div className='flex items-start gap-2'>
                <span className='min-w-7 pt-0.5 text-base font-black'>
                  {idx + 1}.
                </span>
                <div className='flex-1'>
                  <p className='text-base leading-relaxed font-semibold whitespace-pre-line'>
                    {q.prompt}
                    {q.required && !readOnly && (
                      <span style={{ color: RED }}> *</span>
                    )}
                    <span className='ml-2 text-[11px] font-normal opacity-50'>
                      ({q.points} điểm
                      {q.type === 'multiple_choice' ? ' · chọn nhiều' : ''})
                    </span>
                  </p>

                  {q.type === 'short_answer' ? (
                    <div className='mt-3'>
                      <input
                        type='text'
                        value={value[0] ?? ''}
                        disabled={readOnly}
                        maxLength={500}
                        onChange={e => onChange?.(q.id, [e.target.value])}
                        aria-label={`Câu ${idx + 1}`}
                        className='w-full border-0 border-b-2 border-dashed border-[#1d1d1b] bg-transparent px-1 py-1 text-base outline-none focus:border-solid disabled:opacity-80'
                      />
                      {item && !item.correct && (
                        <p className='mt-1 text-sm' style={{ color: RED }}>
                          Đáp án: {item.correct_answers.join(' / ')}
                        </p>
                      )}
                    </div>
                  ) : (
                    <ul className='mt-3 space-y-1.5'>
                      {(q.options ?? []).map((opt, oi) => {
                        const key = String(oi);
                        const picked = value.includes(key);
                        const isKey = item?.correct_answers.includes(key);
                        const wrongPick = Boolean(item && picked && !isKey);
                        const toggle = () => {
                          if (readOnly) return;
                          if (q.type === 'single_choice') {
                            onChange?.(q.id, [key]);
                          } else {
                            onChange?.(
                              q.id,
                              picked
                                ? value.filter(v => v !== key)
                                : [...value, key],
                            );
                          }
                        };
                        return (
                          <li key={key}>
                            <button
                              type='button'
                              onClick={toggle}
                              disabled={readOnly}
                              aria-pressed={picked}
                              className={cn(
                                'flex w-full items-start gap-2 rounded-md px-1.5 py-1 text-left text-base transition-colors',
                                !readOnly &&
                                  'cursor-pointer hover:bg-[#1d1d1b]/5',
                              )}
                            >
                              {q.type === 'single_choice' ? (
                                <Ring
                                  color={
                                    item
                                      ? isKey
                                        ? RED
                                        : wrongPick
                                          ? RED
                                          : 'transparent'
                                      : picked
                                        ? INK
                                        : 'transparent'
                                  }
                                >
                                  <span className='text-sm'>
                                    {optionMark(oi)}
                                  </span>
                                </Ring>
                              ) : (
                                <span
                                  className='mt-0.5 inline-flex size-5 shrink-0 items-center justify-center border-2 text-sm font-black'
                                  style={{
                                    borderColor: item && isKey ? RED : INK,
                                    color: item ? RED : INK,
                                  }}
                                >
                                  {picked ? (item && !isKey ? '✗' : '✓') : ''}
                                </span>
                              )}
                              <span
                                className='flex-1 pt-0.5'
                                style={
                                  item && (isKey || wrongPick)
                                    ? { color: RED }
                                    : undefined
                                }
                              >
                                {opt}
                              </span>
                              {item && isKey && (
                                <span
                                  className='pt-0.5 font-black'
                                  style={{ color: RED }}
                                >
                                  ○
                                </span>
                              )}
                              {wrongPick && (
                                <span
                                  className='pt-0.5 font-black'
                                  style={{ color: RED }}
                                >
                                  ✗
                                </span>
                              )}
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  )}

                  {item?.explanation && (
                    <p
                      className='mt-3 border-l-2 pl-3 text-sm whitespace-pre-line'
                      style={{ color: RED, borderColor: RED }}
                    >
                      {item.explanation}
                    </p>
                  )}
                  {item && (
                    <p
                      className='mt-1 text-right text-xs font-bold'
                      style={{ color: RED }}
                    >
                      {item.earned}/{item.points}
                    </p>
                  )}
                </div>
              </div>
            </li>
          );
        })}
      </ol>
    </article>
  );
};
