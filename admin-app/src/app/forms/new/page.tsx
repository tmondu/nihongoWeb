'use client';

import FormEditor, { EMPTY_DRAFT } from '@/components/FormEditor';

export default function NewFormPage() {
  return <FormEditor initial={EMPTY_DRAFT} />;
}
