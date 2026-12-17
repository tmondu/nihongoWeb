'use client';

import React, { useEffect, useState, use } from 'react';
import { Link } from '@/core/i18n/routing';
import { ArrowLeft, Loader2, ClipboardX } from 'lucide-react';
import { FormRunner, FormResultView } from '@/features/Forms';
import type { FormResult, PublicForm } from '@/features/Forms/types';

interface Loaded {
  form: PublicForm;
  submitted: boolean;
  result?: FormResult;
  user: { id: number; name: string };
}

export default function FormSlugPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = use(params);
  const [data, setData] = useState<Loaded | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    (async () => {
      try {
        const [formRes, meRes] = await Promise.all([
          fetch(`/api/forms/${encodeURIComponent(slug)}`),
          fetch('/api/auth/me'),
        ]);
        const body = await formRes.json();
        if (!formRes.ok || !body.success) {
          setError(body.message || 'Không thể tải bài test');
          return;
        }
        const me = meRes.ok ? await meRes.json() : null;
        setData({
          form: body.form,
          submitted: body.submitted,
          result: body.result,
          user: {
            id: me?.id ?? 0,
            name: me?.display_name || me?.sbd || me?.email || '',
          },
        });
      } catch {
        setError('Lỗi kết nối đến máy chủ.');
      }
    })();
  }, [slug]);

  if (!data && !error) {
    return (
      <div className='flex min-h-[60vh] items-center justify-center'>
        <Loader2 className='size-10 animate-spin text-(--main-color)' />
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className='flex min-h-[60vh] flex-col items-center justify-center gap-4 text-center'>
        <ClipboardX className='size-12 text-red-400' />
        <h2 className='text-lg font-bold text-(--main-color)'>{error}</h2>
        <Link
          href='/form'
          className='inline-flex items-center gap-2 rounded-2xl border border-(--border-color) bg-(--card-color) px-5 py-2.5 text-xs font-semibold text-(--secondary-color) hover:text-(--main-color)'
        >
          <ArrowLeft className='size-4' />
          Về trang bài test
        </Link>
      </div>
    );
  }

  if (data.submitted && data.result) {
    return (
      <FormResultView
        title={data.form.title}
        description={data.form.description}
        studentName={data.user.name}
        result={data.result}
      />
    );
  }

  return (
    <FormRunner
      form={data.form}
      userId={data.user.id}
      studentName={data.user.name}
    />
  );
}
