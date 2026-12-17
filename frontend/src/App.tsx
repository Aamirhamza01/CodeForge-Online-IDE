import "./index.css";
import { Code2, Loader2, Play, Square } from "lucide-react";
import * as React from "react";

import { CodeEditor } from "@/components/CodeEditor";
import { OutputPanel, type ConsolePhase } from "@/components/OutputPanel";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  API_BASE_URL,
  LANGUAGE_MAP,
  LANGUAGE_OPTIONS,
  MAX_POLL_DURATION_MS,
  POLL_INTERVAL_MS,
} from "@/constants/languages";
import { fetchSubmissionStatus, submitCode } from "@/lib/api";
import { cn } from "@/lib/utils";
import type {
  RunHistoryItem,
  SubmissionStatus,
  SupportedLanguageId,
} from "@/types/compiler";

function createInitialCodeMap(): Record<SupportedLanguageId, string> {
  return {
    js: LANGUAGE_MAP.js.defaultCode,
    py: LANGUAGE_MAP.py.defaultCode,
    "C++": LANGUAGE_MAP["C++"].defaultCode,
  };
}

function sleep(ms: number, signal: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal.aborted) {
      reject(new DOMException("Aborted", "AbortError"));
      return;
    }
    const timer = window.setTimeout(() => {
      signal.removeEventListener("abort", onAbort);
      resolve();
    }, ms);
    const onAbort = () => {
      window.clearTimeout(timer);
      reject(new DOMException("Aborted", "AbortError"));
    };
    signal.addEventListener("abort", onAbort, { once: true });
  });
}

