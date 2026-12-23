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

const EBADF = 8;
const EMFILE = 33;
const ENOSYS = 52;
const EROFS = 69;
const MAX_OUTPUT = 1024 * 1024;
const MAX_OPEN_FILES = 64;

type Call = (...args: unknown[]) => number;

// Calls that only read the script's own arguments, the clock or its library. Everything else that
// node:wasi offers is refused, unless restrict() below replaces it.
const ALLOWED = [
  "args_get", "args_sizes_get", "environ_get", "environ_sizes_get", "clock_res_get", "clock_time_get",
  "random_get", "sched_yield", "proc_exit", "fd_fdstat_get", "fd_filestat_get", "fd_prestat_get",
  "fd_prestat_dir_name", "fd_readdir", "fd_tell", "path_filestat_get", "path_readlink",
];

// node:wasi alone does not limit what a script writes, opens or blocks on. Descriptors 0 to 2 are the
// server's own, so the script never reads, writes or closes them. Its output stays in memory.
function restrict(wasi: Record<string, Call>, memory: () => ArrayBuffer) {
  let output = Buffer.alloc(0);
  // Refusing poll_oneoff matters: sleeping blocks in native code, where the thread cannot be killed.
  const calls: Record<string, Call> = Object.fromEntries(
    Object.keys(wasi).map((name) => [name, ALLOWED.includes(name) ? wasi[name] : () => ENOSYS]),
  );

  const open = new Set<number>();
  calls.path_open = (...args) => {
    const [oflags, rights, result] = [args[4] as number, args[5] as bigint, args[8] as number];
    if (oflags & (1 | 8) || rights & BigInt(1 << 6)) return EROFS; // Create, truncate or write.
    // shortcut: a run killed for time leaves its open files, move Python to a child process if timeouts pile up.
    if (open.size >= MAX_OPEN_FILES) return EMFILE;
    const error = wasi.path_open(...args);
    if (!error) open.add(new DataView(memory()).getUint32(result, true));
    return error;
  };
  calls.fd_close = (fd) => {
    if ((fd as number) <= 2) return 0;
    open.delete(fd as number);
    return wasi.fd_close(fd);
  };
  calls.fd_seek = (fd, ...rest) => ((fd as number) <= 2 ? EBADF : wasi.fd_seek(fd, ...rest));
  calls.fd_read = (fd, iovs, count, read) => {
    if (fd === 0) {
      new DataView(memory()).setUint32(read as number, 0, true); // Standard input is always empty.
      return 0;
    }
    return (fd as number) <= 2 ? EBADF : wasi.fd_read(fd, iovs, count, read);
  };
  calls.fd_write = (fd, iovs, count, written) => {
    if (fd !== 1 && fd !== 2) return EROFS;
    const view = new DataView(memory());
    let total = 0;
    for (let i = 0; i < (count as number); i++) {
      const at = (iovs as number) + i * 8;
      const length = view.getUint32(at + 4, true);
      if (fd === 1 && length) {
        const chunk = Buffer.from(memory(), view.getUint32(at, true), length).subarray(-MAX_OUTPUT);
        output = Buffer.concat([output, chunk]).subarray(-MAX_OUTPUT);
      }
      total += length;
    }
    view.setUint32(written as number, total, true);
    return 0;
  };

  // Closes what the script left open, and the library folder (3), which would stay open otherwise.
  const closeAll = () => [...open, 3].forEach((fd) => wasi.fd_close(fd));
  return { calls: calls as WebAssembly.ModuleImports, output: () => output.toString(), closeAll };
}

// Runs one script in CPython compiled to WebAssembly. It has no bridge to JavaScript, no network and
// no subprocesses, and the only files it can read are its own library. Blocks until the script ends.
export async function runPython(script: string, devNull: number, ready: () => void): Promise<unknown> {
  const dir = path.join(process.cwd(), "vendor/python");
  const python = await WebAssembly.compile(capMemory(fs.readFileSync(path.join(dir, "python.wasm"))));
  ready();

  const wasi = new WASI({
    version: "preview1",
    args: ["python", "-B", "-c", `${script}import sys\nsys.__stdout__.write("\\n" + __result)`],
    env: { PYTHONHOME: "/" },
    stdin: devNull,
    stdout: devNull,
    stderr: devNull,
    preopens: { "/lib": path.join(dir, "lib") },
    returnOnExit: true,
  });
  const imports = wasi.getImportObject() as { wasi_snapshot_preview1: Record<string, Call> };
  const { calls, output, closeAll } = restrict(
    imports.wasi_snapshot_preview1,
    () => (instance.exports.memory as WebAssembly.Memory).buffer,
  );
  const instance = await WebAssembly.instantiate(python, { wasi_snapshot_preview1: calls });
  try {
    wasi.start(instance);
  } finally {
    closeAll();
  }

  try {
    return JSON.parse(output().split("\n").at(-1)!);
  } catch {
    return null;
  }
}
