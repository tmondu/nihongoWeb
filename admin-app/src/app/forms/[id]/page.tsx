'use client';

import { use, useEffect, useState } from 'react';
import { Loader2 } from 'lucide-react';
import FormEditor, { type FormDraft } from '@/components/FormEditor';

export default function EditFormPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const [draft, setDraft] = useState<FormDraft | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    fetch(`/api/forms/${id}`)
      .then(async r => {
        const d = await r.json();
        if (!r.ok) throw new Error(d.error || 'Lỗi tải');
        const f = d.form;
        setDraft({
          title: f.title,
          slug: f.slug,
          description: f.description ?? '',
          time_limit: f.time_limit,
          allow_multiple_attempts: Boolean(f.allow_multiple_attempts),
          show_result_after_submit: Boolean(f.show_result_after_submit),
          shuffle_questions: Boolean(f.shuffle_questions),
          questions: f.questions,
        });
      })
      .catch(e => setError(e.message));
  }, [id]);

  if (error) return <p className='text-rose-400'>{error}</p>;
  if (!draft) return <Loader2 className='size-6 animate-spin text-slate-400' />;
  return <FormEditor formId={Number(id)} initial={draft} />;
}
