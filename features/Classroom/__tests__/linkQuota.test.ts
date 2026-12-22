import { describe, expect, it } from 'vitest';
import { createLinkQuota } from '@/features/Classroom/lib/linkQuota';

describe('createLinkQuota', () => {
  it('blocks a new lesson past the limit but allows repeats', () => {
    const allow = createLinkQuota(2);
    expect(allow(1, 10)).toBe(true);
    expect(allow(1, 11)).toBe(true);
    expect(allow(1, 12)).toBe(false);
    expect(allow(1, 10)).toBe(true);
  });

  it('counts each user separately', () => {
    const allow = createLinkQuota(1);
    expect(allow(1, 10)).toBe(true);
    expect(allow(2, 11)).toBe(true);
  });

  it('resets after the window', () => {
    const allow = createLinkQuota(1, 1000);
    expect(allow(1, 10, 0)).toBe(true);
    expect(allow(1, 11, 500)).toBe(false);
    expect(allow(1, 11, 1000)).toBe(true);
  });
});
