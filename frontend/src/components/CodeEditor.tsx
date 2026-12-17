import {
  Check,
  Copy,
  Download,
  FileCode2,
  RotateCcw,
  WrapText,
} from "lucide-react";
import * as React from "react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface CodeEditorProps {
  code: string;
  fileName: string;
  runtimeLabel: string;
  dotColorClass: string;
  onChange: (nextCode: string) => void;
  onReset: () => void;
  onRun: () => void;
}

const INDENT = "  ";

export function CodeEditor({
  code,
  fileName,
  runtimeLabel,
  dotColorClass,
  onChange,
  onReset,
  onRun,
}: CodeEditorProps) {
  const textareaRef = React.useRef<HTMLTextAreaElement>(null);
  const gutterRef = React.useRef<HTMLDivElement>(null);
  const [cursorPos, setCursorPos] = React.useState({ line: 1, col: 1 });
  const [copied, setCopied] = React.useState(false);
  const [wordWrap, setWordWrap] = React.useState(false);
  const [fontSize, setFontSize] = React.useState<13 | 14 | 15 | 16>(14);

  const lines = React.useMemo(() => {
    const split = code.split("\n");
    return split.length > 0 ? split : [""];
  }, [code]);

  const updateCursorPosition = React.useCallback(
    (target: HTMLTextAreaElement) => {
      const selectionStart = target.selectionStart ?? 0;
      const beforeCursor = target.value.slice(0, selectionStart);
      const split = beforeCursor.split("\n");
      const line = split.length;
      const col = (split[split.length - 1]?.length ?? 0) + 1;
      setCursorPos({ line, col });
    },
    [],
  );

  const handleScroll = React.useCallback(() => {
    if (textareaRef.current && gutterRef.current) {
      gutterRef.current.scrollTop = textareaRef.current.scrollTop;
    }
  }, []);

  const handleKeyDown = React.useCallback(
    (event: React.KeyboardEvent<HTMLTextAreaElement>) => {
      if ((event.ctrlKey || event.metaKey) && event.key === "Enter") {
        event.preventDefault();
        onRun();
        return;
      }

      if (event.key === "Tab") {
        event.preventDefault();
        const el = event.currentTarget;
        const start = el.selectionStart;
        const end = el.selectionEnd;

        if (event.shiftKey) {
          const lineStart = code.lastIndexOf("\n", start - 1) + 1;
          const linePrefix = code.slice(lineStart, start);
          if (linePrefix.startsWith(INDENT)) {
            const nextCode =
              code.slice(0, lineStart) + code.slice(lineStart + INDENT.length);
            onChange(nextCode);
            const nextPos = Math.max(lineStart, start - INDENT.length);
            requestAnimationFrame(() => {
              el.selectionStart = nextPos;
              el.selectionEnd = Math.max(lineStart, end - INDENT.length);
              updateCursorPosition(el);
            });
          }
          return;
        }

        const nextCode = code.slice(0, start) + INDENT + code.slice(end);
        onChange(nextCode);
        const nextPos = start + INDENT.length;
        requestAnimationFrame(() => {
          el.selectionStart = nextPos;
          el.selectionEnd = nextPos;
          updateCursorPosition(el);
        });
      }
    },
    [code, onChange, onRun, updateCursorPosition],
  );

  const handleCopy = React.useCallback(async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard API may be unavailable in restricted contexts.
    }
  }, [code]);

  const handleDownload = React.useCallback(() => {
    const blob = new Blob([code], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = fileName;
    link.click();
    URL.revokeObjectURL(url);
  }, [code, fileName]);

  const cycleFontSize = React.useCallback(() => {
    setFontSize((prev) =>
      prev === 13 ? 14 : prev === 14 ? 15 : prev === 15 ? 16 : 13,
    );
  }, []);

  return (
    <section className="flex h-full min-h-0 flex-col overflow-hidden bg-[#0f131c] text-slate-200">
      {/* Editor tab header */}
      <div className="flex h-11 shrink-0 items-center justify-between border-b border-white/[0.07] bg-[#131824] px-3">
        <div className="flex items-center gap-2.5">
          <div className="flex items-center gap-2 rounded-lg border border-white/[0.08] bg-[#0f131c] px-2.5 py-1 text-xs font-medium text-slate-100 shadow-inner">
            <span className={cn("size-2 rounded-full", dotColorClass)} />
            <FileCode2 className="size-3.5 text-slate-400" />
            <span className="font-mono">{fileName}</span>
          </div>
          <span className="hidden rounded-md bg-white/[0.04] px-2 py-0.5 text-[11px] font-medium text-slate-400 sm:inline-block">
            {runtimeLabel}
          </span>
        </div>

        <div className="flex items-center gap-1">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => setWordWrap((prev) => !prev)}
            title={wordWrap ? "Disable word wrap" : "Enable word wrap"}
            className={cn(
              "h-7 gap-1 px-2 text-xs hover:bg-white/[0.06] hover:text-slate-100",
              wordWrap ? "bg-emerald-500/15 text-emerald-300" : "text-slate-400",
            )}
          >
            <WrapText className="size-3.5" />
            <span className="hidden md:inline">Wrap</span>
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={cycleFontSize}
            title="Cycle editor font size"
            className="h-7 px-2 font-mono text-xs text-slate-400 hover:bg-white/[0.06] hover:text-slate-100"
          >
            {fontSize}px
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={handleDownload}
            title={`Download ${fileName}`}
            className="h-7 gap-1 px-2 text-xs text-slate-400 hover:bg-white/[0.06] hover:text-slate-100"
          >
            <Download className="size-3.5" />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={handleCopy}
            title="Copy code"
            className="h-7 gap-1 px-2 text-xs text-slate-400 hover:bg-white/[0.06] hover:text-slate-100"
          >
            {copied ? (
              <>
                <Check className="size-3.5 text-emerald-400" />
                <span className="text-emerald-400">Copied</span>
              </>
            ) : (
              <>
                <Copy className="size-3.5" />
                <span className="hidden sm:inline">Copy</span>
              </>
            )}
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={onReset}
            title="Reset to starter template"
            className="h-7 gap-1 px-2 text-xs text-slate-400 hover:bg-white/[0.06] hover:text-slate-100"
          >
            <RotateCcw className="size-3.5" />
            <span className="hidden sm:inline">Reset</span>
          </Button>
        </div>
      </div>

      {/* Gutter + Code textarea */}
      <div className="relative flex min-h-0 flex-1 overflow-hidden bg-[#0f131c]">
        <div
          ref={gutterRef}
          aria-hidden="true"
          style={{ fontSize: `${fontSize}px`, lineHeight: 1.65 }}
          className="w-13 shrink-0 select-none overflow-hidden border-r border-white/[0.06] bg-[#0c1018] py-3.5 pr-2.5 text-right font-mono tabular-nums text-slate-600"
        >
          {lines.map((_, idx) => {
            const lineNumber = idx + 1;
            const isActive = lineNumber === cursorPos.line;
            return (
              <div
                key={lineNumber}
                className={cn(
                  "relative px-1.5 transition-colors",
                  isActive &&
                    "bg-emerald-500/10 font-semibold text-emerald-400 before:absolute before:inset-y-0 before:left-0 before:w-0.5 before:bg-emerald-400",
                )}
              >
                {lineNumber}
              </div>
            );
          })}
        </div>

        <textarea
          ref={textareaRef}
          value={code}
          onChange={(e) => {
            onChange(e.target.value);
            updateCursorPosition(e.target);
          }}
          onScroll={handleScroll}
          onKeyDown={handleKeyDown}
          onClick={(e) => updateCursorPosition(e.currentTarget)}
          onKeyUp={(e) => updateCursorPosition(e.currentTarget)}
          spellCheck={false}
          autoCapitalize="off"
          autoComplete="off"
          autoCorrect="off"
          wrap={wordWrap ? "soft" : "off"}
          placeholder="// Write your code here..."
          style={{ fontSize: `${fontSize}px`, lineHeight: 1.65 }}
          className="ide-scrollbar h-full w-full flex-1 resize-none overflow-auto bg-transparent px-4 py-3.5 font-mono text-slate-100 caret-emerald-400 outline-none placeholder:text-slate-600"
        />
      </div>

      {/* Editor status footer */}
      <div className="flex h-7 shrink-0 items-center justify-between border-t border-white/[0.06] bg-[#0c1018] px-3 text-[11px] text-slate-400">
        <div className="flex items-center gap-3 font-mono tabular-nums">
          <span className="text-slate-300">
            Ln {cursorPos.line}, Col {cursorPos.col}
          </span>
          <span className="text-slate-600">·</span>
          <span>{lines.length} lines</span>
          <span className="text-slate-600">·</span>
          <span>{code.length} chars</span>
        </div>
        <span className="hidden text-slate-500 sm:inline">
          Ctrl+Enter to Run · Tab to Indent
        </span>
      </div>
    </section>
  );
}
