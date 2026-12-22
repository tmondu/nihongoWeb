import { NextRequest, NextResponse } from 'next/server';
import { getDbPool } from '@/shared/infra/server/db';
import { verifyJwt } from '@/shared/utils/auth';
import { canAccessLessonByType } from '@/features/Classroom/lib/permissions';
import { splitHiddenLessons } from '@/features/Classroom/lib/visibility';
import { createLinkQuota } from '@/features/Classroom/lib/linkQuota';
import { RowDataPacket } from 'mysql2';

export const dynamic = 'force-dynamic';

// Mỗi học viên chỉ lấy link của tối đa 40 bài khác nhau mỗi ngày
const allowLessonLink = createLinkQuota(40);

interface LessonRow extends RowDataPacket {
  id: number;
  title: string;
  description: string | null;
  level: string;
  video_url: string;
  video_type: 'grammar' | 'exam_review';
  exam_term: string;
  is_hidden: number;
  order_num: number;
  created_at: string;
}

interface UserRow extends RowDataPacket {
  id: number;
  email: string;
  display_name?: string | null;
  is_approved: number;
  can_watch_video: number;
  level: string;
  is_admin: number;
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const id = searchParams.get('id');
  const level = searchParams.get('level')?.toLowerCase();
  const videoType = searchParams.get('video_type');

  const token = request.cookies.get('auth_token')?.value;

  let currentUser: UserRow | null = null;
  if (token) {
    const payload = await verifyJwt(token);
    if (payload?.userId) {
      try {
        const pool = getDbPool();
        const [users] = await pool.execute<UserRow[]>(
          'SELECT id, email, display_name, is_approved, can_watch_video, level, is_admin FROM users WHERE id = ?',
          [payload.userId as number],
        );
        if (users[0]) {
          currentUser = users[0];
        }
      } catch (err) {
        console.error('Error fetching user info in /api/lessons:', err);
      }
    }
  }

