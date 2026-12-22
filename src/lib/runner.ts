import { buildScript, type TestResult } from "./harness.ts";

// The iframe has its own opaque origin (no cookies or storage of this site), and the CSP blocks
// the network. The worker inherits both.
const FRAME = `<!doctype html>
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline' 'unsafe-eval' blob:; worker-src blob:">
<script>
onmessage = (event) => {
  const worker = new Worker(URL.createObjectURL(new Blob([event.data])));
  worker.onmessage = (result) => parent.postMessage(result.data, "*");
};
</script>`;

// Browser only. Runs the user's code against the tests; one result per test, in the same order.
export function runTests(
  code: string,
  tests: { code: string }[],
  timeoutMs = 5000,
): Promise<TestResult[]> {
  return new Promise((resolve) => {
    const frame = document.createElement("iframe");
    frame.setAttribute("sandbox", "allow-scripts");
    frame.hidden = true;
    frame.srcdoc = FRAME;

    const finish = (results: TestResult[]) => {
      clearTimeout(timer);
      window.removeEventListener("message", onMessage);
      frame.remove(); // Also ends the worker.
      resolve(results);
    };
    const timer = setTimeout(
      () => finish(tests.map(() => ({ passed: false, error: "Timed out. Is there an endless loop?" }))),
      timeoutMs,
    );
    // The code can post anything, so read only the expected fields.
    const onMessage = ({ source, data }: MessageEvent) => {
      if (source !== frame.contentWindow) return;
      finish(
        tests.map((_, i) => {
          const passed = data?.[i]?.passed === true;
          return passed ? { passed } : { passed, error: String(data?.[i]?.error ?? "Failed") };
        }),
      );
    };
    window.addEventListener("message", onMessage);
    frame.onload = () =>
      frame.contentWindow?.postMessage(`${buildScript(code, tests)}.then(postMessage);`, "*");
    document.body.append(frame);
  });
}
