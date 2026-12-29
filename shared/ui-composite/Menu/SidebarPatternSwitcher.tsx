'use client';

import React, { useState } from 'react';
import clsx from 'clsx';
import { Palette, Check, ChevronDown } from 'lucide-react';
import {
  Popover,
  PopoverTrigger,
  PopoverContent,
} from '@/shared/ui/components/popover';
import { inkRowClasses } from './NavZoneLinks';
import { SIDEBAR_PATTERNS, type SidebarPatternId } from './sidebarPatterns';

interface SidebarPatternSwitcherProps {
  currentPattern: SidebarPatternId;
  isEnabled: boolean;
  isCollapsed: boolean;
  onSelectPattern: (id: SidebarPatternId) => void;
  onToggleEnabled: () => void;
}

const PATTERN_LIST: SidebarPatternId[] = [
  'sakura',
  'seigaiha',
  'shippo',
  'aurora',
  'dotgrid',
];

export default function SidebarPatternSwitcher({
  currentPattern,
  isEnabled,
  isCollapsed,
  onSelectPattern,
  onToggleEnabled,
}: SidebarPatternSwitcherProps) {
  // Thu gọn sẵn, bấm mới mở danh sách hoa văn
  const [isOpen, setIsOpen] = useState(false);

  const panelContent = (
    <div className='flex w-full flex-col gap-2.5 rounded-2xl border-2 border-[#16353a] bg-[#fffaf3] p-2.5 text-[#16353a] shadow-[-3px_3px_0_0_#16353a]'>
      <div className='flex items-center justify-between'>
        <span className='flex items-center gap-1.5 text-xs font-extrabold'>
          <Palette className='size-4' />
          Hoa văn nền
        </span>

        <button
          type='button'
          role='switch'
          aria-checked={isEnabled}
          aria-label='Bật/tắt hoa văn nền'
          onClick={onToggleEnabled}
          className={clsx(
            'relative h-5 w-9 cursor-pointer rounded-full border-2 border-[#16353a] transition-colors duration-200',
            isEnabled ? 'bg-[#ff9ec7]' : 'bg-white',
          )}
        >
          <span
            className={clsx(
              'absolute top-0.5 left-0.5 size-3 rounded-full bg-[#16353a] transition-transform duration-200',
              isEnabled && 'translate-x-4',
            )}
          />
        </button>
      </div>

      {isEnabled ? (
        <div className='grid grid-cols-2 gap-2 pb-0.5 pl-0.5'>
          {PATTERN_LIST.map(pid => {
            const pattern = SIDEBAR_PATTERNS[pid];
            const isSelected = currentPattern === pid;
            return (
              <button
                key={pid}
                type='button'
                onClick={() => onSelectPattern(pid)}
                aria-pressed={isSelected}
                title={pattern.description}
                className={clsx(
                  'flex cursor-pointer items-center gap-1.5 rounded-xl px-2 py-1 text-left text-[11px] font-extrabold',
                  inkRowClasses('small', isSelected),
                )}
              >
                <span className='text-sm'>{pattern.icon}</span>
                <span className='truncate'>{pattern.shortLabel}</span>
                {isSelected && <Check className='ml-auto size-3 shrink-0' />}
              </button>
            );
          })}
        </div>
      ) : (
        <p className='text-[11px] font-semibold opacity-70'>
          Đang dùng nền trơn.
        </p>
      )}
    </div>
  );

  if (isCollapsed) {
    return (
      <div className='flex w-full justify-center py-1'>
        <Popover>
          <PopoverTrigger asChild>
            <button
              type='button'
              className={clsx(
                'flex size-9 cursor-pointer items-center justify-center rounded-xl',
                inkRowClasses('small', false),
              )}
              title={
                isEnabled
                  ? `Hoa văn: ${SIDEBAR_PATTERNS[currentPattern].label}`
                  : 'Hoa văn nền đang tắt'
              }
              aria-label='Đổi hoa văn sidebar'
            >
              <Palette className='size-4.5' />
            </button>
          </PopoverTrigger>
          <PopoverContent
            side='right'
            align='end'
            className='w-64 border-none bg-transparent p-1 shadow-none'
          >
            {panelContent}
          </PopoverContent>
        </Popover>
      </div>
    );
  }

  return (
    <div className='my-2 flex w-full flex-col gap-2 pl-0.5'>
      <button
        type='button'
        onClick={() => setIsOpen(o => !o)}
        aria-expanded={isOpen}
        className={clsx(
          'flex w-full cursor-pointer items-center gap-2 rounded-xl px-2.5 py-1.5 text-left text-xs font-extrabold',
          inkRowClasses('small', false),
        )}
      >
        <Palette className='size-4 shrink-0' />
        <span>Hoa văn nền</span>
        <span className='ml-auto truncate text-[11px] font-semibold opacity-70'>
          {isEnabled ? SIDEBAR_PATTERNS[currentPattern].shortLabel : 'Tắt'}
        </span>
        <ChevronDown
          className={clsx(
            'size-3.5 shrink-0 transition-transform duration-200',
            isOpen && 'rotate-180',
          )}
        />
      </button>
      {isOpen && panelContent}
    </div>
  );
}
