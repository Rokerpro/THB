import assert from "node:assert/strict";
import { test } from "node:test";
import { extractYoutubeId } from "./youtube-id.ts";

const id = "W6NZfCO5SIk";

test("finds the ID in every YouTube URL format", () => {
  for (const link of [
    `https://www.youtube.com/watch?v=${id}`,
    `http://youtube.com/watch?list=PL1&v=${id}&t=30s`,
    `https://m.youtube.com/watch?v=${id}`,
    `https://music.youtube.com/watch?v=${id}`,
    `https://youtu.be/${id}?si=abc`,
    `https://www.youtube.com/shorts/${id}`,
    `https://www.youtube.com/live/${id}?feature=share`,
    `https://www.youtube.com/embed/${id}`,
    `https://www.youtube-nocookie.com/embed/${id}`,
    `https://www.youtube.com/v/${id}`,
    `  youtube.com/watch?v=${id} `,
  ]) {
    assert.equal(extractYoutubeId(link), id, link);
  }
});

test("rejects everything else", () => {
  for (const link of [
    "",
    "hello world",
    "https://vimeo.com/12345678901",
    `https://youtube.com.evil.test/watch?v=${id}`,
    "https://www.youtube.com/watch?v=short",
    "https://www.youtube.com/playlist?list=PL1",
    "https://www.youtube.com/@channel",
  ]) {
    assert.equal(extractYoutubeId(link), null, link);
  }
});
