import type { Metadata } from 'next';
import NavHubPage from '@/shared/ui-composite/Menu/NavHubPage';

export const metadata: Metadata = {
  title: 'Lộ trình chuyên sâu',
};

export default function AdvancedHubPage() {
  return <NavHubPage href='/lo-trinh' />;
}
