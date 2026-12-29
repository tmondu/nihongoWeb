import { notFound } from 'next/navigation';
import { getCourseAccess } from '@/features/Courses/lib/courseAccess';

// Người không có quyền nhận đúng trang 404 như đường dẫn không tồn tại,
// nên không biết web có mục khóa học. Không đặt metadata để tiêu đề không lộ.
export default async function CoursesPage() {
  if (!(await getCourseAccess())) notFound();

  return (
    <div className='mx-auto min-h-[100dvh] w-full max-w-6xl px-4 py-8 md:px-8 md:py-12'>
      <h1 className='text-3xl font-bold tracking-tight text-(--foreground-color) md:text-4xl'>
        Khóa học
      </h1>
      <p className='mt-3 text-sm text-(--secondary-color)'>
        Nội dung khóa học đang được chuẩn bị.
      </p>
    </div>
  );
}
