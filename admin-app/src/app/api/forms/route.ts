import { NextRequest, NextResponse } from 'next/server';
import { RowDataPacket, ResultSetHeader } from 'mysql2';
import { getDbPool } from '@/lib/db';
import { normalizeSlug, randomSlug, sanitizeQuestions } from '@/lib/forms';

export const dynamic = 'force-dynamic';

const FILTERS: Record<string, string> = {
  active: 'f.is_archived = 0 AND f.is_published = 1',
  closed: 'f.is_archived = 0 AND f.is_published = 0',
  archived: 'f.is_archived = 1',
  all: '1=1',
};

export async function GET(request: NextRequest) {
  const status = new URL(request.url).searchParams.get('status') ?? 'active';
  const where = FILTERS[status] ?? FILTERS.active;
  try {
    const [rows] = await getDbPool().execute<RowDataPacket[]>(
      `SELECT f.id, f.slug, f.title, f.time_limit, f.is_published, f.is_archived,
              f.allow_multiple_attempts, f.show_result_after_submit, f.shuffle_questions,
              f.created_at, f.updated_at,
              JSON_LENGTH(f.questions) AS questions_count,
              (SELECT COUNT(*) FROM form_submissions s WHERE s.form_id = f.id) AS submissions_count
       FROM forms f WHERE ${where} ORDER BY f.id DESC`,
    );
    return NextResponse.json({ success: true, forms: rows });
  } catch (error) {
    console.error('Error listing forms:', error);
    return NextResponse.json({ error: 'Lỗi tải danh sách' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const b = await request.json();
    const title =
      typeof b.title === 'string' ? b.title.trim().slice(0, 255) : '';
    if (!title)
      return NextResponse.json({ error: 'Thiếu tiêu đề' }, { status: 400 });

    const q = sanitizeQuestions(b.questions);
    if ('error' in q)
      return NextResponse.json({ error: q.error }, { status: 400 });

    const slug = normalizeSlug(String(b.slug ?? '')) || randomSlug();
    const description =
      typeof b.description === 'string' && b.description.trim()
        ? b.description.trim()
        : null;

    const [res] = await getDbPool().execute<ResultSetHeader>(
      `INSERT INTO forms (slug, title, description, time_limit, is_published,
         allow_multiple_attempts, show_result_after_submit, shuffle_questions, questions)
       VALUES (?,?,?,?,?,?,?,?,?)`,
      [
        slug,
        title,
        description,
        Math.min(600, Math.max(0, Math.round(Number(b.time_limit)) || 0)),
        b.is_published === false ? 0 : 1,
        b.allow_multiple_attempts ? 1 : 0,
        b.show_result_after_submit === false ? 0 : 1,
        b.shuffle_questions ? 1 : 0,
        JSON.stringify(q.questions),
      ],
    );
    return NextResponse.json({ success: true, id: res.insertId, slug });
  } catch (error) {
    if ((error as { code?: string }).code === 'ER_DUP_ENTRY') {
      return NextResponse.json(
        { error: 'Slug đã tồn tại, hãy chọn slug khác' },
        { status: 409 },
      );
    }
    console.error('Error creating form:', error);
    return NextResponse.json({ error: 'Lỗi tạo bài test' }, { status: 500 });
  }
}
