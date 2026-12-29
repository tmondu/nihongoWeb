'use client';

import { useEffect, useState } from 'react';
import { useTranslations } from 'next-intl';
import { AnimatePresence, motion } from 'framer-motion';
import clsx from 'clsx';
import {
  ChevronDown,
  Heart,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  User,
  X,
} from 'lucide-react';
import { Link, usePathname, useRouter } from '@/core/i18n/routing';
import { useInputPreferences } from '@/features/Preferences';
import { useClick } from '@/shared/hooks/generic/useAudio';
import { useCourseAccess } from '@/shared/hooks/generic/useCourseAccess';
import { removeLocaleFromPath } from '@/shared/utils/pathUtils';
import { DesktopNavLink, DesktopNavZone } from './DesktopNavItem';
import {
  findActiveHref,
  HOME_LINK,
  COURSES_LINK,
  NAV_ZONES,
  PREFERENCES_LINK,
  PROFILE_LINK,
  zoneHrefs,
  type NavLinkItem,
} from './navData';
import { inkRowClasses, NavGroupList } from './NavZoneLinks';
import SidebarPatternSwitcher from './SidebarPatternSwitcher';
import { SIDEBAR_PATTERNS, type SidebarPatternId } from './sidebarPatterns';
import { useStoredString, writeStoredString } from './useStoredString';

const PREFERENCES_VISITED_KEY = 'sidebar-preferences-visited';
const PATTERN_KEY = 'ptham-sidebar-pattern';
const PATTERN_ENABLED_KEY = 'ptham-sidebar-pattern-enabled';

