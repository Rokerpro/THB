import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { WASI } from "node:wasi";

const MAX_PAGES = 4096; // 256 MB, in 64 KB pages.

// WebAssembly memory can otherwise grow to 4 GB, and only the module itself can declare a limit.
export function capMemory(wasm: Buffer): Buffer<ArrayBuffer> {
  let at = 8; // Past the header.
  const leb = () => {
    let value = 0;
    for (let shift = 0; ; shift += 7) {
      const byte = wasm[at++];
      value += (byte & 0x7f) * 2 ** shift;
      if (byte < 0x80) return value;
    }
  };
  const encode = (value: number): number[] =>
    value < 0x80 ? [value] : [(value & 0x7f) | 0x80, ...encode(Math.floor(value / 128))];

  while (at < wasm.length) {
    const start = at;
    const id = wasm[at++];
    const size = leb();
    const end = at + size;
    if (id === 5) {
      leb(); // Count: always one memory.
      at++; // Flags.
      const payload = [1, 1, ...encode(leb()), ...encode(MAX_PAGES)];
      return Buffer.concat([wasm.subarray(0, start), Buffer.from([5, payload.length, ...payload]), wasm.subarray(end)]);
    }
    at = end;
  }
  throw new Error("No memory section in python.wasm");
}

// Runs one script in CPython compiled to WebAssembly. It has no bridge to JavaScript, no network and
// no subprocesses, and the only files it sees are its own library. Blocks until the script ends.
export async function runPython(script: string, outputFile: string, ready: () => void): Promise<unknown> {
  const dir = path.join(process.cwd(), "vendor/python");
  const python = await WebAssembly.compile(capMemory(fs.readFileSync(path.join(dir, "python.wasm"))));
  ready();

  const nothing = fs.openSync(os.devNull, "r+");
  const output = fs.openSync(outputFile, "w+");
  const wasi = new WASI({
    version: "preview1",
    args: ["python", "-B", "-c", `${script}import sys\nsys.__stdout__.write("\\n" + __result)`],
    env: { PYTHONHOME: "/" },
    preopens: { "/lib": path.join(dir, "lib") },
    stdin: nothing,
    stdout: output,
    stderr: nothing,
    returnOnExit: true,
  });
  wasi.start(await WebAssembly.instantiate(python, wasi.getImportObject() as WebAssembly.Imports));

  // The results are the last line. The code could print a lot before it, so read only the end.
  const { size } = fs.fstatSync(output);
  const tail = Buffer.alloc(Math.min(size, 1024 * 1024));
  fs.readSync(output, tail, 0, tail.length, size - tail.length);
  fs.closeSync(output);
  fs.closeSync(nothing);
  try {
    return JSON.parse(tail.toString().split("\n").at(-1)!);
  } catch {
    return null;
  }
}
