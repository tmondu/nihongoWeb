import { NextRequest, NextResponse } from 'next/server';
import { RowDataPacket } from 'mysql2';
import { getDbPool } from '@/lib/db';
import type { FormQuestion } from '@/lib/forms';

export const dynamic = 'force-dynamic';

type Ctx = { params: Promise<{ id: string }> };

interface SubmissionRow extends RowDataPacket {
  percentage: number;
  time_spent: number;
}

const parse = <T>(v: unknown, fallback: T): T => {
  try {
    return (typeof v === 'string' ? JSON.parse(v) : v) as T;
  } catch {
    return fallback;
  }
};

export async function GET(_req: NextRequest, { params }: Ctx) {
  const { id } = await params;
  try {
    const pool = getDbPool();
    const [forms] = await pool.execute<RowDataPacket[]>(
      'SELECT id, slug, title, questions FROM forms WHERE id = ?',
      [Number(id)],
    );
    if (forms.length === 0) {
      return NextResponse.json({ error: 'Không tìm thấy' }, { status: 404 });
    }
    const questions = parse<FormQuestion[]>(forms[0].questions, []);

    const [rows] = await pool.execute<SubmissionRow[]>(
      `SELECT s.id, s.user_id, s.score, s.total_points, s.correct_count,
              s.total_questions, s.percentage, s.answers, s.time_spent, s.created_at,
              u.email, u.display_name, u.sbd
       FROM form_submissions s JOIN users u ON u.id = s.user_id
       WHERE s.form_id = ? ORDER BY s.id DESC`,
      [Number(id)],
    );
    const submissions = rows.map(r => ({
      ...r,
      answers: parse<Record<string, { value: string[]; correct: boolean }>>(
        r.answers,
        {},
      ),
    }));

    // Per-question stats: % correct and how many picked each option.
    const stats = questions.map(q => {
      const picks: Record<string, number> = {};
      let correct = 0;
      for (const s of submissions) {
        const a = s.answers[q.id];
        if (a?.correct) correct++;
        if (q.type !== 'short_answer') {
          for (const v of a?.value ?? []) picks[v] = (picks[v] ?? 0) + 1;
        }
      }
      return {
        id: q.id,
        correct_rate: submissions.length
          ? Math.round((correct / submissions.length) * 100)
          : 0,
        picks,
      };
    });

    const n = submissions.length;
    const sum = (f: (s: (typeof submissions)[number]) => number) =>
      submissions.reduce((t, s) => t + f(s), 0);
    const summary = {
      count: n,
      avg_percentage: n ? Math.round(sum(s => s.percentage) / n) : 0,
      max_percentage: n ? Math.max(...submissions.map(s => s.percentage)) : 0,
      min_percentage: n ? Math.min(...submissions.map(s => s.percentage)) : 0,
      avg_time: n ? Math.round(sum(s => s.time_spent) / n) : 0,
    };

    return NextResponse.json({
      success: true,
      form: { id: forms[0].id, slug: forms[0].slug, title: forms[0].title },
      questions,
      summary,
      stats,
      submissions,
    });
  } catch (error) {
    console.error('Error fetching form submissions:', error);
    return NextResponse.json({ error: 'Lỗi tải kết quả' }, { status: 500 });
  }
}

/** DELETE ?submissionId=N removes one attempt (lets that student retry). */
export async function DELETE(request: NextRequest, { params }: Ctx) {
  const { id } = await params;
  const submissionId = Number(
    new URL(request.url).searchParams.get('submissionId'),
  );
  if (!Number.isInteger(submissionId) || submissionId <= 0) {
    return NextResponse.json({ error: 'Thiếu submissionId' }, { status: 400 });
  }
  try {
    await getDbPool().execute(
      'DELETE FROM form_submissions WHERE id = ? AND form_id = ?',
      [submissionId, Number(id)],
    );
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error deleting submission:', error);
    return NextResponse.json({ error: 'Lỗi xóa lượt nộp' }, { status: 500 });
  }
}
