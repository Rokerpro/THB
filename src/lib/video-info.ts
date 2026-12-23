import { z } from "zod";

const schema = z.object({ title: z.string(), author_name: z.string() });

// Title and channel from YouTube's oEmbed endpoint. Null if YouTube does not say.
export async function fetchVideoInfo(youtubeId: string): Promise<{ title: string; channel: string } | null> {
  try {
    const link = encodeURIComponent(`https://www.youtube.com/watch?v=${youtubeId}`);
    const response = await fetch(`https://www.youtube.com/oembed?format=json&url=${link}`, {
      signal: AbortSignal.timeout(5000),
    });
    if (!response.ok) return null;
    const { title, author_name } = schema.parse(await response.json());
    return { title, channel: author_name };
  } catch {
    return null;
  }
}