  try {
    const pool = getDbPool();
    const conditions: string[] = [];
    const params: (string | number)[] = [];

    if (id) {
      conditions.push('id = ?', 'is_hidden = 0');
      params.push(Number(id));
    } else {
      if (level && ['n5', 'n4', 'n3', 'n2', 'n1'].includes(level)) {
        conditions.push('level = ?');
        params.push(level);
      }
      if (videoType && ['grammar', 'exam_review'].includes(videoType)) {
        conditions.push('video_type = ?');
        params.push(videoType);
      }
    }

    const whereClause =
      conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const query = `
      SELECT id, title, description, level, video_url, video_type, exam_term, is_hidden, order_num, created_at
      FROM lessons
      ${whereClause}
      ORDER BY 
        CASE LOWER(level)
          WHEN 'n5' THEN 1
          WHEN 'n4' THEN 2
          WHEN 'n3' THEN 3
          WHEN 'n2' THEN 4
          WHEN 'n1' THEN 5
          ELSE 6
        END ASC,
        order_num ASC, 
        id ASC`;

    const [lessons] = await pool.execute<LessonRow[]>(query, params);

    // If requesting a specific lesson
    if (id) {
      if (!currentUser) {
        return NextResponse.json(
          {
            error: 'unauthorized',
            message: 'Vui lòng đăng nhập để xem video bài giảng.',
          },
          { status: 401 },
        );
      }

      if (lessons.length === 0) {
        return NextResponse.json(
          { error: 'not_found', message: 'Không tìm thấy bài giảng.' },
          { status: 404 },
        );
      }

      const targetLesson = lessons[0];
      const lessonVideoType = targetLesson.video_type || 'grammar';

      // Grammar: must have can_watch_video permission
      if (
        lessonVideoType === 'grammar' &&
        !currentUser.is_admin &&
        !currentUser.can_watch_video
      ) {
        return NextResponse.json(
          {
            error: 'pending',
            message:
              'Tài khoản của bạn chưa được cấp quyền xem video bài giảng. Vui lòng liên hệ giáo viên để được kích hoạt quyền học.',
            user: {
              email: currentUser.email,
              display_name: currentUser.display_name,
              can_watch_video: false,
              level: currentUser.level || 'n5',
            },
          },
          { status: 403 },
        );
      }

      const hasLevelAccess = canAccessLessonByType({
        userLevel: currentUser.level,
        lessonLevel: targetLesson.level,
        isAdmin: currentUser.is_admin,
        canWatchVideo: currentUser.can_watch_video,
        videoType: lessonVideoType,
      });

      if (!hasLevelAccess) {
        const userLvl = (currentUser.level || 'n5').toUpperCase();
        const lessonLvl = (targetLesson.level || 'n5').toUpperCase();
        return NextResponse.json(
          {
            error: 'forbidden_level',
            message: `Bài giảng này thuộc cấp độ ${lessonLvl}. Tài khoản của bạn hiện ở cấp độ ${userLvl}. Vui lòng nâng cấp khóa học để mở khóa bài học này.`,
            requiredLevel: lessonLvl,
            userLevel: userLvl,
            user: {
              id: currentUser.id,
              email: currentUser.email,
              display_name: currentUser.display_name,
              can_watch_video: Boolean(currentUser.can_watch_video),
              level: currentUser.level || 'n5',
              is_admin: Boolean(currentUser.is_admin),
            },
          },
          { status: 403 },
        );
      }

      if (
        !currentUser.is_admin &&
        !allowLessonLink(currentUser.id, targetLesson.id)
      ) {
        console.warn(
          `Lesson link quota exceeded: user ${currentUser.id} lesson ${targetLesson.id}`,
        );
        return NextResponse.json(
          {
            error: 'rate_limited',
            message:
              'Hôm nay bạn đã mở quá nhiều bài giảng. Vui lòng thử lại vào ngày mai.',
          },
          { status: 429 },
        );
      }

      return NextResponse.json({
        success: true,
        lessons: [targetLesson],
        total: 1,
        user: {
          id: currentUser.id,
          email: currentUser.email,
          display_name: currentUser.display_name,
          can_watch_video: Boolean(currentUser.can_watch_video),
          level: currentUser.level || 'n5',
          is_admin: Boolean(currentUser.is_admin),
        },
      });
    }

    // Query progress for currentUser if logged in
    const progressMap = new Map<
      number,
      {
        progress_percent: number;
        is_completed: number;
        last_position_seconds: number;
      }
    >();

    if (currentUser) {
      try {
        const [progressRows] = await pool.execute<
          (RowDataPacket & {
            lesson_id: number;
            progress_percent: number;
            is_completed: number;
            last_position_seconds: number;
          })[]
        >(
          'SELECT lesson_id, progress_percent, is_completed, last_position_seconds FROM lesson_video_progress WHERE user_id = ?',
          [currentUser.id],
        );
        for (const row of progressRows) {
          progressMap.set(row.lesson_id, {
            progress_percent: row.progress_percent,
            is_completed: row.is_completed,
            last_position_seconds: row.last_position_seconds,
          });
        }
      } catch (err) {
        console.error('Error querying lesson progress in /api/lessons:', err);
      }
    }

    const { visible, endedTerms } = splitHiddenLessons(lessons);

    // Sanitize lessons: apply per-type permission rules
    const sanitizedLessons = visible.map(l => {
      const lVideoType = l.video_type || 'grammar';
      // Khách chưa đăng nhập không nhận link video nào, kể cả chữa đề
      const isAllowed =
        currentUser !== null &&
        canAccessLessonByType({
          userLevel: currentUser?.level,
          lessonLevel: l.level,
          isAdmin: currentUser?.is_admin,
          canWatchVideo: currentUser?.can_watch_video,
          videoType: lVideoType,
        });

      const prog = progressMap.get(l.id);

      return {
        ...l,
        // Link chỉ trả khi mở từng bài (?id=), danh sách không chứa link
        video_url: '',
        is_locked: !isAllowed,
        progress_percent: prog?.progress_percent ?? 0,
        is_completed: Boolean(prog?.is_completed),
        last_position: prog?.last_position_seconds ?? 0,
      };
    });

    return NextResponse.json({
      success: true,
      lessons: sanitizedLessons,
      endedTerms,
      total: sanitizedLessons.length,
      user: currentUser
        ? {
            id: currentUser.id,
            email: currentUser.email,
            display_name: currentUser.display_name,
            can_watch_video: Boolean(currentUser.can_watch_video),
            level: currentUser.level || 'n5',
            is_admin: Boolean(currentUser.is_admin),
          }
        : null,
    });
  } catch (error) {
    console.error('Error in /api/lessons:', error);
    return NextResponse.json(
      { error: 'server_error', message: 'Lỗi tải danh sách bài giảng.' },
      { status: 500 },
    );
  }
}
