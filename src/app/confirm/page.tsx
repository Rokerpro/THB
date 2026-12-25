import { redirect } from "next/navigation";
import { Suspense } from "react";
import ConfirmButtons from "@/components/ConfirmButtons";
import Header from "@/components/Header";
import { Thumbnail } from "@/components/ui";
import { hasFreeCourse } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { fetchVideoInfo } from "@/lib/video-info";
import { extractYoutubeId } from "@/lib/youtube-id";

export const metadata = { title: "Is this your video?" };

async function Video({ searchParams }: Pick<PageProps<"/confirm">, "searchParams">) {
  const { v } = await searchParams;
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getClaims();
  if (!auth) redirect("/login");
  const youtubeId = extractYoutubeId(`https://youtu.be/${String(v)}`);
  if (!youtubeId) redirect("/profile");
  const [info, free] = await Promise.all([fetchVideoInfo(youtubeId), hasFreeCourse(auth.claims.sub)]);

  return (
    <div className="mt-12 grid items-start gap-8 lg:grid-cols-[minmax(0,736fr)_minmax(0,496fr)] lg:gap-12">
      <Thumbnail youtubeId={youtubeId} className="border border-line" />
      <div>
        <h2 className="text-2xl font-semibold">{info?.title ?? "YouTube did not tell us the title"}</h2>
        {info && <p className="mt-5 text-muted">{info.channel}</p>}
        <p className="mt-1 break-all text-muted">youtu.be/{youtubeId}</p>
        <p className="mt-8 border-t border-line pt-7 text-muted">
          Building takes a few minutes.{" "}
          {free
            ? "Your first course is free. After that you use your own Anthropic API key."
            : "You have used your free course, so this one runs on your own Anthropic API key."}{" "}
          The finished course will be listed in the library, where everyone can see and open it.
        </p>
        <ConfirmButtons youtubeId={youtubeId} needsKey={!free} />
      </div>
    </div>
  );
}

export default function ConfirmPage({ searchParams }: PageProps<"/confirm">) {
  return (
    <>
      <Header />
      <main className="mx-auto w-full max-w-7xl px-4 py-12 sm:px-8 lg:py-16 xl:px-0">
        <h1 className="font-pixel text-4xl sm:text-[56px] sm:leading-none">Is this your video?</h1>
        <Suspense fallback={<p role="status" className="mt-12 text-muted">Looking up the video…</p>}>
          <Video searchParams={searchParams} />
        </Suspense>
      </main>
    </>
  );
}