export function App() {
  const [language, setLanguage] = React.useState<SupportedLanguageId>("js");
  const [codeByLanguage, setCodeByLanguage] = React.useState<
    Record<SupportedLanguageId, string>
  >(createInitialCodeMap);

  const [phase, setPhase] = React.useState<ConsolePhase>("idle");
  const [submissionId, setSubmissionId] = React.useState<string | null>(null);
  const [status, setStatus] = React.useState<SubmissionStatus | null>(null);
  const [output, setOutput] = React.useState<string | null>(null);
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);
  const [elapsedMs, setElapsedMs] = React.useState(0);
  const [history, setHistory] = React.useState<RunHistoryItem[]>([]);

  // Resizable split pane percentage (editor width on desktop)
  const [editorWidthPct, setEditorWidthPct] = React.useState(56);
  const containerRef = React.useRef<HTMLDivElement>(null);
  const isResizingRef = React.useRef(false);

  const abortControllerRef = React.useRef<AbortController | null>(null);
  const timerIntervalRef = React.useRef<number | null>(null);

  const activeLang = LANGUAGE_MAP[language];
  const currentCode = codeByLanguage[language];
  const isRunning = phase === "submitting" || phase === "processing";

  const stopTimer = React.useCallback(() => {
    if (timerIntervalRef.current !== null) {
      window.clearInterval(timerIntervalRef.current);
      timerIntervalRef.current = null;
    }
  }, []);

  React.useEffect(() => {
    return () => {
      abortControllerRef.current?.abort();
      stopTimer();
    };
  }, [stopTimer]);

  // Handle draggable split divider
  React.useEffect(() => {
    const handleMouseMove = (event: MouseEvent) => {
      if (!isResizingRef.current || !containerRef.current) return;
      const rect = containerRef.current.getBoundingClientRect();
      if (rect.width <= 0) return;
      const nextPct = ((event.clientX - rect.left) / rect.width) * 100;
      setEditorWidthPct(Math.min(75, Math.max(25, nextPct)));
    };

    const handleMouseUp = () => {
      if (isResizingRef.current) {
        isResizingRef.current = false;
        document.body.style.cursor = "";
        document.body.style.userSelect = "";
      }
    };

    window.addEventListener("mousemove", handleMouseMove);
    window.addEventListener("mouseup", handleMouseUp);
    return () => {
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("mouseup", handleMouseUp);
    };
  }, []);

  const handleCodeChange = React.useCallback(
    (nextCode: string) => {
      setCodeByLanguage((prev) => ({
        ...prev,
        [language]: nextCode,
      }));
    },
    [language],
  );

  const handleResetCode = React.useCallback(() => {
    setCodeByLanguage((prev) => ({
      ...prev,
      [language]: LANGUAGE_MAP[language].defaultCode,
    }));
  }, [language]);

  const handleStop = React.useCallback(() => {
    abortControllerRef.current?.abort();
    abortControllerRef.current = null;
    stopTimer();
    setPhase("error");
    setErrorMessage("Execution stopped by user.");
  }, [stopTimer]);

  const handleClearOutput = React.useCallback(() => {
    if (isRunning) return;
    setPhase("idle");
    setSubmissionId(null);
    setStatus(null);
    setOutput(null);
    setErrorMessage(null);
    setElapsedMs(0);
  }, [isRunning]);

  const handleRunCode = React.useCallback(async () => {
    const trimmed = currentCode.trim();
    if (!trimmed) {
      setPhase("error");
      setStatus(null);
      setOutput(null);
      setErrorMessage("Please write some code before running.");
      return;
    }

    abortControllerRef.current?.abort();
    stopTimer();

    const controller = new AbortController();
    abortControllerRef.current = controller;

    const startedAt = Date.now();
    setPhase("submitting");
    setSubmissionId(null);
    setStatus("Processing");
    setOutput(null);
    setErrorMessage(null);
    setElapsedMs(0);

    timerIntervalRef.current = window.setInterval(() => {
      setElapsedMs(Date.now() - startedAt);
    }, 100);

    try {
      const submitRes = await submitCode(currentCode, language, controller.signal);
      setSubmissionId(submitRes.id);
      setPhase("processing");

      while (true) {
        if (controller.signal.aborted) {
          throw new DOMException("Aborted", "AbortError");
        }

        const totalElapsed = Date.now() - startedAt;
        if (totalElapsed >= MAX_POLL_DURATION_MS) {
          stopTimer();
          setElapsedMs(totalElapsed);
          setPhase("error");
          setErrorMessage(
            `Timed out after ${MAX_POLL_DURATION_MS / 1000}s while waiting for worker result (submission ${submitRes.id}). Ensure the worker service is running and updates the submission status.`,
          );
          setHistory((prev) => [
            {
              id: submitRes.id,
              language,
              code: currentCode,
              status: "TimedOut",
              output: null,
              createdAt: startedAt,
              durationMs: totalElapsed,
            },
            ...prev,
          ]);
          return;
        }

        await sleep(POLL_INTERVAL_MS, controller.signal);

        const record = await fetchSubmissionStatus(submitRes.id, controller.signal);
        if (!record) {
          continue;
        }

        setStatus(record.status);

        if (record.status !== "Processing") {
          const finalDuration = Date.now() - startedAt;
          stopTimer();
          setElapsedMs(finalDuration);
          setPhase("completed");
          setOutput(record.output);
          setHistory((prev) => [
            {
              id: record.id,
              language: record.language,
              code: record.code,
              status: record.status,
              output: record.output,
              createdAt: startedAt,
              durationMs: finalDuration,
            },
            ...prev,
          ]);
          return;
        }
      }
    } catch (error) {
      stopTimer();
      if (error instanceof DOMException && error.name === "AbortError") {
        return;
      }

      const finalDuration = Date.now() - startedAt;
      setElapsedMs(finalDuration);
      setPhase("error");

      const message =
        error instanceof Error
          ? error.message
          : "Unexpected error while running code.";
      const hint =
        message.includes("Failed to fetch") || message.includes("NetworkError")
          ? ` Could not reach backend at ${API_BASE_URL}. Make sure the backend server is running.`
          : "";

      setErrorMessage(`${message}${hint}`);
    }
  }, [currentCode, language, stopTimer]);

  const handleSelectHistory = React.useCallback((item: RunHistoryItem) => {
    if (item.language === "js" || item.language === "py" || item.language === "C++") {
      setLanguage(item.language);
      setCodeByLanguage((prev) => ({
        ...prev,
        [item.language]: item.code,
      }));
    }
    setSubmissionId(item.id);
    setElapsedMs(item.durationMs ?? 0);
    if (item.status === "TimedOut" || item.status === "NetworkError") {
      setPhase("error");
      setStatus(null);
      setOutput(null);
      setErrorMessage(`Previous run ended with status: ${item.status}`);
    } else {
      setPhase("completed");
      setStatus(item.status);
      setOutput(item.output);
      setErrorMessage(null);
    }
  }, []);

  return (
    <div className="relative flex h-screen w-screen flex-col overflow-hidden bg-[#090c12] text-slate-100">
      {/* Subtle ambient top glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-32 bg-gradient-to-b from-emerald-500/[0.06] via-cyan-500/[0.02] to-transparent"
      />

      {/* Top IDE Toolbar */}
      <header className="relative z-10 flex h-14 shrink-0 items-center justify-between gap-3 border-b border-white/[0.07] bg-[#10141f]/90 px-3 backdrop-blur-md sm:px-5">
        <div className="flex items-center gap-3">
          <div className="flex size-9 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500/20 to-cyan-500/10 text-emerald-400 ring-1 ring-emerald-500/30 shadow-[0_0_20px_rgba(16,185,129,0.15)]">
            <Code2 className="size-4.5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-sm font-semibold tracking-tight text-slate-100">
                CodeForge IDE
              </h1>
              <span className="hidden rounded-full border border-emerald-500/25 bg-emerald-500/10 px-2 py-0.5 text-[10px] font-medium text-emerald-300 sm:inline-block">
                Online Compiler
              </span>
            </div>
            <p className="hidden text-[11px] text-slate-400 md:block">
              Write, compile &amp; run code in real time
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          {/* Segmented Language Pills on md+ */}
          <div className="hidden items-center gap-1 rounded-xl border border-white/[0.08] bg-[#0b0e16] p-1 md:flex">
            {LANGUAGE_OPTIONS.map((opt) => {
              const isSelected = opt.id === language;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setLanguage(opt.id)}
                  className={cn(
                    "inline-flex items-center gap-2 rounded-lg px-3 py-1.5 text-xs font-medium transition-all",
                    isSelected
                      ? "bg-white/[0.1] text-white shadow-xs ring-1 ring-white/[0.1]"
                      : "text-slate-400 hover:bg-white/[0.04] hover:text-slate-200",
                  )}
                >
                  <span className={cn("size-2 rounded-full", opt.dotColorClass)} />
                  {opt.shortLabel}
                </button>
              );
            })}
          </div>

          {/* Compact Select on mobile */}
          <div className="md:hidden">
            <Select
              value={language}
              onValueChange={(value) => setLanguage(value as SupportedLanguageId)}
            >
              <SelectTrigger className="h-9 w-[155px] border-white/10 bg-[#0b0e16] text-xs font-medium text-slate-100">
                <SelectValue placeholder="Language" />
              </SelectTrigger>
              <SelectContent className="border-white/10 bg-[#151a26] text-slate-100">
                {LANGUAGE_OPTIONS.map((opt) => (
                  <SelectItem
                    key={opt.id}
                    value={opt.id}
                    className="text-xs focus:bg-white/10 focus:text-slate-100"
                  >
                    <span className="inline-flex items-center gap-2">
                      <span className={cn("size-2 rounded-full", opt.dotColorClass)} />
                      {opt.label}
                    </span>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Run / Stop Button */}
          {isRunning ? (
            <Button
              type="button"
              onClick={handleStop}
              className="h-9 gap-1.5 rounded-xl bg-rose-600 px-4 text-xs font-semibold text-white shadow-lg shadow-rose-500/20 hover:bg-rose-500"
            >
              <Square className="size-3.5 fill-current" />
              Stop
            </Button>
          ) : (
            <Button
              type="button"
              onClick={handleRunCode}
              className="h-9 gap-1.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 px-4 text-xs font-semibold text-slate-950 shadow-lg shadow-emerald-500/20 transition-all hover:from-emerald-400 hover:to-teal-400"
            >
              <Play className="size-3.5 fill-current" />
              Run Code
            </Button>
          )}
        </div>
      </header>

      {/* Main Split Workspace */}
      <main
        ref={containerRef}
        className="relative z-10 flex min-h-0 flex-1 flex-col gap-2 p-2 lg:flex-row lg:gap-0 lg:p-3"
      >
        {/* Left: Code Editor Card */}
        <div
          style={{ flexBasis: `${editorWidthPct}%` }}
          className="min-h-[48%] min-w-0 flex-1 overflow-hidden rounded-xl border border-white/[0.08] shadow-2xl lg:min-h-0 lg:flex-none"
        >
          <CodeEditor
            code={currentCode}
            fileName={activeLang.fileName}
            runtimeLabel={activeLang.runtimeLabel}
            dotColorClass={activeLang.dotColorClass}
            onChange={handleCodeChange}
            onReset={handleResetCode}
            onRun={() => {
              if (!isRunning) {
                void handleRunCode();
              }
            }}
          />
        </div>

        {/* Desktop Draggable Divider */}
        <div
          role="separator"
          aria-orientation="vertical"
          title="Drag to resize panels"
          onMouseDown={() => {
            isResizingRef.current = true;
            document.body.style.cursor = "col-resize";
            document.body.style.userSelect = "none";
          }}
          className="group hidden w-3 shrink-0 cursor-col-resize items-center justify-center lg:flex"
        >
          <div className="h-10 w-1 rounded-full bg-white/10 transition-all group-hover:h-16 group-hover:bg-emerald-400/70" />
        </div>

        {/* Right: Output & Execution Console Card */}
        <div className="min-h-[34%] min-w-0 flex-1 overflow-hidden rounded-xl border border-white/[0.08] shadow-2xl lg:min-h-0">
          <OutputPanel
            phase={phase}
            commandPreview={activeLang.commandPreview}
            submissionId={submissionId}
            status={status}
            output={output}
            errorMessage={errorMessage}
            elapsedMs={elapsedMs}
            history={history}
            onClearOutput={handleClearOutput}
            onSelectHistory={handleSelectHistory}
            onClearHistory={() => setHistory([])}
          />
        </div>
      </main>

      {/* Subtle status bar */}
      <footer className="relative z-10 flex h-7 shrink-0 items-center justify-between border-t border-white/[0.06] bg-[#0b0e15] px-4 text-[11px] text-slate-500">
        <div className="flex items-center gap-2">
          {isRunning ? (
            <span className="inline-flex items-center gap-1.5 text-amber-400">
              <Loader2 className="size-3 animate-spin" />
              Executing {activeLang.label}...
            </span>
          ) : (
            <span className="inline-flex items-center gap-2">
              <span className="size-1.5 rounded-full bg-emerald-400 shadow-[0_0_6px_rgba(52,211,153,0.8)]" />
              <span className="text-slate-400">Ready · {activeLang.label}</span>
            </span>
          )}
        </div>
        <div className="flex items-center gap-3">
          <span className="hidden text-slate-500 md:inline">
            Shortcut: <span className="font-mono text-slate-400">Ctrl+Enter</span>
          </span>
          <span className="hidden rounded bg-white/[0.04] px-2 py-0.5 font-mono text-[10px] text-slate-400 sm:inline">
            {API_BASE_URL}
          </span>
        </div>
      </footer>
    </div>
  );
}

export default App;