const Sidebar = () => {
  const router = useRouter();
  const pathname = usePathname();
  const pathWithoutLocale = removeLocaleFromPath(pathname);
  const activeHref = findActiveHref(pathWithoutLocale);
  const t = useTranslations('navigation.menu');
  const getLabel = (key: string) => t(key as Parameters<typeof t>[0]);

  const { hotkeysOn } = useInputPreferences();
  const { playClick } = useClick();

  // Mặc định thu sidebar lại khi vào các trang
  const [isCollapsed, setIsCollapsed] = useState(true);
  const hasVisitedPreferences =
    useStoredString(PREFERENCES_VISITED_KEY, '') === 'true' ||
    pathWithoutLocale === PREFERENCES_LINK.href;
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [openZone, setOpenZone] = useState<string | null>(null);
  const storedPattern = useStoredString(PATTERN_KEY, 'sakura');
  const sidebarPattern = (
    storedPattern in SIDEBAR_PATTERNS ? storedPattern : 'sakura'
  ) as SidebarPatternId;
  const isSidebarPatternEnabled =
    useStoredString(PATTERN_ENABLED_KEY, 'true') === 'true';

  const handleSelectSidebarPattern = (id: SidebarPatternId) =>
    writeStoredString(PATTERN_KEY, id);
  const handleToggleSidebarPatternEnabled = () =>
    writeStoredString(PATTERN_ENABLED_KEY, String(!isSidebarPatternEnabled));

  const activePatternStyle = isSidebarPatternEnabled
    ? (SIDEBAR_PATTERNS[sidebarPattern]?.style ?? SIDEBAR_PATTERNS.none.style)
    : SIDEBAR_PATTERNS.none.style;

  const hasCourses = useCourseAccess();

  // Đổi trang thì đóng menu (cập nhật ngay trong render, không cần effect)
  const [previousPathname, setPreviousPathname] = useState(pathname);
  if (previousPathname !== pathname) {
    setPreviousPathname(pathname);
    setIsDrawerOpen(false);
    setIsCollapsed(true);
  }

  // Mở sẵn nhóm chứa trang hiện tại mỗi khi mở menu trên điện thoại
  const openDrawer = () => {
    playClick();
    setOpenZone(
      NAV_ZONES.find(zone => activeHref && zoneHrefs(zone).includes(activeHref))
        ?.labelKey ?? null,
    );
    setIsDrawerOpen(true);
  };
  const closeDrawer = () => setIsDrawerOpen(false);
  const navigateFromDrawer = () => {
    playClick();
    closeDrawer();
  };

  useEffect(() => {
    if (!isDrawerOpen) return;
    document.body.style.overflow = 'hidden';
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsDrawerOpen(false);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isDrawerOpen]);

  useEffect(() => {
    if (pathWithoutLocale === PREFERENCES_LINK.href) {
      writeStoredString(PREFERENCES_VISITED_KEY, 'true');
    }
  }, [pathWithoutLocale]);

  useEffect(() => {
    if (!hotkeysOn) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      // Don't trigger shortcuts when typing in form elements
      const target = event.target as HTMLElement;
      if (
        target.tagName === 'INPUT' ||
        target.tagName === 'TEXTAREA' ||
        target.isContentEditable
      ) {
        return;
      }

      if (event.key.toLowerCase() === 'h') {
        router.push('/');
      } else if (event.key.toLowerCase() === 'p') {
        router.push('/preferences');
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [hotkeysOn, router]);

  const toggleCollapsed = () => {
    playClick();
    setIsCollapsed(prev => !prev);
  };

  const renderDrawerLink = (item: NavLinkItem) => (
    <Link
      href={item.href}
      prefetch={false}
      onClick={navigateFromDrawer}
      className={clsx(
        'flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-extrabold',
        inkRowClasses('big', activeHref === item.href),
      )}
    >
      {item.icon && <item.icon className='size-5 shrink-0' />}
      <span>{item.label ?? getLabel(item.labelKey)}</span>
    </Link>
  );

  const renderDesktopLink = (item: NavLinkItem) => (
    <DesktopNavLink
      href={item.href}
      icon={item.icon ?? User}
      label={item.label ?? getLabel(item.labelKey)}
      isActive={activeHref === item.href}
      isCollapsed={isCollapsed}
      onClick={playClick}
      bounceIcon={item === PREFERENCES_LINK && !hasVisitedPreferences}
    />
  );

  return (
    <>
      {/* Mobile Top Header - Fixed/Sticky at top with 3-bar Hamburger Button on mobile */}
      <header
        id='mobile-header'
        className='sticky top-0 z-40 flex h-14 w-full shrink-0 items-center justify-between border-b border-(--border-color) bg-(--background-color)/90 px-4 backdrop-blur-md lg:hidden print:hidden'
      >
        <div className='flex items-center gap-3'>
          <button
            type='button'
            onClick={openDrawer}
            className='flex size-10 cursor-pointer items-center justify-center rounded-xl border border-(--border-color) bg-(--card-color) text-(--main-color) transition-all hover:bg-(--card-color)/80 active:scale-95'
            aria-label='Mở menu điều hướng'
            title='Menu điều hướng'
          >
            <Menu className='size-5.5' />
          </button>
          <Link
            href='/'
            prefetch={false}
            onClick={playClick}
            className='flex items-center gap-1.5 text-xl font-black tracking-tight text-(--main-color) select-none'
          >
            <span>Mondu</span>
            <Heart className='size-5 fill-current text-red-500' />
          </Link>
        </div>

        <div className='flex items-center gap-2'>
          <Link
            href='/profile'
            prefetch={false}
            onClick={playClick}
            className='flex size-10 cursor-pointer items-center justify-center rounded-xl border border-(--border-color) bg-(--card-color) text-(--secondary-color) transition-all hover:text-(--main-color) active:scale-95'
            aria-label='Tài khoản cá nhân'
            title='Tài khoản cá nhân'
          >
            <User className='size-5' />
          </Link>
        </div>
      </header>

      {/* Mobile Slide-in Drawer */}
      <AnimatePresence>
        {isDrawerOpen && (
          <>
            {/* Backdrop overlay */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              onClick={() => closeDrawer()}
              className='fixed inset-0 z-50 bg-black/60 backdrop-blur-xs lg:hidden'
            />

            {/* Slide-in Drawer panel */}
            <motion.aside
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: 'spring', damping: 26, stiffness: 280 }}
              style={activePatternStyle}
              className='fixed inset-y-0 left-0 z-50 flex w-76 max-w-[85vw] flex-col border-r border-(--border-color) shadow-2xl lg:hidden'
            >
              {/* Drawer Header */}
              <div className='flex h-16 shrink-0 items-center justify-between border-b border-(--border-color) px-4'>
                <Link
                  href='/'
                  prefetch={false}
                  onClick={() => {
                    playClick();
                    closeDrawer();
                  }}
                  className='flex items-center gap-1.5 text-2xl font-black tracking-tight text-(--main-color) select-none'
                >
                  <span>Mondu</span>
                  <Heart className='size-6 fill-current text-red-500' />
                </Link>

                <button
                  type='button'
                  onClick={() => {
                    playClick();
                    closeDrawer();
                  }}
                  className='flex size-9 cursor-pointer items-center justify-center rounded-xl border border-(--border-color)/60 bg-(--background-color)/50 text-(--secondary-color) transition-colors hover:text-(--main-color) active:scale-95'
                  aria-label='Đóng menu'
                >
                  <X className='size-5' />
                </button>
              </div>

              <nav className='flex-1 space-y-2 overflow-y-auto px-3 py-3'>
                {renderDrawerLink(HOME_LINK)}

                {NAV_ZONES.map(zone => {
                  const isOpen = openZone === zone.labelKey;
                  const toggle = () => {
                    playClick();
                    setOpenZone(isOpen ? null : zone.labelKey);
                  };
                  const rowClass =
                    'flex flex-1 cursor-pointer items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-extrabold';
                  const rowContent = (
                    <>
                      <zone.icon className='size-5 shrink-0' />
                      <span className='flex-1'>{getLabel(zone.labelKey)}</span>
                    </>
                  );
                  return (
                    <div key={zone.labelKey}>
                      {/* Một khung nút phủ cả nhãn lẫn nút sổ xuống */}
                      <div
                        className={clsx(
                          'flex items-stretch rounded-xl',
                          inkRowClasses(
                            'big',
                            !!zone.href && activeHref === zone.href,
                          ),
                        )}
                      >
                        {zone.href ? (
                          <Link
                            href={zone.href}
                            prefetch={false}
                            onClick={navigateFromDrawer}
                            className={rowClass}
                          >
                            {rowContent}
                          </Link>
                        ) : (
                          <button
                            type='button'
                            onClick={toggle}
                            className={rowClass}
                          >
                            {rowContent}
                          </button>
                        )}
                        <button
                          type='button'
                          aria-expanded={isOpen}
                          aria-label={getLabel(zone.labelKey)}
                          onClick={toggle}
                          className='flex shrink-0 cursor-pointer items-center justify-center rounded-r-xl border-l-2 border-[#16353a]/25 px-3'
                        >
                          <ChevronDown
                            className={clsx(
                              'size-4 transition-transform duration-200',
                              isOpen && 'rotate-180',
                            )}
                          />
                        </button>
                      </div>

                      {isOpen && (
                        <div className='ml-5 space-y-6 border-l-2 border-(--border-color)/50 pt-5 pb-2 pl-2'>
                          {zone.columns.flat().map(group => (
                            <NavGroupList
                              key={group.titleKey}
                              group={group}
                              activeHref={activeHref}
                              getLabel={getLabel}
                              onNavigate={navigateFromDrawer}
                            />
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}

                {hasCourses && renderDrawerLink(COURSES_LINK)}
                {renderDrawerLink(PREFERENCES_LINK)}
              </nav>

              <div className='shrink-0 px-3 py-1'>
                <SidebarPatternSwitcher
                  currentPattern={sidebarPattern}
                  isEnabled={isSidebarPatternEnabled}
                  isCollapsed={false}
                  onSelectPattern={handleSelectSidebarPattern}
                  onToggleEnabled={handleToggleSidebarPatternEnabled}
                />
              </div>

              <div className='shrink-0 border-t border-(--border-color) p-3'>
                {renderDrawerLink(PROFILE_LINK)}
              </div>
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      {/* Desktop Sidebar (Only visible on lg: and up) */}
      <aside
        id='main-sidebar'
        style={activePatternStyle}
        className={clsx(
          'hidden lg:flex lg:flex-col lg:items-start print:hidden',
          'lg:sticky lg:top-0 lg:h-screen lg:overflow-x-hidden lg:overflow-y-hidden',
          'z-30 border-(--border-color) lg:border-r',
          'lg:transition-[width,padding] lg:duration-300 lg:ease-[cubic-bezier(0.32,0.72,0,1)]',
          isCollapsed
            ? 'lg:w-24 lg:px-1.5 lg:pt-3 lg:pb-3'
            : 'lg:w-80 lg:px-3 lg:pt-6 lg:pb-4',
        )}
      >
        {/* Logo */}
        <div
          className={clsx(
            'hidden overflow-hidden transition-all duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] lg:block',
            isCollapsed
              ? 'pointer-events-none mb-0 max-h-0 opacity-0'
              : 'mb-2 max-h-16 opacity-100',
          )}
        >
          <h1 className='flex items-center gap-1.5 pl-3 text-3xl whitespace-nowrap select-none'>
            <span className='font-bold'>Mondu</span>
            <Heart className='ml-1 inline-block size-9 fill-current text-red-500' />
          </h1>
        </div>

        <nav className='scrollbar-none flex w-full flex-1 flex-col gap-2 overflow-x-hidden overflow-y-auto pb-1.5 pl-1.5'>
          {renderDesktopLink(HOME_LINK)}
          {NAV_ZONES.map(zone => (
            <DesktopNavZone
              key={zone.labelKey}
              zone={zone}
              activeHref={activeHref}
              isCollapsed={isCollapsed}
              getLabel={getLabel}
              onNavigate={playClick}
            />
          ))}
          {hasCourses && renderDesktopLink(COURSES_LINK)}
          {renderDesktopLink(PREFERENCES_LINK)}
        </nav>

        <div className='w-full px-1'>
          <SidebarPatternSwitcher
            currentPattern={sidebarPattern}
            isEnabled={isSidebarPatternEnabled}
            isCollapsed={isCollapsed}
            onSelectPattern={handleSelectSidebarPattern}
            onToggleEnabled={handleToggleSidebarPatternEnabled}
          />
        </div>

        <div className='mt-auto flex w-full shrink-0 flex-col gap-2 pt-2'>
          {renderDesktopLink(PROFILE_LINK)}

          <button
            onClick={toggleCollapsed}
            className={clsx(
              'group flex cursor-pointer items-center rounded-2xl font-extrabold',
              inkRowClasses('big', false),
              isCollapsed
                ? 'w-full flex-col justify-center gap-0.5 px-1 py-2'
                : 'w-full gap-2.5 px-2.5 py-2',
            )}
            aria-label={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            title={isCollapsed ? 'Mở rộng menu' : 'Thu gọn menu'}
          >
            <span className='flex h-7 w-7 shrink-0 items-center justify-center rounded-xl sm:h-8 sm:w-8'>
              {isCollapsed ? (
                <PanelLeftOpen className='h-5 w-5 shrink-0 transition-transform duration-300' />
              ) : (
                <PanelLeftClose className='h-5 w-5 shrink-0 transition-transform duration-300' />
              )}
            </span>
            <span
              className={clsx(
                'whitespace-nowrap transition-all duration-300 ease-[cubic-bezier(0.32,0.72,0,1)]',
                isCollapsed
                  ? 'mt-0.5 text-center text-[10px] leading-none font-semibold'
                  : 'max-w-[160px] translate-x-0 overflow-hidden text-xs font-semibold opacity-100',
              )}
            >
              {isCollapsed ? 'Mở rộng' : 'Thu gọn menu'}
            </span>
          </button>
        </div>
      </aside>
    </>
  );
};

export default Sidebar;
