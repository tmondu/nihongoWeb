import type { Metadata } from 'next';
import NavHubPage from '@/shared/ui-composite/Menu/NavHubPage';

export const metadata: Metadata = {
  title: 'Học tập & Trải nghiệm',
};

export default function StudyHubPage() {
  return <NavHubPage href='/hoc-tap' />;
}
