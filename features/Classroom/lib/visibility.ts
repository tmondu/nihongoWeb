/** Kì thi có video nhưng tất cả đều bị ẩn thì coi là đã kết thúc. */
export function splitHiddenLessons<
  T extends { exam_term: string; is_hidden: number },
>(lessons: T[]): { visible: T[]; endedTerms: string[] } {
  const visible = lessons.filter(l => !l.is_hidden);
  const openTerms = new Set(visible.map(l => l.exam_term));
  const endedTerms = [...new Set(lessons.map(l => l.exam_term))].filter(
    term => !openTerms.has(term),
  );
  return { visible, endedTerms };
}
