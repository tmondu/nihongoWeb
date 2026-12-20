import { NextRequest, NextResponse } from 'next/server';
import { getDbPool } from '@/lib/db';
import { RowDataPacket, ResultSetHeader } from 'mysql2';

export const dynamic = 'force-dynamic';

type VideoType = 'grammar' | 'exam_review';

interface LessonRow extends RowDataPacket {
  id: number;
  title: string;
  description: string | null;
  level: string;
  video_url: string;
  video_type: VideoType;
  exam_term: string;
  is_hidden: number;
  order_num: number;
  created_at: string;
}

const VALID_VIDEO_TYPES: VideoType[] = ['grammar', 'exam_review'];
const VALID_EXAM_TERMS = ['2026-12', '2027-07'];
const toExamTerm = (term?: string) =>
  term && VALID_EXAM_TERMS.includes(term) ? term : VALID_EXAM_TERMS[0];

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const level = searchParams.get('level')?.toLowerCase();
  const query = searchParams.get('query')?.trim();
  const videoType = searchParams.get('video_type');
  const examTerm = searchParams.get('exam_term');

  try {
    const pool = getDbPool();
    const conditions: string[] = [];
    const params: (string | number)[] = [];

    if (level && ['n5', 'n4', 'n3', 'n2', 'n1'].includes(level)) {
      conditions.push('level = ?');
      params.push(level);
    }

    if (videoType && VALID_VIDEO_TYPES.includes(videoType as VideoType)) {
      conditions.push('video_type = ?');
      params.push(videoType);
    }

    if (examTerm && VALID_EXAM_TERMS.includes(examTerm)) {
      conditions.push('exam_term = ?');
      params.push(examTerm);
    }

    if (query) {
      conditions.push('(title LIKE ? OR description LIKE ?)');
      const searchPattern = `%${query}%`;
      params.push(searchPattern, searchPattern);
    }

    const whereClause =
      conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const [rows] = await pool.execute<LessonRow[]>(
      `SELECT id, title, description, level, video_url, video_type, exam_term, is_hidden, order_num, created_at 
       FROM lessons ${whereClause}        ORDER BY 
          CASE LOWER(level)
            WHEN 'n5' THEN 1
            WHEN 'n4' THEN 2
            WHEN 'n3' THEN 3
            WHEN 'n2' THEN 4
            WHEN 'n1' THEN 5
            ELSE 6
          END ASC,
          order_num ASC, 
          id ASC`,
      params,
    );

    return NextResponse.json({
      lessons: rows,
      total: rows.length,
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Database error';
    console.error('Error fetching lessons in admin:', error);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as {
      title?: string;
      description?: string;
      level?: string;
      video_url?: string;
      video_type?: string;
      exam_term?: string;
      order_num?: number | string;
    };
    const { title, description, level, video_url, video_type, order_num } =
      body;
    const examTerm = toExamTerm(body.exam_term);

    if (!title || !video_url) {
      return NextResponse.json(
        { error: 'Vui lòng cung cấp tiêu đề và đường dẫn video' },
        { status: 400 },
      );
    }

    const safeVideoType: VideoType = VALID_VIDEO_TYPES.includes(
      video_type as VideoType,
    )
      ? (video_type as VideoType)
      : 'grammar';

    const pool = getDbPool();
    const [result] = await pool.execute<ResultSetHeader>(
      `INSERT INTO lessons (title, description, level, video_url, video_type, exam_term, order_num) 
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        title.trim(),
        description ? description.trim() : null,
        (level || 'n5').toLowerCase(),
        video_url.trim(),
        safeVideoType,
        examTerm,
        Number(order_num) || 1,
      ],
    );

    return NextResponse.json({
      success: true,
      id: result.insertId,
      message: 'Thêm bài giảng mới thành công',
    });
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : 'Lỗi khi thêm bài giảng';
    console.error('Error creating lesson:', error);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  try {
    const body = (await request.json()) as {
      id?: number;
      title?: string;
      description?: string;
      level?: string;
      video_url?: string;
      video_type?: string;
      exam_term?: string;
      order_num?: number | string;
    };
    const { id, title, description, level, video_url, video_type, order_num } =
      body;
    const examTerm = toExamTerm(body.exam_term);

    if (!id || !title || !video_url) {
      return NextResponse.json(
        { error: 'Vui lòng cung cấp ID, tiêu đề và link video' },
        { status: 400 },
      );
    }

    const safeVideoType: VideoType = VALID_VIDEO_TYPES.includes(
      video_type as VideoType,
    )
      ? (video_type as VideoType)
      : 'grammar';

    const pool = getDbPool();
    const [result] = await pool.execute<ResultSetHeader>(
      `UPDATE lessons 
       SET title = ?, description = ?, level = ?, video_url = ?, video_type = ?, exam_term = ?, order_num = ? 
       WHERE id = ?`,
      [
        title.trim(),
        description ? description.trim() : null,
        (level || 'n5').toLowerCase(),
        video_url.trim(),
        safeVideoType,
        examTerm,
        Number(order_num) || 1,
        id,
      ],
    );

    if (result.affectedRows === 0) {
      return NextResponse.json(
        { error: 'Không tìm thấy bài giảng để cập nhật' },
        { status: 404 },
      );
    }

    return NextResponse.json({
      success: true,
      message: 'Cập nhật bài giảng thành công',
    });
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : 'Lỗi khi cập nhật bài giảng';
    console.error('Error updating lesson:', error);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

// Ẩn/hiện các bài theo danh sách id (một bài hoặc cả danh sách đang lọc)
export async function PATCH(request: NextRequest) {
  try {
    const { ids, is_hidden } = (await request.json()) as {
      ids?: unknown;
      is_hidden?: unknown;
    };

    if (
      typeof is_hidden !== 'boolean' ||
      !Array.isArray(ids) ||
      ids.length === 0 ||
      !ids.every(id => Number.isInteger(id))
    ) {
      return NextResponse.json(
        { error: 'Yêu cầu ẩn/hiện video không hợp lệ' },
        { status: 400 },
      );
    }

    const pool = getDbPool();
    const [result] = await pool.execute<ResultSetHeader>(
      `UPDATE lessons SET is_hidden = ? WHERE id IN (${ids.map(() => '?').join(',')})`,
      [is_hidden ? 1 : 0, ...(ids as number[])],
    );

    return NextResponse.json({ success: true, updated: result.affectedRows });
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : 'Lỗi khi ẩn/hiện video';
    console.error('Error toggling lesson visibility:', error);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');

    if (!id) {
      return NextResponse.json(
        { error: 'Vui lòng cung cấp ID bài giảng cần xóa' },
        { status: 400 },
      );
    }

    const pool = getDbPool();
    const [result] = await pool.execute<ResultSetHeader>(
      'DELETE FROM lessons WHERE id = ?',
      [id],
    );

    if (result.affectedRows === 0) {
      return NextResponse.json(
        { error: 'Không tìm thấy bài giảng để xóa' },
        { status: 404 },
      );
    }

    return NextResponse.json({
      success: true,
      message: 'Xóa bài giảng thành công',
    });
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : 'Lỗi khi xóa bài giảng';
    console.error('Error deleting lesson:', error);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
