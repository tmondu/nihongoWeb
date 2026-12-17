import type { Metadata } from 'next';

// Private share-links: keep them out of search engines.
export const metadata: Metadata = {
  title: 'Bài test ngắn',
  robots: { index: false, follow: false },
};

export default function FormLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
