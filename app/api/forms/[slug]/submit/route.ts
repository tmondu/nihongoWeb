import { NextRequest, NextResponse } from 'next/server';
import { ResultSetHeader } from 'mysql2';
import { getDbPool } from '@/shared/infra/server/db';
import { verifyJwt } from '@/shared/utils/auth';
import { FormRow, parseQuestions } from '@/features/Forms/lib/formRow';
import { buildResult, gradeForm } from '@/features/Forms/lib/grading';

export const dynamic = 'force-dynamic';

export async function POST(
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
    const body = await request.json();
    const submitted: Record<string, string[]> =
      body && typeof body.answers === 'object' && body.answers
        ? body.answers
        : {};
    const timeSpent = Math.max(0, Math.floor(Number(body?.time_spent) || 0));

    const pool = getDbPool();
    const [rows] = await pool.execute<FormRow[]>(
      'SELECT * FROM forms WHERE slug = ? AND is_archived = 0 AND is_published = 1',
      [slug.slice(0, 64)],
    );
    if (rows.length === 0) {
      return NextResponse.json(
        { error: 'closed', message: 'Bài test không tồn tại hoặc đã đóng' },
        { status: 404 },
      );
    }
    const row = rows[0];
    const questions = parseQuestions(row.questions);
    if (questions.length === 0) {
      return NextResponse.json(
        { error: 'invalid', message: 'Bài test chưa có câu hỏi' },
        { status: 400 },
      );
    }

    const g = gradeForm(questions, submitted);
    const values = [
      row.id,
      userId,
      g.score,
      g.totalPoints,
      g.correctCount,
      questions.length,
      g.percentage,
      JSON.stringify(g.stored),
      timeSpent,
    ];
    const cols =
      'form_id, user_id, score, total_points, correct_count, total_questions, percentage, answers, time_spent';

    // Single attempt: insert only if this user has no submission yet (atomic, blocks double-submit).
    const [res] = row.allow_multiple_attempts
      ? await pool.execute<ResultSetHeader>(
          `INSERT INTO form_submissions (${cols}) VALUES (?,?,?,?,?,?,?,?,?)`,
          values,
        )
      : await pool.execute<ResultSetHeader>(
          `INSERT INTO form_submissions (${cols})
           SELECT ?,?,?,?,?,?,?,?,? FROM DUAL
           WHERE NOT EXISTS (SELECT 1 FROM form_submissions WHERE form_id = ? AND user_id = ?)`,
          [...values, row.id, userId],
        );

    if (res.affectedRows === 0) {
      return NextResponse.json(
        { error: 'already_submitted', message: 'Bạn đã nộp bài này rồi' },
        { status: 409 },
      );
    }

    return NextResponse.json({
      success: true,
      result: buildResult(
        questions,
        g.stored,
        {
          score: g.score,
          total_points: g.totalPoints,
          correct_count: g.correctCount,
          percentage: g.percentage,
          time_spent: timeSpent,
        },
        Boolean(row.show_result_after_submit),
      ),
    });
  } catch (error) {
    console.error('Error submitting form:', error);
    return NextResponse.json(
      { error: 'server_error', message: 'Lỗi chấm bài' },
      { status: 500 },
    );
  }
}
