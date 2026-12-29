'use client';

import { forwardRef, useEffect, useRef, useState } from 'react';
import clsx from 'clsx';
import { motion } from 'framer-motion';
import { ChevronRight, type LucideIcon } from 'lucide-react';
import { Link } from '@/core/i18n/routing';
import {
  Popover,
  PopoverAnchor,
  PopoverContent,
  PopoverTrigger,
} from '@/shared/ui/components/popover';
import { zoneHrefs, type NavZone } from './navData';
import { inkRowClasses, NavGroupList } from './NavZoneLinks';

interface RowContentProps {
  icon: LucideIcon;
  label: string;
  isActive: boolean;
  isCollapsed: boolean;
  hasFlyout?: boolean;
  bounceIcon?: boolean;
}

/** Icon, label and sliding indicator shared by link rows and zone rows. */
function RowContent({
  icon: Icon,
  label,
  isActive,
  isCollapsed,
  hasFlyout,
  bounceIcon,
}: RowContentProps) {
  return (
    <>
      {isActive && (
        <motion.span
          layoutId='sidebar-nav-indicator'
          // Phủ cả viền trong suốt của ô; borderRadius trong style để framer giữ góc bo khi trượt
          className='absolute -inset-0.5 -z-10 border-2 border-[#16353a] bg-[#ff9ec7]'
          style={{ borderRadius: 16 }}
          transition={{ type: 'spring', stiffness: 380, damping: 32 }}
        />
      )}
      <span
        className={clsx(
          'flex shrink-0 items-center justify-center',
          isCollapsed ? 'size-7' : 'size-9',
        )}
      >
        <Icon
          className={clsx(
            isCollapsed ? 'size-5.5' : 'size-6',
            bounceIcon && !isActive && 'motion-safe:animate-bounce',
          )}
        />
      </span>
      <span
        className={clsx(
          isCollapsed
            ? 'line-clamp-3 w-full text-center text-[11px] leading-[1.15] font-extrabold tracking-tight'
            : 'flex-1 text-left text-base leading-tight font-extrabold',
        )}
      >
        {label}
      </span>
      {hasFlyout && (
        <ChevronRight
          className={clsx(
            'shrink-0',
            // Thu gọn: đặt giữa cạnh phải để ô không dài thêm một dòng
            isCollapsed
              ? 'absolute top-1/2 right-1 size-3 -translate-y-1/2'
              : 'size-4',
          )}
        />
      )}
    </>
  );
}

const rowClasses = (isActive: boolean, isCollapsed: boolean) =>
  clsx(
    'relative isolate flex w-full cursor-pointer items-center rounded-2xl',
    isCollapsed ? 'flex-col gap-0.5 px-1 py-2' : 'gap-2.5 px-2.5 py-2',
    // Ô đang chọn nằm trên các ô khác để nền hồng trượt đè lên chúng
    isActive
      ? 'z-30 translate-x-[-3px] translate-y-[3px] border-2 border-transparent text-[#16353a] transition-transform duration-150'
      : ['z-10', inkRowClasses('big', false)],
  );

interface DesktopNavLinkProps extends RowContentProps {
  href: string;
  onClick: () => void;
}

export function DesktopNavLink({
  href,
  onClick,
  ...content
}: DesktopNavLinkProps) {
  return (
    <Link
      href={href}
      prefetch={false}
      onClick={onClick}
      title={content.label}
      aria-current={content.isActive ? 'page' : undefined}
      className={rowClasses(content.isActive, content.isCollapsed)}
    >
      <RowContent {...content} />
    </Link>
  );
}

type ZoneTriggerProps = RowContentProps &
  React.HTMLAttributes<HTMLElement> & { href?: string };

/** A link when the zone has its own page, otherwise a button. */
const ZoneTrigger = forwardRef<HTMLElement, ZoneTriggerProps>(
  (
    {
      icon,
      label,
      isActive,
      isCollapsed,
      hasFlyout,
      bounceIcon,
      href,
      ...props
    },
    ref,
  ) => {
    const className = rowClasses(isActive, isCollapsed);
    const content = (
      <RowContent
        {...{ icon, label, isActive, isCollapsed, hasFlyout, bounceIcon }}
      />
    );
    return href ? (
      <Link
        ref={ref as React.Ref<HTMLAnchorElement>}
        href={href}
        prefetch={false}
        {...props}
        className={className}
      >
        {content}
      </Link>
    ) : (
      <button
        ref={ref as React.Ref<HTMLButtonElement>}
        type='button'
        {...props}
        className={className}
      >
        {content}
      </button>
    );
  },
);
ZoneTrigger.displayName = 'ZoneTrigger';

interface DesktopNavZoneProps {
  zone: NavZone;
  activeHref?: string;
  isCollapsed: boolean;
  getLabel: (key: string) => string;
  onNavigate: () => void;
}

/** A zone row whose links open in a panel on hover; clicking opens its page. */
export function DesktopNavZone({
  zone,
  activeHref,
  isCollapsed,
  getLabel,
  onNavigate,
}: DesktopNavZoneProps) {
  const [isOpen, setIsOpen] = useState(false);
  const closeTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const openedByKeyboard = useRef(false);

  const open = () => {
    clearTimeout(closeTimer.current);
    setIsOpen(true);
  };
  // Delay so the pointer can cross the gap between the row and the panel
  const closeSoon = () => {
    closeTimer.current = setTimeout(() => setIsOpen(false), 180);
  };
  useEffect(() => () => clearTimeout(closeTimer.current), []);

  // A trigger toggles the panel on click, which would fight the navigation
  const Anchor = zone.href ? PopoverAnchor : PopoverTrigger;

  return (
    <Popover open={isOpen} onOpenChange={setIsOpen}>
      <Anchor asChild>
        <ZoneTrigger
          href={zone.href}
          icon={zone.icon}
          label={getLabel(zone.labelKey)}
          isActive={Boolean(activeHref && zoneHrefs(zone).includes(activeHref))}
          isCollapsed={isCollapsed}
          hasFlyout
          onMouseEnter={() => {
            openedByKeyboard.current = false;
            open();
          }}
          onMouseLeave={closeSoon}
          onClick={e => {
            if (zone.href) {
              clearTimeout(closeTimer.current);
              setIsOpen(false);
              onNavigate();
              return;
            }
            // Keep it open: a click after hovering must not toggle it shut
            e.preventDefault();
            openedByKeyboard.current = e.detail === 0;
            open();
          }}
        />
      </Anchor>
      <PopoverContent
        side='right'
        align='start'
        sideOffset={8}
        onMouseEnter={open}
        onMouseLeave={closeSoon}
        onOpenAutoFocus={e => {
          if (!openedByKeyboard.current) e.preventDefault();
        }}
        onCloseAutoFocus={e => {
          if (!openedByKeyboard.current) e.preventDefault();
        }}
        className='flex max-h-(--radix-popover-content-available-height) w-auto gap-4 overflow-y-auto rounded-2xl border border-(--border-color) bg-(--card-color) p-3 pt-6 text-(--foreground-color) shadow-2xl'
      >
        {zone.columns.map(column => (
          <div key={column[0].titleKey} className='w-52 space-y-6'>
            {column.map(group => (
              <NavGroupList
                key={group.titleKey}
                group={group}
                activeHref={activeHref}
                getLabel={getLabel}
                onNavigate={() => {
                  setIsOpen(false);
                  onNavigate();
                }}
              />
            ))}
          </div>
        ))}
      </PopoverContent>
    </Popover>
  );
}
