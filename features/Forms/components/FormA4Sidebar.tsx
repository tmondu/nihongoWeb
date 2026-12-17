'use client';

import React from 'react';
import { Clock, Send } from 'lucide-react';
import { cn } from '@/shared/utils/utils';
import type { PublicFormQuestion } from '@/features/Forms/types';
import { INK, PAPER, RED } from './FormA4Paper';

interface FormA4SidebarProps {
  questions: PublicFormQuestion[];
  answers: Record<string, string[]>;
  timeLeft: number | null; // seconds, null = unlimited
  isSubmitting: boolean;
  onSubmit: () => void;
}

export const formatTime = (s: number) =>
  `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;

/** 解答用紙: answer sheet, click a number to jump to that question. */
export const FormA4Sidebar: React.FC<FormA4SidebarProps> = ({
  questions,
  answers,
  timeLeft,
  isSubmitting,
  onSubmit,
}) => (
  <aside
    className='rounded-sm border border-[#1d1d1b]/30 p-4 shadow-md'
    style={{ background: PAPER, color: INK }}
  >
    <h3 className='border-b-2 border-[#1d1d1b] pb-2 text-center text-sm font-black tracking-widest'>
      解答用紙
    </h3>
    {timeLeft !== null && (
      <p
        className={cn(
          'mt-3 flex items-center justify-center gap-1.5 rounded-md px-2 py-1 text-sm font-bold',
          timeLeft <= 300 && 'text-white',
        )}
        style={timeLeft <= 300 ? { background: RED } : undefined}
      >
        <Clock className='size-4' />
        {formatTime(timeLeft)}
      </p>
    )}
    <div className='mt-3 grid grid-cols-5 gap-1.5'>
      {questions.map((q, i) => {
        const done = (answers[q.id] ?? []).length > 0;
        return (
          <a
            key={q.id}
            href={`#fq-${i}`}
            className={cn(
              'flex h-8 items-center justify-center rounded-full border-2 text-xs font-bold transition-colors',
              done ? 'text-white' : 'hover:bg-[#1d1d1b]/10',
            )}
            style={{
              borderColor: INK,
              background: done ? INK : 'transparent',
            }}
          >
            {i + 1}
          </a>
        );
      })}
    </div>
    <button
      type='button'
      onClick={onSubmit}
      disabled={isSubmitting}
      className='mt-4 flex w-full cursor-pointer items-center justify-center gap-2 rounded-md border-2 border-[#1d1d1b] px-3 py-2 text-sm font-extrabold transition-transform hover:-translate-y-0.5 disabled:opacity-60'
      style={{ background: RED, color: PAPER }}
    >
      <Send className='size-4' />
      Nộp bài
    </button>
  </aside>
);
