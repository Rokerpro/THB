"use client";

import { useState } from "react";
import { describeCourse, matchesSearch } from "@/lib/course";
import type { LibraryCourse } from "@/lib/library";
import CourseGrid from "./CourseGrid";

export default function LibrarySearch({ courses }: { courses: LibraryCourse[] }) {
  const [search, setSearch] = useState("");
  const found = courses.filter((c) => matchesSearch(`${c.title} ${describeCourse(c.chapters)}`, search));
  return (
    <>
      <input
        type="search"
        value={search}
        onChange={(event) => setSearch(event.target.value)}
        aria-label="Search the library"
        placeholder="Search by title or language"
        className="mt-8 h-13 w-full max-w-xl border border-muted bg-well px-4 outline-none placeholder:text-muted focus:border-amber"
      />
      <p role="status" className="mt-3 text-muted">
        {!search.trim()
          ? ""
          : found.length
            ? `${found.length} of ${courses.length} courses`
            : "No course matches. Paste the video's link on the home page to build it."}
      </p>
      <CourseGrid courses={found} />
    </>
  );
}
