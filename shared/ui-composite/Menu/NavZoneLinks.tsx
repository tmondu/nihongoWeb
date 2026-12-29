'use client';

import clsx from 'clsx';
import { Link } from '@/core/i18n/routing';
import type { NavGroup, NavLinkItem } from './navData';

// Ô menu kiểu nút JLPT ở trang Lớp học: nền màu, viền mực, bóng lệch; mục đang chọn lún xuống
const ROW_TONE = { big: 'bg-[#c9b8ff]', small: 'bg-[#ffd6a5]' };
export const inkRowClasses = (tone: keyof typeof ROW_TONE, active: boolean) =>
  clsx(
    'border-2 border-[#16353a] text-[#16353a] transition-all duration-150',
    active
      ? 'translate-x-[-3px] translate-y-[3px] bg-[#ff9ec7] shadow-none'
      : [
          ROW_TONE[tone],
          'shadow-[-3px_3px_0_0_#16353a] hover:translate-x-[-1px] hover:translate-y-[1px] hover:shadow-[-2px_2px_0_0_#16353a] active:translate-x-[-3px] active:translate-y-[3px] active:shadow-none',
        ],
  );

export function NavGlyph({
  item,
  className,
}: {
  item: NavLinkItem;
  className?: string;
}) {
  if (item.charIcon) {
    return (
      <span className={clsx('leading-none font-bold', className)}>
        {item.charIcon}
      </span>
    );
  }
  return item.icon ? <item.icon className='size-4 shrink-0' /> : null;
}

interface NavGroupListProps {
  group: NavGroup;
  activeHref?: string;
  getLabel: (key: string) => string;
  onNavigate: () => void;
}

/** A titled list of links, shared by the desktop flyout and the mobile drawer. */
export function NavGroupList({
  group,
  activeHref,
  getLabel,
  onNavigate,
}: NavGroupListProps) {
  // Mỗi nhóm một khung riêng, tên nhóm là nhãn dán đè lên mép trên khung
  return (
    <div className='relative rounded-2xl border-2 border-[#16353a] bg-[#fffaf3] px-2.5 pt-5 pb-3'>
      <p className='absolute -top-3 left-3 rounded-md border-2 border-[#16353a] bg-[#c9b8ff] px-2 py-0.5 text-[10px] font-extrabold tracking-wider text-[#16353a] uppercase'>
        {getLabel(group.titleKey)}
      </p>
      <ul className='space-y-2'>
        {group.links.map(link => (
          <li key={link.href}>
            <Link
              href={link.href}
              prefetch={false}
              onClick={onNavigate}
              aria-current={activeHref === link.href ? 'page' : undefined}
              className={clsx(
                'flex items-center gap-2.5 rounded-xl px-2.5 py-1.5 text-sm font-extrabold',
                inkRowClasses('small', activeHref === link.href),
              )}
            >
              <span className='flex size-5 shrink-0 items-center justify-center'>
                <NavGlyph item={link} />
              </span>
              <span>{getLabel(link.labelKey)}</span>
            </Link>

            {link.levels && (
              <div className='flex flex-wrap gap-2 py-2 pl-10'>
                {link.levels.map(level => (
                  <Link
                    key={level.href}
                    href={level.href}
                    prefetch={false}
                    onClick={onNavigate}
                    aria-label={`${getLabel(link.labelKey)} ${level.label}`}
                    className={clsx(
                      'rounded-md px-1.5 py-0.5 text-[11px] font-extrabold',
                      inkRowClasses('small', activeHref === level.href),
                    )}
                  >
                    {level.label}
                  </Link>
                ))}
              </div>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
