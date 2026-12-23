import fs from "node:fs";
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

const ENOSYS = 52;
const EMFILE = 33;
const EROFS = 69;
const MAX_OUTPUT = 1024 * 1024;
const MAX_OPENS = 1000;

type Call = (...args: never[]) => number;

// node:wasi alone does not limit what a script writes or how long a system call blocks, so the calls
// that could are replaced here. Python's output stays in memory and never reaches the host.
function restrict(wasi: Record<string, Call>, memory: () => ArrayBuffer) {
  let output = Buffer.alloc(0);
  let opens = 0;
  const calls: Record<string, unknown> = { ...wasi };

  // Standard input is always empty, so the server's own is never read.
  calls.fd_read = (fd: number, iovs: number, count: number, read: number) => {
    if (fd !== 0) return (wasi.fd_read as unknown as (...args: number[]) => number)(fd, iovs, count, read);
    new DataView(memory()).setUint32(read, 0, true);
    return 0;
  };

  // Sleeping blocks inside native code, where the thread cannot be killed.
  calls.poll_oneoff = () => ENOSYS;

  // The library is read-only, whatever its file modes say.
  for (const name of Object.keys(wasi)) {
    if (/^(path_(create|remove|rename|link|symlink|unlink|filestat_set)|fd_(pwrite|allocate|filestat_set|renumber))/.test(name)) {
      calls[name] = () => EROFS;
    }
  }
  const open = wasi.path_open as unknown as (...args: unknown[]) => number;
  calls.path_open = (...args: unknown[]) => {
    const [oflags, rights] = [args[4] as number, args[5] as bigint];
    if (oflags & (1 | 8) || rights & (1n << 6n)) return EROFS; // Create, truncate or write.
    // Files left open by a killed thread are never closed, so their number is limited.
    if (++opens > MAX_OPENS) return EMFILE;
    return open(...args);
  };

  // Only stdout (1) and stderr (2) can be written, and only the end of stdout is kept.
  calls.fd_write = (fd: number, iovs: number, count: number, written: number) => {
    if (fd !== 1 && fd !== 2) return EROFS;
    const view = new DataView(memory());
    let total = 0;
    for (let i = 0; i < count; i++) {
      const length = view.getUint32(iovs + i * 8 + 4, true);
      if (fd === 1 && length) {
        const chunk = Buffer.from(memory(), view.getUint32(iovs + i * 8, true), length).subarray(-MAX_OUTPUT);
        output = Buffer.concat([output, chunk]).subarray(-MAX_OUTPUT);
      }
      total += length;
    }
    view.setUint32(written, total, true);
    return 0;
  };

  return { calls: calls as WebAssembly.ModuleImports, output: () => output.toString() };
}

// Runs one script in CPython compiled to WebAssembly. It has no bridge to JavaScript, no network and
// no subprocesses, and the only files it can read are its own library. Blocks until the script ends.
export async function runPython(script: string, ready: () => void): Promise<unknown> {
  const dir = path.join(process.cwd(), "vendor/python");
  const python = await WebAssembly.compile(capMemory(fs.readFileSync(path.join(dir, "python.wasm"))));
  ready();

  const wasi = new WASI({
    version: "preview1",
    args: ["python", "-B", "-c", `${script}import sys\nsys.__stdout__.write("\\n" + __result)`],
    env: { PYTHONHOME: "/" },
    preopens: { "/lib": path.join(dir, "lib") },
    returnOnExit: true,
  });
  let instance: WebAssembly.Instance;
  const imports = wasi.getImportObject() as { wasi_snapshot_preview1: Record<string, Call> };
  const { calls, output } = restrict(
    imports.wasi_snapshot_preview1,
    () => (instance.exports.memory as WebAssembly.Memory).buffer,
  );
  instance = await WebAssembly.instantiate(python, { wasi_snapshot_preview1: calls });
  wasi.start(instance);
  imports.wasi_snapshot_preview1.fd_close(...([3] as never[])); // Stays open otherwise.
  // shortcut: a run killed for time still leaves it open, move Python to a child process if timeouts pile up.

  try {
    return JSON.parse(output().split("\n").at(-1)!);
  } catch {
    return null;
  }
}
