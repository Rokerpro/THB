// Downloads the WebAssembly build of Python that checks generated Python tasks, into vendor/python.
// Runs after npm install. The checksum pins the exact file.
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import fs from "node:fs";

const URL_ =
  "https://github.com/brettcannon/cpython-wasi-build/releases/download/v3.14.11/python-3.14.11-wasi_sdk-24.zip";
const SHA256 = "b14b2a33a64ab8b48cc21ab0fcc87d6164de8b60edb174d75a031ccea5112a81";
const DIR = "vendor/python";
const DONE = `${DIR}/.sha256`;

if (!fs.existsSync(DONE) || fs.readFileSync(DONE, "utf8") !== SHA256) {
  const response = await fetch(URL_);
  if (!response.ok) throw new Error(`Could not download Python: ${response.status}`);
  const zip = Buffer.from(await response.arrayBuffer());
  if (createHash("sha256").update(zip).digest("hex") !== SHA256) throw new Error("Python download has the wrong checksum");

  if (fs.existsSync(DIR)) execFileSync("chmod", ["-R", "u+w", DIR]);
  fs.rmSync(DIR, { recursive: true, force: true });
  fs.mkdirSync(DIR, { recursive: true });
  fs.writeFileSync(`${DIR}/python.zip`, zip);
  // shortcut: needs the unzip and chmod commands (Linux, macOS, Vercel). Windows needs WSL.
  execFileSync("unzip", ["-q", "python.zip"], { cwd: DIR });
  fs.rmSync(`${DIR}/python.zip`);
  for (const unused of ["test", "idlelib", "tkinter", "turtledemo", "ensurepip"]) {
    fs.rmSync(`${DIR}/lib/python3.14/${unused}`, { recursive: true, force: true });
  }
  // Checked code must not be able to change the library that the next check imports.
  execFileSync("chmod", ["-R", "a-w", `${DIR}/lib`]);
  fs.writeFileSync(DONE, SHA256);
}
