import { describeCourse, formatTime } from "@/lib/course";
import type { LibraryCourse } from "@/lib/library";
import CourseCard from "./CourseCard";

export default function CourseGrid({ courses }: { courses: LibraryCourse[] }) {
  return (
    <ul className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
      {courses.map((course) => (
        <CourseCard
          key={course.youtube_id}
          youtubeId={course.youtube_id}
          title={course.title}
          duration={formatTime(course.duration_seconds)}
          details={describeCourse(course.chapters)}
        />
      ))}
    </ul>
  );
}
