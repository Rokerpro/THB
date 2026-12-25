"use client";

import * as monaco from "monaco-editor/editor/editor.api.js";
import "monaco-editor/languages/definitions/javascript/register.js";
import "monaco-editor/languages/definitions/python/register.js";
import { useEffect, useEffectEvent, useRef } from "react";
import type { Language } from "@/lib/harness";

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
    "editorBracketHighlight.foreground1": "#e8ecf4",
    "editorBracketHighlight.foreground2": "#e8ecf4",
    "editorBracketHighlight.foreground3": "#e8ecf4",
    "editorLineNumber.activeForeground": "#e8ecf4",
  },
});

export default function CodeEditor({
  value,
  language,
  onChange,
  onRun,
}: {
  value: string;
  language: Language;
  onChange: (value: string) => void;
  onRun: () => void;
}) {
  const box = useRef<HTMLDivElement>(null);
  const editorRef = useRef<monaco.editor.IStandaloneCodeEditor>(null);
  const getLanguage = useEffectEvent(() => language);
  const getValue = useEffectEvent(() => value);
  const change = useEffectEvent(onChange);
  const runCode = useEffectEvent(onRun);

  useEffect(() => {
    const editor = monaco.editor.create(box.current!, {
      value: getValue(),
      language: getLanguage(),
      theme: "thb",
      fontFamily: getComputedStyle(document.documentElement).getPropertyValue("--font-geist-mono"),
      fontSize: 15,
      lineHeight: 24,
      tabSize: getLanguage() === "python" ? 4 : 2,
      minimap: { enabled: false },
      guides: { indentation: false },
      padding: { top: 16, bottom: 16 },
      scrollBeyondLastLine: false,
      automaticLayout: true,
      ariaLabel: "Your code. Press Control M to make Tab leave the editor.",
    });
    editorRef.current = editor;
    editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.Enter, () => runCode());
    editor.onDidChangeModelContent(() => change(editor.getValue()));
    void document.fonts.ready.then(() => monaco.editor.remeasureFonts());
    return () => {
      editor.getModel()?.dispose();
      editor.dispose();
    };
  }, []);

  // A value that was not typed here, such as a reset. As an edit, so that undo brings the old code back.
  useEffect(() => {
    const editor = editorRef.current;
    const model = editor?.getModel();
    if (!editor || !model || model.getValue() === value) return;
    editor.pushUndoStop();
    editor.executeEdits("value", [{ range: model.getFullModelRange(), text: value }]);
    editor.pushUndoStop();
  }, [value]);

  return <div ref={box} className="absolute inset-0" />;
}
