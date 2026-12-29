import { cookies } from 'next/headers';
import type { RowDataPacket } from 'mysql2';
import { getDbPool } from '@/shared/infra/server/db';
import { verifyJwt } from '@/shared/utils/auth';

interface CourseAccessRow {
  can_access_courses?: number | boolean | null;
  is_admin?: number | boolean | null;
}

/** Khóa học riêng: chỉ học viên được admin cấp quyền (hoặc admin) mới thấy. */
export function hasCourseAccess(row?: CourseAccessRow | null): boolean {
  return Boolean(row && (row.can_access_courses || row.is_admin));
}

/**
 * Kiểm tra ở server bằng JWT + DB. Không tin cookie admin phía client,
 * vì cookie đó tự đặt được.
 */
export async function getCourseAccess(): Promise<boolean> {
  const token = (await cookies()).get('auth_token')?.value;
  if (!token) return false;
  const payload = await verifyJwt(token);
  if (!payload?.userId) return false;

  try {
    const [rows] = await getDbPool().execute<RowDataPacket[]>(
      'SELECT can_access_courses, is_admin FROM users WHERE id = ? AND deleted_at IS NULL',
      [payload.userId as number],
    );
    return hasCourseAccess(rows[0] as CourseAccessRow | undefined);
  } catch (error) {
    console.error('Course access check failed:', error);
    return false;
  }
}
