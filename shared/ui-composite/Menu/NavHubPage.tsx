'use client';

import { useTranslations } from 'next-intl';
import { useClick } from '@/shared/hooks/generic/useAudio';
import { NAV_ZONES } from './navData';
import { NavGroupList } from './NavZoneLinks';

/** A full page listing every link of one nav zone. */
export default function NavHubPage({ href }: { href: string }) {
  const t = useTranslations('navigation.menu');
  const getLabel = (key: string) => t(key as Parameters<typeof t>[0]);
  const { playClick } = useClick();

  const zone = NAV_ZONES.find(z => z.href === href);
  if (!zone) return null;

  return (
    <div className='mx-auto min-h-[100dvh] w-full max-w-6xl px-4 py-8 md:px-8 md:py-12'>
      <h1 className='text-3xl font-bold tracking-tight text-(--foreground-color) md:text-4xl'>
        {getLabel(zone.labelKey)}
      </h1>

      <div className='mt-6 grid grid-cols-1 items-start gap-4 sm:grid-cols-2 lg:grid-cols-3'>
        {zone.columns.flat().map(group => (
          <section
            key={group.titleKey}
            className='rounded-2xl border border-(--border-color) bg-(--card-color) p-3'
          >
            <NavGroupList
              group={group}
              getLabel={getLabel}
              onNavigate={playClick}
            />
          </section>
        ))}
      </div>
    </div>
  );
}
