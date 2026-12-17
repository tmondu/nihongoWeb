'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Archive,
  ArchiveRestore,
  BarChart3,
  Check,
  ClipboardList,
  Copy,
  Loader2,
  Pencil,
  Plus,
  Trash2,
} from 'lucide-react';

interface FormItem {
  id: number;
  slug: string;
  title: string;
  time_limit: number;
  is_published: number;
  is_archived: number;
  questions_count: number;
  submissions_count: number;
}

const TABS = [
  ['active', 'Đang hoạt động'],
  ['closed', 'Đã đóng'],
  ['archived', 'Lưu trữ'],
  ['all', 'Tất cả'],
] as const;

const SITE = 'https://www.mondu.online';

export default function AdminFormsPage() {
  const [tab, setTab] = useState<(typeof TABS)[number][0]>('active');
  const [forms, setForms] = useState<FormItem[] | null>(null);
  const [copied, setCopied] = useState<number | null>(null);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setForms(null);
    try {
      const res = await fetch(`/api/forms?status=${tab}`);
      const d = await res.json();
      if (!res.ok) throw new Error(d.error);
      setForms(d.forms);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Lỗi tải danh sách');
      setForms([]);
    }
  }, [tab]);

  useEffect(() => {
    void load();
  }, [load]);

  const patch = async (id: number, body: Record<string, unknown>) => {
    const res = await fetch(`/api/forms/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    if (!res.ok) setError((await res.json()).error ?? 'Lỗi cập nhật');
    await load();
  };

  const remove = async (f: FormItem) => {
    if (
      !confirm(
        `Xóa vĩnh viễn "${f.title}" và ${f.submissions_count} lượt nộp? Không thể khôi phục. (Nên dùng Lưu trữ nếu chỉ muốn ẩn.)`,
      )
    )
      return;
    await fetch(`/api/forms/${f.id}`, { method: 'DELETE' });
    await load();
  };

  const copy = async (f: FormItem) => {
    await navigator.clipboard.writeText(`${SITE}/form/${f.slug}`);
    setCopied(f.id);
    setTimeout(() => setCopied(null), 1500);
  };

  const icon =
    'cursor-pointer rounded-lg border border-[#1e1e24] p-2 text-slate-300 hover:text-white';

  return (
    <div className='space-y-6'>
      <div className='flex flex-wrap items-center justify-between gap-4'>
        <h1 className='flex items-center gap-2.5 text-2xl font-black text-white'>
          <ClipboardList className='size-7 text-purple-400' />
          Bài Test Ngắn (Forms)
        </h1>
        <Link
          href='/forms/new'
          className='flex items-center gap-2 rounded-xl bg-purple-600 px-4 py-2 text-sm font-bold text-white'
        >
          <Plus className='size-4' /> Tạo mới
        </Link>
      </div>

      <div className='flex w-fit gap-1 rounded-2xl border border-[#1e1e24] bg-[#0c0c0e] p-1.5'>
        {TABS.map(([k, label]) => (
          <button
            key={k}
            type='button'
            onClick={() => setTab(k)}
            className={`cursor-pointer rounded-xl px-4 py-2 text-xs font-bold ${
              tab === k
                ? 'bg-purple-600 text-white'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {error && <p className='text-sm text-rose-400'>{error}</p>}

      {forms === null ? (
        <Loader2 className='size-6 animate-spin text-slate-400' />
      ) : forms.length === 0 ? (
        <p className='text-sm text-slate-400'>Chưa có bài test nào.</p>
      ) : (
        <div className='overflow-x-auto rounded-2xl border border-[#1e1e24]'>
          <table className='w-full text-left text-sm'>
            <thead className='bg-[#0c0c0e] text-xs text-slate-400 uppercase'>
              <tr>
                <th className='px-4 py-3'>Tiêu đề</th>
                <th className='px-4 py-3'>Slug</th>
                <th className='px-4 py-3'>Câu</th>
                <th className='px-4 py-3'>Thời gian</th>
                <th className='px-4 py-3'>Đã nộp</th>
                <th className='px-4 py-3'>Nhận bài</th>
                <th className='px-4 py-3' />
              </tr>
            </thead>
            <tbody className='divide-y divide-[#1e1e24] text-slate-200'>
              {forms.map(f => (
                <tr
                  key={f.id}
                  className={f.is_archived ? 'opacity-60' : undefined}
                >
                  <td className='px-4 py-3 font-semibold'>{f.title}</td>
                  <td className='px-4 py-3 font-mono text-xs'>{f.slug}</td>
                  <td className='px-4 py-3'>{f.questions_count}</td>
                  <td className='px-4 py-3'>
                    {f.time_limit > 0
                      ? `${f.time_limit} phút`
                      : 'Không giới hạn'}
                  </td>
                  <td className='px-4 py-3'>{f.submissions_count}</td>
                  <td className='px-4 py-3'>
                    <button
                      type='button'
                      onClick={() =>
                        patch(f.id, { is_published: !f.is_published })
                      }
                      className={`cursor-pointer rounded-full px-3 py-1 text-xs font-bold ${
                        f.is_published
                          ? 'bg-emerald-500/20 text-emerald-300'
                          : 'bg-slate-500/20 text-slate-400'
                      }`}
                    >
                      {f.is_published ? 'Đang mở' : 'Đã đóng'}
                    </button>
                  </td>
                  <td className='px-4 py-3'>
                    <div className='flex justify-end gap-1.5'>
                      <button
                        type='button'
                        className={icon}
                        title='Copy link'
                        onClick={() => copy(f)}
                      >
                        {copied === f.id ? (
                          <Check className='size-4' />
                        ) : (
                          <Copy className='size-4' />
                        )}
                      </button>
                      <Link
                        className={icon}
                        title='Kết quả'
                        href={`/forms/${f.id}/submissions`}
                      >
                        <BarChart3 className='size-4' />
                      </Link>
                      <Link
                        className={icon}
                        title='Sửa'
                        href={`/forms/${f.id}`}
                      >
                        <Pencil className='size-4' />
                      </Link>
                      <button
                        type='button'
                        className={icon}
                        title={f.is_archived ? 'Khôi phục' : 'Lưu trữ'}
                        onClick={() =>
                          patch(f.id, { is_archived: !f.is_archived })
                        }
                      >
                        {f.is_archived ? (
                          <ArchiveRestore className='size-4' />
                        ) : (
                          <Archive className='size-4' />
                        )}
                      </button>
                      <button
                        type='button'
                        className={`${icon} !text-rose-400`}
                        title='Xóa'
                        onClick={() => remove(f)}
                      >
                        <Trash2 className='size-4' />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
