import { formatTime } from "@/lib/course";
import type { LibraryCourse } from "@/lib/library";
import CourseCard from "./CourseCard";

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

function describe({ chapters }: LibraryCourse) {
  const languages = chapters.flatMap((c) => c.tasks?.language ?? []);
  const names = [
    ...(languages.includes("javascript") ? ["JavaScript"] : []),
    ...(languages.includes("python") ? ["Python"] : []),
  ];
  const tasks = languages.length ? `${plural(languages.length, `${names.join(" and ")} task`)}` : "quizzes only";
  return `${plural(chapters.length, "chapter")}, ${tasks}`;
}

export default function CourseGrid({ courses }: { courses: LibraryCourse[] }) {
  return (
    <ul className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
      {courses.map((course) => (
        <CourseCard
          key={course.youtube_id}
          youtubeId={course.youtube_id}
          title={course.title}
          duration={formatTime(course.duration_seconds)}
          details={describe(course)}
        />
      ))}
    </ul>
  );
}
