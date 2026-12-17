import { NextRequest, NextResponse } from 'next/server';
import { RowDataPacket } from 'mysql2';
import { getDbPool } from '@/shared/infra/server/db';
import { verifyJwt } from '@/shared/utils/auth';
import {
  FormRow,
  parseQuestions,
  toPublicForm,
} from '@/features/Forms/lib/formRow';
import { buildResult } from '@/features/Forms/lib/grading';
import type { StoredAnswers } from '@/features/Forms/types';

export const dynamic = 'force-dynamic';

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ slug: string }> },
) {
  const { slug } = await context.params;
  const token = request.cookies.get('auth_token')?.value;
  const payload = token ? await verifyJwt(token) : null;
  if (!payload?.userId) {
    return NextResponse.json(
      { error: 'unauthorized', message: 'Bạn cần đăng nhập' },
      { status: 401 },
    );
  }
  const userId = Number(payload.userId);

  try {
    const pool = getDbPool();
    const [rows] = await pool.execute<FormRow[]>(
      'SELECT * FROM forms WHERE slug = ? AND is_archived = 0',
      [slug.slice(0, 64)],
    );
    if (rows.length === 0) {
      return NextResponse.json(
        { error: 'not_found', message: 'Không tìm thấy bài test' },
        { status: 404 },
      );
    }
    const row = rows[0];
    const form = toPublicForm(row);

    const [subs] = await pool.execute<RowDataPacket[]>(
      `SELECT score, total_points, correct_count, total_questions, percentage,
              answers, time_spent
       FROM form_submissions WHERE form_id = ? AND user_id = ?
       ORDER BY id DESC LIMIT 1`,
      [row.id, userId],
    );
    const last = subs[0];

    // One attempt only and already submitted: show the result (or a receipt), never the form.
    if (last && !form.allow_multiple_attempts) {
      const stored: StoredAnswers =
        typeof last.answers === 'string'
          ? JSON.parse(last.answers)
          : last.answers;
      return NextResponse.json({
        success: true,
        form: { ...form, questions: [] },
        submitted: true,
        result: buildResult(
          parseQuestions(row.questions),
          stored,
          {
            score: last.score,
            total_points: last.total_points,
            correct_count: last.correct_count,
            percentage: last.percentage,
            time_spent: last.time_spent,
          },
          form.show_result_after_submit,
        ),
      });
    }

    if (!row.is_published) {
      return NextResponse.json(
        { error: 'closed', message: 'Bài test này đã đóng nhận bài' },
        { status: 403 },
      );
    }

    return NextResponse.json({ success: true, form, submitted: false });
  } catch (error) {
    console.error('Error fetching form:', error);
    return NextResponse.json(
      { error: 'server_error', message: 'Lỗi tải bài test' },
      { status: 500 },
    );
  }
}
