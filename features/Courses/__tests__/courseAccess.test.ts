import { describe, expect, it, vi } from 'vitest';

vi.mock('next/headers', () => ({ cookies: vi.fn() }));
vi.mock('@/shared/infra/server/db', () => ({ getDbPool: vi.fn() }));

import { hasCourseAccess } from '@/features/Courses/lib/courseAccess';

describe('hasCourseAccess', () => {
  it('allows granted students and admins only', () => {
    expect(hasCourseAccess({ can_access_courses: 1, is_admin: 0 })).toBe(true);
    expect(hasCourseAccess({ can_access_courses: 0, is_admin: 1 })).toBe(true);
    expect(hasCourseAccess({ can_access_courses: 0, is_admin: 0 })).toBe(false);
    expect(hasCourseAccess(undefined)).toBe(false);
  });
});
