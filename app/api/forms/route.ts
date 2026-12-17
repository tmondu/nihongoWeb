import { NextRequest, NextResponse } from 'next/server';
import { RowDataPacket } from 'mysql2';
import { getDbPool } from '@/shared/infra/server/db';
import { verifyJwt } from '@/shared/utils/auth';
import type { FormHistoryItem } from '@/features/Forms/types';

export const dynamic = 'force-dynamic';

/** Only the current user's own submissions. Never lists other forms, so share links stay private. */
export async function GET(request: NextRequest) {
  const token = request.cookies.get('auth_token')?.value;
  const payload = token ? await verifyJwt(token) : null;
  if (!payload?.userId) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const [rows] = await getDbPool().execute<RowDataPacket[]>(
      `SELECT f.slug, f.title, f.show_result_after_submit, s.score, s.total_points,
              s.percentage, s.created_at
       FROM form_submissions s
       JOIN forms f ON f.id = s.form_id
       WHERE s.user_id = ?
       ORDER BY s.id DESC
       LIMIT 100`,
      [Number(payload.userId)],
    );
    const history: FormHistoryItem[] = rows.map(r => ({
      slug: r.slug,
      title: r.title,
      score: r.score,
      total_points: r.total_points,
      percentage: r.percentage,
      show_result: Boolean(r.show_result_after_submit),
      created_at: r.created_at,
    }));
    return NextResponse.json({ success: true, history });
  } catch (error) {
    console.error('Error fetching form history:', error);
    return NextResponse.json({ error: 'server_error' }, { status: 500 });
  }
}
