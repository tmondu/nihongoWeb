'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  ArrowDown,
  ArrowUp,
  Copy,
  Loader2,
  Plus,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  type FormQuestion,
  type FormQuestionType,
  MAX_OPTIONS,
  newQuestionId,
  parseImportText,
} from '@/lib/forms';

export interface FormDraft {
  title: string;
  slug: string;
  description: string;
  time_limit: number;
  allow_multiple_attempts: boolean;
  show_result_after_submit: boolean;
  shuffle_questions: boolean;
  questions: FormQuestion[];
}

export const EMPTY_DRAFT: FormDraft = {
  title: '',
  slug: '',
  description: '',
  time_limit: 0,
  allow_multiple_attempts: false,
  show_result_after_submit: true,
  shuffle_questions: false,
  questions: [],
};

const blankQuestion = (type: FormQuestionType): FormQuestion => ({
  id: newQuestionId(),
  type,
  prompt: '',
  options: type === 'short_answer' ? undefined : ['', ''],
  correctAnswers: type === 'short_answer' ? [''] : [],
  points: 1,
  required: true,
});

const TYPE_LABEL: Record<FormQuestionType, string> = {
  single_choice: 'Trắc nghiệm 1 đáp án',
  multiple_choice: 'Chọn nhiều đáp án',
  short_answer: 'Điền đáp án ngắn',
};

const input =
  'w-full rounded-xl border border-[#1e1e24] bg-[#0c0c0e] px-3 py-2 text-sm text-white outline-none focus:border-purple-500';
const btn =
  'flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#1e1e24] px-3 py-1.5 text-xs font-bold text-slate-300 hover:text-white';

