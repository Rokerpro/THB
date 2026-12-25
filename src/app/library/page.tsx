import Header from "@/components/Header";
import LibrarySearch from "@/components/LibrarySearch";
import { getCourses } from "@/lib/library";

export const metadata = { title: "Library" };

export default async function LibraryPage() {
  // shortcut: the browser searches the newest 1000, search in the database when there are more.
  const courses = await getCourses(1000);
  return (
    <>
      <Header />
      <main className="mx-auto w-full max-w-7xl px-4 py-12 sm:px-8 xl:px-0">
        <h1 className="font-pixel text-5xl sm:text-[56px]">Library</h1>
        <p className="mt-2 text-lg text-muted">
          {courses.length
            ? "Courses already built from YouTube tutorials. They open straight away and are free."
            : "No courses yet. Paste a YouTube link on the home page to build the first one."}
        </p>
        {courses.length > 0 && <LibrarySearch courses={courses} />}
      </main>
    </>
  );
}
