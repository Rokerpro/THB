"use client";

import * as monaco from "monaco-editor/editor/editor.api.js";
import "monaco-editor/languages/definitions/javascript/register.js";
import { useEffect, useEffectEvent, useRef } from "react";

window.MonacoEnvironment = {
  getWorker: () =>
    new Worker(new URL("monaco-editor/editor/editor.worker.js", import.meta.url), { type: "module" }),
};

// Colors from the Penpot file.
monaco.editor.defineTheme("thb", {
  base: "vs-dark",
  inherit: true,
  rules: [
    { token: "", foreground: "e8ecf4" },
    { token: "keyword", foreground: "8db6ff" },
    { token: "string", foreground: "e3b08a" },
    { token: "number", foreground: "c7a6f0" },
    { token: "comment", foreground: "a0abbf" },
    { token: "type", foreground: "e8ecf4" },
    { token: "delimiter", foreground: "e8ecf4" },
  ],
  colors: {
    "editor.background": "#0c0f15",
    "editor.foreground": "#e8ecf4",
    "editor.lineHighlightBackground": "#222a38",
    "editor.lineHighlightBorder": "#222a38",
    "editorLineNumber.foreground": "#a0abbf",
    "editorLineNumber.activeForeground": "#e8ecf4",
  },
});

export default function CodeEditor({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  const box = useRef<HTMLDivElement>(null);
  const getValue = useEffectEvent(() => value);
  const change = useEffectEvent(onChange);

  useEffect(() => {
    const editor = monaco.editor.create(box.current!, {
      value: getValue(),
      language: "javascript",
      theme: "thb",
      fontFamily: getComputedStyle(document.documentElement).getPropertyValue("--font-geist-mono"),
      fontSize: 15,
      lineHeight: 24,
      tabSize: 2,
      minimap: { enabled: false },
      bracketPairColorization: { enabled: false },
      guides: { indentation: false },
      padding: { top: 16, bottom: 16 },
      scrollBeyondLastLine: false,
      automaticLayout: true,
      ariaLabel: "Your code. Press Control M to make Tab leave the editor.",
    });
    editor.onDidChangeModelContent(() => change(editor.getValue()));
    void document.fonts.ready.then(() => monaco.editor.remeasureFonts());
    return () => {
      editor.getModel()?.dispose();
      editor.dispose();
    };
  }, []);

  return <div ref={box} className="absolute inset-0" />;
}