export default function FormEditor({
  formId,
  initial,
}: {
  formId?: number;
  initial: FormDraft;
}) {
  const router = useRouter();
  const [d, setD] = useState<FormDraft>(initial);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [importOpen, setImportOpen] = useState(false);
  const [importText, setImportText] = useState('');

  const set = <K extends keyof FormDraft>(k: K, v: FormDraft[K]) =>
    setD(p => ({ ...p, [k]: v }));

  const setQ = (i: number, patch: Partial<FormQuestion>) =>
    set(
      'questions',
      d.questions.map((q, idx) => (idx === i ? { ...q, ...patch } : q)),
    );

  const move = (i: number, dir: -1 | 1) => {
    const j = i + dir;
    if (j < 0 || j >= d.questions.length) return;
    const qs = [...d.questions];
    [qs[i], qs[j]] = [qs[j], qs[i]];
    set('questions', qs);
  };

  const changeType = (i: number, type: FormQuestionType) => {
    const q = d.questions[i];
    if (type === 'short_answer') {
      setQ(i, { type, options: undefined, correctAnswers: [''] });
    } else {
      setQ(i, {
        type,
        options: q.options ?? ['', ''],
        // keep only the first correct pick when going to single choice
        correctAnswers:
          q.type === 'short_answer'
            ? []
            : type === 'single_choice'
              ? q.correctAnswers.slice(0, 1)
              : q.correctAnswers,
      });
    }
  };

  const toggleCorrect = (i: number, oi: number) => {
    const q = d.questions[i];
    const key = String(oi);
    if (q.type === 'single_choice') return setQ(i, { correctAnswers: [key] });
    setQ(i, {
      correctAnswers: q.correctAnswers.includes(key)
        ? q.correctAnswers.filter(c => c !== key)
        : [...q.correctAnswers, key],
    });
  };

  const removeOption = (i: number, oi: number) => {
    const q = d.questions[i];
    // indexes after the removed option shift down by one
    const correctAnswers = q.correctAnswers
      .map(Number)
      .filter(c => c !== oi)
      .map(c => (c > oi ? c - 1 : c))
      .map(String);
    setQ(i, { options: q.options!.filter((_, k) => k !== oi), correctAnswers });
  };

  const doImport = () => {
    try {
      const t = importText.trim();
      const raw = t.startsWith('[') ? JSON.parse(t) : parseImportText(t);
      if (!Array.isArray(raw) || raw.length === 0) {
        setError('Không đọc được câu hỏi nào từ nội dung đã dán');
        return;
      }
      // Normalised (and validated) by the server on save; here we only shape it for the editor.
      const imported: FormQuestion[] = raw.map(
        (r: Record<string, unknown>) => ({
          id: newQuestionId(),
          type: (r.type as FormQuestionType) ?? 'single_choice',
          prompt: String(r.prompt ?? ''),
          options: Array.isArray(r.options) ? r.options.map(String) : undefined,
          correctAnswers: Array.isArray(r.correctAnswers)
            ? r.correctAnswers.map(String)
            : [],
          points: Number(r.points) || 1,
          required: r.required !== false,
          explanation: r.explanation ? String(r.explanation) : undefined,
        }),
      );
      set('questions', [...d.questions, ...imported]);
      setImportOpen(false);
      setImportText('');
      setError('');
    } catch {
      setError('JSON không hợp lệ');
    }
  };

  const save = async () => {
    setSaving(true);
    setError('');
    try {
      const res = await fetch(formId ? `/api/forms/${formId}` : '/api/forms', {
        method: formId ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(d),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Lỗi lưu');
      router.push('/forms');
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Lỗi lưu');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className='mx-auto max-w-4xl space-y-6'>
      <h1 className='text-2xl font-black text-white'>
        {formId ? 'Sửa bài test' : 'Tạo bài test mới'}
      </h1>

      <section className='space-y-4 rounded-2xl border border-[#1e1e24] bg-[#0c0c0e] p-5'>
        <label className='block space-y-1 text-xs font-bold text-slate-400'>
          Tiêu đề
          <input
            className={input}
            value={d.title}
            onChange={e => set('title', e.target.value)}
          />
        </label>
        <label className='block space-y-1 text-xs font-bold text-slate-400'>
          Mô tả / hướng dẫn
          <textarea
            className={input}
            rows={3}
            value={d.description}
            onChange={e => set('description', e.target.value)}
          />
        </label>
        <div className='grid gap-4 sm:grid-cols-2'>
          <label className='block space-y-1 text-xs font-bold text-slate-400'>
            Slug (link: /form/slug, để trống = tự tạo mã ngẫu nhiên)
            <input
              className={input}
              value={d.slug}
              placeholder='vd: n5-tuan-1'
              onChange={e => set('slug', e.target.value)}
            />
          </label>
          <label className='block space-y-1 text-xs font-bold text-slate-400'>
            Thời gian (phút, 0 = không giới hạn)
            <input
              type='number'
              min={0}
              className={input}
              value={d.time_limit}
              onChange={e => set('time_limit', Number(e.target.value))}
            />
          </label>
        </div>
        <div className='flex flex-wrap gap-x-6 gap-y-2 text-xs font-semibold text-slate-300'>
          {(
            [
              ['allow_multiple_attempts', 'Cho phép làm lại'],
              ['show_result_after_submit', 'Hiện điểm & đáp án sau khi nộp'],
              ['shuffle_questions', 'Trộn thứ tự câu hỏi'],
            ] as const
          ).map(([k, label]) => (
            <label key={k} className='flex cursor-pointer items-center gap-2'>
              <input
                type='checkbox'
                checked={d[k]}
                onChange={e => set(k, e.target.checked)}
              />
              {label}
            </label>
          ))}
        </div>
      </section>

      <section className='space-y-4'>
        {d.questions.map((q, i) => (
          <div
            key={q.id}
            className='space-y-3 rounded-2xl border border-[#1e1e24] bg-[#0c0c0e] p-5'
          >
            <div className='flex flex-wrap items-center gap-2'>
              <span className='text-sm font-black text-purple-400'>
                Câu {i + 1}
              </span>
              <select
                className={`${input} !w-auto`}
                value={q.type}
                onChange={e =>
                  changeType(i, e.target.value as FormQuestionType)
                }
              >
                {(Object.keys(TYPE_LABEL) as FormQuestionType[]).map(t => (
                  <option key={t} value={t}>
                    {TYPE_LABEL[t]}
                  </option>
                ))}
              </select>
              <span className='flex-1' />
              <button
                type='button'
                className={btn}
                onClick={() => move(i, -1)}
                aria-label='Lên'
              >
                <ArrowUp className='size-3.5' />
              </button>
              <button
                type='button'
                className={btn}
                onClick={() => move(i, 1)}
                aria-label='Xuống'
              >
                <ArrowDown className='size-3.5' />
              </button>
              <button
                type='button'
                className={btn}
                aria-label='Nhân bản'
                onClick={() =>
                  set('questions', [
                    ...d.questions.slice(0, i + 1),
                    { ...q, id: newQuestionId() },
                    ...d.questions.slice(i + 1),
                  ])
                }
              >
                <Copy className='size-3.5' />
              </button>
              <button
                type='button'
                className={`${btn} !text-rose-400`}
                aria-label='Xóa câu'
                onClick={() =>
                  set(
                    'questions',
                    d.questions.filter((_, k) => k !== i),
                  )
                }
              >
                <Trash2 className='size-3.5' />
              </button>
            </div>

            <textarea
              className={input}
              rows={2}
              placeholder='Nội dung câu hỏi'
              value={q.prompt}
              onChange={e => setQ(i, { prompt: e.target.value })}
            />

            {q.type === 'short_answer' ? (
              <div className='space-y-2'>
                <p className='text-xs font-bold text-slate-400'>
                  Đáp án chấp nhận (không phân biệt hoa thường / khoảng trắng)
                </p>
                {q.correctAnswers.map((a, ai) => (
                  <div key={ai} className='flex gap-2'>
                    <input
                      className={input}
                      value={a}
                      onChange={e =>
                        setQ(i, {
                          correctAnswers: q.correctAnswers.map((x, k) =>
                            k === ai ? e.target.value : x,
                          ),
                        })
                      }
                    />
                    {q.correctAnswers.length > 1 && (
                      <button
                        type='button'
                        className={btn}
                        aria-label='Xóa đáp án'
                        onClick={() =>
                          setQ(i, {
                            correctAnswers: q.correctAnswers.filter(
                              (_, k) => k !== ai,
                            ),
                          })
                        }
                      >
                        <X className='size-3.5' />
                      </button>
                    )}
                  </div>
                ))}
                <button
                  type='button'
                  className={btn}
                  onClick={() =>
                    setQ(i, { correctAnswers: [...q.correctAnswers, ''] })
                  }
                >
                  <Plus className='size-3.5' /> Thêm đáp án chấp nhận
                </button>
              </div>
            ) : (
              <div className='space-y-2'>
                {q.options?.map((o, oi) => (
                  <div key={oi} className='flex items-center gap-2'>
                    <input
                      type={q.type === 'single_choice' ? 'radio' : 'checkbox'}
                      name={`correct-${q.id}`}
                      checked={q.correctAnswers.includes(String(oi))}
                      onChange={() => toggleCorrect(i, oi)}
                      aria-label={`Đáp án đúng ${oi + 1}`}
                    />
                    <input
                      className={input}
                      value={o}
                      placeholder={`Lựa chọn ${oi + 1}`}
                      onChange={e =>
                        setQ(i, {
                          options: q.options!.map((x, k) =>
                            k === oi ? e.target.value : x,
                          ),
                        })
                      }
                    />
                    {q.options!.length > 2 && (
                      <button
                        type='button'
                        className={btn}
                        aria-label='Xóa lựa chọn'
                        onClick={() => removeOption(i, oi)}
                      >
                        <X className='size-3.5' />
                      </button>
                    )}
                  </div>
                ))}
                {(q.options?.length ?? 0) < MAX_OPTIONS && (
                  <button
                    type='button'
                    className={btn}
                    onClick={() =>
                      setQ(i, { options: [...(q.options ?? []), ''] })
                    }
                  >
                    <Plus className='size-3.5' /> Thêm lựa chọn
                  </button>
                )}
              </div>
            )}

            <div className='grid gap-3 sm:grid-cols-[100px_1fr_auto] sm:items-end'>
              <label className='space-y-1 text-xs font-bold text-slate-400'>
                Điểm
                <input
                  type='number'
                  min={1}
                  className={input}
                  value={q.points}
                  onChange={e => setQ(i, { points: Number(e.target.value) })}
                />
              </label>
              <label className='space-y-1 text-xs font-bold text-slate-400'>
                Giải thích (hiện sau khi nộp)
                <input
                  className={input}
                  value={q.explanation ?? ''}
                  onChange={e => setQ(i, { explanation: e.target.value })}
                />
              </label>
              <label className='flex items-center gap-2 pb-2 text-xs font-semibold text-slate-300'>
                <input
                  type='checkbox'
                  checked={q.required}
                  onChange={e => setQ(i, { required: e.target.checked })}
                />
                Bắt buộc
              </label>
            </div>
          </div>
        ))}

        <div className='flex flex-wrap gap-2'>
          {(Object.keys(TYPE_LABEL) as FormQuestionType[]).map(t => (
            <button
              key={t}
              type='button'
              className={btn}
              onClick={() =>
                set('questions', [...d.questions, blankQuestion(t)])
              }
            >
              <Plus className='size-3.5' /> {TYPE_LABEL[t]}
            </button>
          ))}
          <button
            type='button'
            className={btn}
            onClick={() => setImportOpen(o => !o)}
          >
            <Upload className='size-3.5' /> Import nhanh
          </button>
        </div>

        {importOpen && (
          <div className='space-y-2 rounded-2xl border border-[#1e1e24] bg-[#0c0c0e] p-4'>
            <p className='text-xs text-slate-400'>
              Dán JSON (mảng câu hỏi) hoặc text: mỗi câu cách nhau 1 dòng trống;
              dòng đầu là câu hỏi, lựa chọn dạng <code>a. ...</code>, thêm{' '}
              <code>*</code> trước đáp án đúng (2 dấu * trở lên = chọn nhiều);
              điền ngắn dùng <code>= đáp án 1 | đáp án 2</code>; giải thích dùng{' '}
              <code>Giải thích: ...</code>
            </p>
            <textarea
              className={`${input} font-mono`}
              rows={10}
              value={importText}
              onChange={e => setImportText(e.target.value)}
            />
            <button
              type='button'
              className='cursor-pointer rounded-xl bg-purple-600 px-4 py-2 text-xs font-bold text-white'
              onClick={doImport}
            >
              Thêm vào danh sách
            </button>
          </div>
        )}
      </section>

      {error && (
        <p
          role='alert'
          className='rounded-xl bg-rose-500/15 px-4 py-2 text-sm font-semibold text-rose-300'
        >
          {error}
        </p>
      )}

      <div className='flex gap-3'>
        <button
          type='button'
          onClick={save}
          disabled={saving}
          className='flex cursor-pointer items-center gap-2 rounded-xl bg-purple-600 px-6 py-2.5 text-sm font-bold text-white disabled:opacity-60'
        >
          {saving && <Loader2 className='size-4 animate-spin' />}
          Lưu bài test
        </button>
        <button
          type='button'
          onClick={() => router.push('/forms')}
          className='cursor-pointer rounded-xl border border-[#1e1e24] px-6 py-2.5 text-sm font-bold text-slate-300'
        >
          Hủy
        </button>
      </div>
    </div>
  );
}
