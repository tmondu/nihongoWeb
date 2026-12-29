import {
  BookMarked,
  BookOpen,
  ClipboardCheck,
  FileCheck,
  Gamepad2,
  GraduationCap,
  House,
  Languages,
  Layers,
  LayoutGrid,
  type LucideIcon,
  Map as MapIcon,
  MessageCircle,
  Mic,
  Package,
  Puzzle,
  Repeat,
  Search,
  SlidersHorizontal,
  Star,
  User,
  Video,
} from 'lucide-react';

export interface NavLinkItem {
  href: string;
  labelKey: string;
  icon?: LucideIcon;
  /** Japanese character used instead of an icon (あ, 語, 字) */
  charIcon?: string;
  /** Quick links shown as small chips under the item */
  levels?: { href: string; label: string }[];
  /** Nhãn viết thẳng, dùng khi không muốn đưa vào file dịch */
  label?: string;
}

export interface NavGroup {
  titleKey: string;
  links: NavLinkItem[];
}

export interface NavZone {
  labelKey: string;
  icon: LucideIcon;
  /** Page listing the zone's links, opened by clicking the zone itself */
  href?: string;
  /** Each inner array is one column of the flyout */
  columns: NavGroup[][];
}

const jlptLevels = (base: string, prefix = '') =>
  ['5', '4', '3', '2', '1'].map(n => ({
    href: `${base}/${prefix}n${n}`,
    label: `N${n}`,
  }));

export const HOME_LINK: NavLinkItem = {
  href: '/',
  labelKey: 'home',
  icon: House,
};

export const PREFERENCES_LINK: NavLinkItem = {
  href: '/preferences',
  labelKey: 'preferences',
  icon: SlidersHorizontal,
};

export const PROFILE_LINK: NavLinkItem = {
  href: '/profile',
  labelKey: 'profile',
  icon: User,
};

export const NAV_ZONES: NavZone[] = [
  {
    labelKey: 'zoneStudy',
    icon: BookOpen,
    href: '/hoc-tap',
    columns: [
      [
        {
          titleKey: 'groupLearn',
          links: [
            { href: '/kana', labelKey: 'kana', charIcon: 'あ' },
            {
              href: '/vocabulary',
              labelKey: 'vocabulary',
              charIcon: '語',
              levels: jlptLevels('/vocabulary', 'jlpt-'),
            },
            { href: '/shadowing', labelKey: 'kaiwaTopics', icon: Mic },
            {
              href: '/grammar',
              labelKey: 'grammar',
              charIcon: '文',
              levels: jlptLevels('/grammar'),
            },
            {
              href: '/grammar/kaiwa',
              labelKey: 'grammarKaiwa',
              icon: MessageCircle,
            },
          ],
        },
        {
          titleKey: 'kanji',
          links: [
            { href: '/kanji', labelKey: 'kanji', charIcon: '字' },
            { href: '/kanji/search', labelKey: 'kanjiSearch', icon: Search },
            {
              href: '/kanji/thamkanji',
              labelKey: 'thamKanji',
              icon: LayoutGrid,
            },
            {
              href: '/kanji/radicals',
              labelKey: 'kanjiRadicals',
              icon: Puzzle,
            },
            { href: '/kanjipro', labelKey: 'kanjiPro', icon: Layers },
          ],
        },
      ],
      [
        {
          titleKey: 'practice',
          links: [
            { href: '/assessment', labelKey: 'assessment', icon: FileCheck },
            { href: '/exercises', labelKey: 'exercises', icon: ClipboardCheck },
            { href: '/jlpt', labelKey: 'jlptExams', icon: FileCheck },
            { href: '/solutions', labelKey: 'solutions', icon: FileCheck },
          ],
        },
        {
          titleKey: 'groupYours',
          links: [
            { href: '/progress', labelKey: 'progress', icon: Star },
            {
              href: '/progress/roadmap',
              labelKey: 'personalRoadmap',
              icon: MapIcon,
            },
          ],
        },
      ],
      [
        {
          titleKey: 'tools',
          links: [
            { href: '/translate', labelKey: 'translate', icon: Languages },
            { href: '/conjugate', labelKey: 'conjugate', icon: Repeat },
            { href: '/reader', labelKey: 'reader', icon: BookMarked },
            { href: '/anki-converter', labelKey: 'converter', icon: Package },
          ],
        },
        {
          titleKey: 'entertainment',
          links: [
            { href: '/thamlet', labelKey: 'thamlet', icon: Layers },
            { href: '/experiments', labelKey: 'experiments', icon: Gamepad2 },
          ],
        },
      ],
    ],
  },
  {
    labelKey: 'zoneAdvanced',
    icon: GraduationCap,
    href: '/lo-trinh',
    columns: [
      [
        {
          titleKey: 'classroomGroup',
          links: [
            { href: '/classroom', labelKey: 'classroom', icon: Video },
            { href: '/giao-trinh', labelKey: 'curriculum', icon: BookOpen },
          ],
        },
      ],
    ],
  },
];

// Mục khóa học riêng: dòng riêng trên menu, chỉ hiện khi người dùng có quyền.
// Nhãn viết thẳng để file dịch (gửi cho mọi người) không lộ mục này.
export const COURSES_LINK: NavLinkItem = {
  href: '/khoa-hoc',
  labelKey: 'courses',
  label: 'Khóa học',
  icon: GraduationCap,
};

export const zoneHrefs = (zone: NavZone): string[] => [
  ...(zone.href ? [zone.href] : []),
  ...zone.columns
    .flat()
    .flatMap(group => group.links)
    .flatMap(link => [link.href, ...(link.levels?.map(l => l.href) ?? [])]),
];

const ALL_HREFS = [
  HOME_LINK.href,
  PREFERENCES_LINK.href,
  PROFILE_LINK.href,
  COURSES_LINK.href,
  ...NAV_ZONES.flatMap(zoneHrefs),
];

/**
 * The nav entry that owns a path: the longest href equal to it or a parent of it,
 * so /kanji/search does not also light up /kanji.
 */
export const findActiveHref = (path: string): string | undefined =>
  ALL_HREFS.filter(href => path === href || path.startsWith(`${href}/`)).sort(
    (a, b) => b.length - a.length,
  )[0];
