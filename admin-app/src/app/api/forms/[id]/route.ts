import { NextRequest, NextResponse } from 'next/server';
import { RowDataPacket, ResultSetHeader } from 'mysql2';
import { getDbPool } from '@/lib/db';
import { normalizeSlug, sanitizeQuestions } from '@/lib/forms';

export const dynamic = 'force-dynamic';

type Ctx = { params: Promise<{ id: string }> };

export async function GET(_req: NextRequest, { params }: Ctx) {
  const { id } = await params;
  try {
    const [rows] = await getDbPool().execute<RowDataPacket[]>(
      'SELECT * FROM forms WHERE id = ?',
      [Number(id)],
    );
    if (rows.length === 0) {
      return NextResponse.json({ error: 'Không tìm thấy' }, { status: 404 });
    }
    const r = rows[0];
    const questions =
      typeof r.questions === 'string' ? JSON.parse(r.questions) : r.questions;
    return NextResponse.json({ success: true, form: { ...r, questions } });
  } catch (error) {
    console.error('Error fetching form:', error);
    return NextResponse.json({ error: 'Lỗi tải bài test' }, { status: 500 });
  }
}

/** Partial update: only the fields present in the body change (used by quick toggles too). */
export async function PUT(request: NextRequest, { params }: Ctx) {
  const { id } = await params;
  try {
    const b = await request.json();
    const sets: string[] = [];
    const vals: (string | number | null)[] = [];

    if ('title' in b) {
      const t = typeof b.title === 'string' ? b.title.trim().slice(0, 255) : '';
      if (!t)
        return NextResponse.json({ error: 'Thiếu tiêu đề' }, { status: 400 });
      sets.push('title = ?');
      vals.push(t);
    }
    if ('slug' in b) {
      const s = normalizeSlug(String(b.slug ?? ''));
      if (!s)
        return NextResponse.json(
          { error: 'Slug không hợp lệ' },
          { status: 400 },
        );
      sets.push('slug = ?');
      vals.push(s);
    }
    if ('description' in b) {
      sets.push('description = ?');
      vals.push(
        typeof b.description === 'string' && b.description.trim()
          ? b.description.trim()
          : null,
      );
    }
    if ('time_limit' in b) {
      sets.push('time_limit = ?');
      vals.push(
        Math.min(600, Math.max(0, Math.round(Number(b.time_limit)) || 0)),
      );
    }
    for (const k of [
      'is_published',
      'is_archived',
      'allow_multiple_attempts',
      'show_result_after_submit',
      'shuffle_questions',
    ]) {
      if (k in b) {
        sets.push(`${k} = ?`);
        vals.push(b[k] ? 1 : 0);
      }
    }
    if ('questions' in b) {
      const q = sanitizeQuestions(b.questions);
      if ('error' in q)
        return NextResponse.json({ error: q.error }, { status: 400 });
      sets.push('questions = ?');
      vals.push(JSON.stringify(q.questions));
    }
    if (sets.length === 0) {
      return NextResponse.json(
        { error: 'Không có gì để cập nhật' },
        { status: 400 },
      );
    }

    const [res] = await getDbPool().execute<ResultSetHeader>(
      `UPDATE forms SET ${sets.join(', ')} WHERE id = ?`,
      [...vals, Number(id)],
    );
    if (res.affectedRows === 0) {
      return NextResponse.json({ error: 'Không tìm thấy' }, { status: 404 });
    }
    return NextResponse.json({ success: true });
  } catch (error) {
    if ((error as { code?: string }).code === 'ER_DUP_ENTRY') {
      return NextResponse.json(
        { error: 'Slug đã tồn tại, hãy chọn slug khác' },
        { status: 409 },
      );
    }
    console.error('Error updating form:', error);
    return NextResponse.json({ error: 'Lỗi cập nhật' }, { status: 500 });
  }
}

export async function DELETE(_req: NextRequest, { params }: Ctx) {
  const { id } = await params;
  try {
    await getDbPool().execute('DELETE FROM forms WHERE id = ?', [Number(id)]);
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error deleting form:', error);
    return NextResponse.json({ error: 'Lỗi xóa' }, { status: 500 });
  }
}
