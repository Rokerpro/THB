"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { demoChapter } from "@/lib/demo";
import CheckpointPanel from "./CheckpointPanel";

const ignore = () => {};

export default function DemoCheckpoint() {
  const router = useRouter();
  return (
    <CheckpointPanel
      chapter={demoChapter}
      number={1}
      last
      review={[]}
      draftKey="thb-code:demo"
      onAnswer={ignore}
      onTaskAttempt={ignore}
      onFinish={ignore}
      onSkip={() => router.push("/library")}
      ending={
        <>
          <h2 className="font-pixel text-4xl sm:text-[44px]">That is one checkpoint</h2>
          <p className="mt-4 max-w-md text-muted">
            In a course, the video plays on from here. The questions you missed come back at the next stop.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link href="/library" className="btn btn-primary">
              Pick a course
            </Link>
            <Link href="/" className="btn">
              Use my own video
            </Link>
          </div>
        </>
      }
    />
  );
}
