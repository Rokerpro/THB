import assert from "node:assert/strict";
import { test } from "node:test";
import { decodeEntities } from "./transcript.ts";

test("decodes each entity once", () => {
  assert.equal(decodeEntities("I&#39;m &lt;b&gt; &amp;&amp; &quot;x&quot;"), `I'm <b> && "x"`);
  assert.equal(decodeEntities("write &amp;lt; for less-than"), "write &lt; for less-than");
});
