// shortcut: in-memory per instance, resets on restart; move to the DB if the app runs on several instances.
/** Giới hạn số bài khác nhau mỗi người được lấy link video trong một cửa sổ thời gian. */
export function createLinkQuota(limit: number, windowMs = 24 * 60 * 60 * 1000) {
  const seen = new Map<number, { start: number; lessons: Set<number> }>();

  return (userId: number, lessonId: number, now = Date.now()): boolean => {
    let entry = seen.get(userId);
    if (!entry || now - entry.start >= windowMs) {
      entry = { start: now, lessons: new Set() };
      seen.set(userId, entry);
    }
    if (entry.lessons.has(lessonId)) return true;
    if (entry.lessons.size >= limit) return false;
    entry.lessons.add(lessonId);
    return true;
  };
}
