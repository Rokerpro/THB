import CourseGrid from "@/components/CourseGrid";
import Header from "@/components/Header";
import { getCourses } from "@/lib/library";

export const metadata = { title: "Courses" };

export default async function CoursesPage() {
  // shortcut: only the newest 60, add pages or a search when there are more.
  const courses = await getCourses(60);
  return (
    <>
      <Header />
      <main className="mx-auto w-full max-w-7xl px-4 py-12 sm:px-8 xl:px-0">
        <h1 className="font-pixel text-5xl sm:text-[56px]">Courses</h1>
        <p className="mt-2 text-lg text-muted">
          {courses.length
            ? "Already built from YouTube tutorials. They open straight away and are free."
            : "No courses yet. Paste a YouTube link on the home page to build the first one."}
        </p>
        <CourseGrid courses={courses} />
      </main>
    </>
  );
}
