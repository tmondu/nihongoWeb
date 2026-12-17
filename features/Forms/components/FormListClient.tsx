'use client';

import React, { useEffect, useState } from 'react';
import { Link, useRouter } from '@/core/i18n/routing';
import { Loader2, ClipboardList } from 'lucide-react';
import type { FormHistoryItem } from '@/features/Forms/types';

/** "https://www.mondu.online/form/abc?x=1" or "abc" -> "abc" */
export const extractSlug = (input: string): string => {
  const t = input.trim();
  const m = t.match(/\/form\/([^/?#\s]+)/);
  return (m ? m[1] : t.split(/[/?#\s]/)[0]).toLowerCase();
};

export const FormListClient: React.FC = () => {
  const router = useRouter();
  const [code, setCode] = useState('');
  const [history, setHistory] = useState<FormHistoryItem[] | null>(null);

  useEffect(() => {
    fetch('/api/forms')
      .then(r => (r.ok ? r.json() : { history: [] }))
      .then(d => setHistory(d.history ?? []))
      .catch(() => setHistory([]));
  }, []);

  const go = (e: React.FormEvent) => {
    e.preventDefault();
    const slug = extractSlug(code);
    if (slug) router.push(`/form/${slug}`);
  };

  return (
    <div className='mx-auto max-w-2xl space-y-8 px-4 py-10'>
      <div>
        <h1 className='flex items-center gap-2 text-2xl font-black text-(--main-color)'>
          <ClipboardList className='size-7' />
          Bài test ngắn
        </h1>
        <p className='mt-1 text-sm text-(--secondary-color)'>
          Mở link giáo viên gửi, hoặc dán link / mã bài test vào đây.
        </p>
      </div>

      <form onSubmit={go} className='flex gap-2'>
        <input
          value={code}
          onChange={e => setCode(e.target.value)}
          placeholder='Dán link hoặc mã bài test'
          aria-label='Link hoặc mã bài test'
          className='flex-1 rounded-2xl border border-(--border-color) bg-(--card-color) px-4 py-2.5 text-sm text-(--main-color) focus:border-(--main-color) focus:outline-none'
        />
        <button
          type='submit'
          disabled={!extractSlug(code)}
          className='cursor-pointer rounded-2xl bg-(--main-color) px-5 py-2.5 text-sm font-bold text-(--background-color) disabled:opacity-50'
        >
          Vào làm
        </button>
      </form>

      <section>
        <h2 className='mb-3 text-sm font-bold tracking-wide text-(--secondary-color) uppercase'>
          Bài đã làm
        </h2>
        {history === null ? (
          <Loader2 className='size-5 animate-spin text-(--secondary-color)' />
        ) : history.length === 0 ? (
          <p className='text-sm text-(--secondary-color)'>
            Bạn chưa nộp bài test nào.
          </p>
        ) : (
          <ul className='space-y-2'>
            {history.map((h, i) => (
              <li key={`${h.slug}-${i}`}>
                <Link
                  href={`/form/${h.slug}`}
                  className='flex items-center justify-between rounded-2xl border border-(--border-color) bg-(--card-color) px-4 py-3 text-sm hover:border-(--main-color)'
                >
                  <span className='font-semibold text-(--main-color)'>
                    {h.title}
                  </span>
                  <span className='text-xs text-(--secondary-color)'>
                    {h.show_result
                      ? `${h.score}/${h.total_points} (${h.percentage}%)`
                      : 'Đã ghi nhận'}{' '}
                    · {new Date(h.created_at).toLocaleDateString('vi-VN')}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
};
