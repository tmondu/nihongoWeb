'use client';

import { useEffect, useState } from 'react';

/** True khi /api/auth/me báo người dùng được vào mục khóa học riêng. */
export function useCourseAccess(): boolean {
  const [hasAccess, setHasAccess] = useState(false);

  useEffect(() => {
    let isMounted = true;
    fetch('/api/auth/me')
      .then(res => (res.ok ? res.json() : null))
      .then(data => {
        if (isMounted) setHasAccess(data?.can_access_courses === true);
      })
      .catch(() => {});
    return () => {
      isMounted = false;
    };
  }, []);

  return hasAccess;
}
