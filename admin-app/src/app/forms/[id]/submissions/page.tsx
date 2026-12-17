'use client';

import { Fragment, use, useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, Download, Loader2, Trash2 } from 'lucide-react';
import type { FormQuestion } from '@/lib/forms';

interface Submission {
  id: number;
  email: string;
  display_name: string | null;
  sbd: string | null;
  score: number;
  total_points: number;
  correct_count: number;
  total_questions: number;
  percentage: number;
  time_spent: number;
  created_at: string;
  answers: Record<string, { value: string[]; correct: boolean }>;
}

interface Data {
  form: { id: number; slug: string; title: string };
  questions: FormQuestion[];
  summary: {
    count: number;
    avg_percentage: number;
    max_percentage: number;
    min_percentage: number;
    avg_time: number;
  };
  stats: { id: string; correct_rate: number; picks: Record<string, number> }[];
  submissions: Submission[];
}

const fmtTime = (s: number) =>
  `${Math.floor(s / 60)}p${String(s % 60).padStart(2, '0')}s`;

const csvCell = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`;

/** Show a student's answer as readable text. */
const answerText = (q: FormQuestion, value: string[] = []) =>
  q.type === 'short_answer'
    ? (value[0] ?? '')
    : value.map(v => q.options?.[Number(v)] ?? v).join(' | ');

export default function FormSubmissionsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const [data, setData] = useState<Data | null>(null);
  const [error, setError] = useState('');
  const [open, setOpen] = useState<number | null>(null);

  const load = useCallback(async () => {
    try {
      const res = await fetch(`/api/forms/${id}/submissions`);
      const d = await res.json();
      if (!res.ok) throw new Error(d.error);
      setData(d);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Lỗi tải kết quả');
    }
  }, [id]);

  useEffect(() => {
    void load();
  }, [load]);

  const remove = async (s: Submission) => {
    if (
      !confirm(
        `Xóa lượt nộp của ${s.display_name || s.email}? Học viên sẽ được làm lại.`,
      )
    )
      return;
    await fetch(`/api/forms/${id}/submissions?submissionId=${s.id}`, {
      method: 'DELETE',
    });
    await load();
  };

  const exportCsv = () => {
    if (!data) return;
    const head = [
      'Họ tên',
      'Email',
      'SBD',
      'Điểm',
      'Tổng điểm',
      '%',
      'Số câu đúng',
      'Thời gian (giây)',
      'Ngày nộp',
      ...data.questions.map((_, i) => `Câu ${i + 1}`),
    ];
    const rows = data.submissions.map(s => [
      s.display_name ?? '',
      s.email,
      s.sbd ?? '',
      s.score,
      s.total_points,
      s.percentage,
      s.correct_count,
      s.time_spent,
      new Date(s.created_at).toLocaleString('vi-VN'),
      ...data.questions.map(q => answerText(q, s.answers[q.id]?.value)),
    ]);
    const csv = [head, ...rows].map(r => r.map(csvCell).join(',')).join('\r\n');
    // BOM so Excel reads UTF-8 (Vietnamese / Japanese) correctly
    const url = URL.createObjectURL(
      new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8' }),
    );
    const a = document.createElement('a');
    a.href = url;
    a.download = `${data.form.slug}-ket-qua.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (error) return <p className='text-rose-400'>{error}</p>;
  if (!data) return <Loader2 className='size-6 animate-spin text-slate-400' />;

  const { summary: sm } = data;
  const card = 'rounded-2xl border border-[#1e1e24] bg-[#0c0c0e] p-4';

  return (
    <div className='space-y-8'>
      <div className='flex flex-wrap items-center justify-between gap-3'>
        <div>
          <Link
            href='/forms'
            className='flex items-center gap-1 text-xs text-slate-400 hover:text-white'
          >
            <ArrowLeft className='size-3.5' /> Danh sách
          </Link>
          <h1 className='mt-1 text-2xl font-black text-white'>
            {data.form.title}
          </h1>
        </div>
        <button
          type='button'
          onClick={exportCsv}
          disabled={sm.count === 0}
          className='flex cursor-pointer items-center gap-2 rounded-xl border border-[#1e1e24] px-4 py-2 text-xs font-bold text-slate-300 hover:text-white disabled:opacity-50'
        >
          <Download className='size-4' /> Xuất CSV
        </button>
      </div>

      <div className='grid grid-cols-2 gap-3 md:grid-cols-5'>
        {[
          ['Lượt nộp', sm.count],
          ['Điểm TB', `${sm.avg_percentage}%`],
          ['Cao nhất', `${sm.max_percentage}%`],
          ['Thấp nhất', `${sm.min_percentage}%`],
          ['Thời gian TB', fmtTime(sm.avg_time)],
        ].map(([label, v]) => (
          <div key={label} className={card}>
            <p className='text-xs text-slate-400'>{label}</p>
            <p className='mt-1 text-2xl font-black text-white'>{v}</p>
          </div>
        ))}
      </div>

      <section className='space-y-3'>
        <h2 className='text-sm font-bold text-slate-300 uppercase'>
          Thống kê từng câu
        </h2>
        {data.questions.map((q, i) => {
          const st = data.stats.find(s => s.id === q.id);
          return (
            <div key={q.id} className={card}>
              <div className='flex items-start justify-between gap-4'>
                <p className='text-sm font-semibold text-white'>
                  {i + 1}. {q.prompt}
                </p>
                <span
                  className={`shrink-0 rounded-full px-3 py-1 text-xs font-bold ${
                    (st?.correct_rate ?? 0) < 50
                      ? 'bg-rose-500/20 text-rose-300'
                      : 'bg-emerald-500/20 text-emerald-300'
                  }`}
                >
                  {st?.correct_rate ?? 0}% đúng
                </span>
              </div>
              {q.options && (
                <ul className='mt-2 space-y-1 text-xs text-slate-300'>
                  {q.options.map((o, oi) => (
                    <li
                      key={oi}
                      className={
                        q.correctAnswers.includes(String(oi))
                          ? 'font-bold text-emerald-300'
                          : ''
                      }
                    >
                      {o} — {st?.picks[String(oi)] ?? 0} lượt chọn
                    </li>
                  ))}
                </ul>
              )}
            </div>
          );
        })}
      </section>

      <section className='space-y-3'>
        <h2 className='text-sm font-bold text-slate-300 uppercase'>
          Học viên đã nộp
        </h2>
        {data.submissions.length === 0 ? (
          <p className='text-sm text-slate-400'>Chưa có ai nộp bài.</p>
        ) : (
          <div className='overflow-x-auto rounded-2xl border border-[#1e1e24]'>
            <table className='w-full text-left text-sm'>
              <thead className='bg-[#0c0c0e] text-xs text-slate-400 uppercase'>
                <tr>
                  <th className='px-4 py-3'>Họ tên</th>
                  <th className='px-4 py-3'>Email</th>
                  <th className='px-4 py-3'>SBD</th>
                  <th className='px-4 py-3'>Điểm</th>
                  <th className='px-4 py-3'>Thời gian</th>
                  <th className='px-4 py-3'>Ngày nộp</th>
                  <th className='px-4 py-3' />
                </tr>
              </thead>
              <tbody className='divide-y divide-[#1e1e24] text-slate-200'>
                {data.submissions.map(s => (
                  <Fragment key={s.id}>
                    <tr
                      className='cursor-pointer hover:bg-white/5'
                      onClick={() => setOpen(open === s.id ? null : s.id)}
                    >
                      <td className='px-4 py-3 font-semibold'>
                        {s.display_name || '—'}
                      </td>
                      <td className='px-4 py-3'>{s.email}</td>
                      <td className='px-4 py-3'>{s.sbd || '—'}</td>
                      <td className='px-4 py-3 font-bold'>
                        {s.score}/{s.total_points} ({s.percentage}%)
                      </td>
                      <td className='px-4 py-3'>{fmtTime(s.time_spent)}</td>
                      <td className='px-4 py-3'>
                        {new Date(s.created_at).toLocaleString('vi-VN')}
                      </td>
                      <td className='px-4 py-3'>
                        <button
                          type='button'
                          aria-label='Xóa lượt nộp'
                          className='cursor-pointer text-rose-400'
                          onClick={e => {
                            e.stopPropagation();
                            void remove(s);
                          }}
                        >
                          <Trash2 className='size-4' />
                        </button>
                      </td>
                    </tr>
                    {open === s.id && (
                      <tr>
                        <td colSpan={7} className='bg-[#0c0c0e] px-4 py-3'>
                          <ul className='space-y-1 text-xs'>
                            {data.questions.map((q, i) => {
                              const a = s.answers[q.id];
                              return (
                                <li
                                  key={q.id}
                                  className={
                                    a?.correct
                                      ? 'text-emerald-300'
                                      : 'text-rose-300'
                                  }
                                >
                                  {i + 1}. {a?.correct ? '○' : '✗'}{' '}
                                  {answerText(q, a?.value) || '(bỏ trống)'}
                                </li>
                              );
                            })}
                          </ul>
                        </td>
                      </tr>
                    )}
                  </Fragment>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
