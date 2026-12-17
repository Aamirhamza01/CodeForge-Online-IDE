import {
  AlertCircle,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  History,
  Loader2,
  Play,
  Sparkles,
  Terminal,
  Trash2,
  XCircle,
} from "lucide-react";
import * as React from "react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { RunHistoryItem, SubmissionStatus } from "@/types/compiler";

export type ConsolePhase =
  | "idle"
  | "submitting"
  | "processing"
  | "completed"
  | "error";

interface OutputPanelProps {
  phase: ConsolePhase;
  commandPreview: string;
  submissionId: string | null;
  status: SubmissionStatus | null;
  output: string | null;
  errorMessage: string | null;
  elapsedMs: number;
  history: RunHistoryItem[];
  onClearOutput: () => void;
  onSelectHistory: (item: RunHistoryItem) => void;
  onClearHistory: () => void;
}

function formatDuration(ms: number | null): string {
  if (ms === null || ms < 0) return "--";
  if (ms < 1000) return `${ms}ms`;
  return `${(ms / 1000).toFixed(2)}s`;
}

function StatusBadge({
  phase,
  status,
}: {
  phase: ConsolePhase;
  status: SubmissionStatus | null;
}) {
  if (phase === "idle") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-white/[0.08] bg-white/[0.04] px-2.5 py-0.5 text-xs font-medium text-slate-300">
        <span className="size-1.5 rounded-full bg-slate-400" />
        Ready
      </span>
    );
  }

  if (phase === "submitting" || phase === "processing" || status === "Processing") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/30 bg-amber-500/15 px-2.5 py-0.5 text-xs font-medium text-amber-300">
        <Loader2 className="size-3 animate-spin" />
        {phase === "submitting" ? "Submitting..." : "Running..."}
      </span>
    );
  }

  if (phase === "error" || status === "Failur") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-rose-500/30 bg-rose-500/15 px-2.5 py-0.5 text-xs font-medium text-rose-300">
        <XCircle className="size-3.5" />
        {status === "Failur" ? "Execution Failed" : "Error"}
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/15 px-2.5 py-0.5 text-xs font-medium text-emerald-300">
      <CheckCircle2 className="size-3.5" />
      Success
    </span>
  );
}

export function OutputPanel({
  phase,
  commandPreview,
  submissionId,
  status,
  output,
  errorMessage,
  elapsedMs,
  history,
  onClearOutput,
  onSelectHistory,
  onClearHistory,
}: OutputPanelProps) {
  const [activeTab, setActiveTab] = React.useState<"output" | "history">("output");
  const [copiedOutput, setCopiedOutput] = React.useState(false);

  const handleCopyOutput = React.useCallback(async () => {
    const textToCopy = output ?? errorMessage ?? "";
    if (!textToCopy) return;
    try {
      await navigator.clipboard.writeText(textToCopy);
      setCopiedOutput(true);
      setTimeout(() => setCopiedOutput(false), 1800);
    } catch {
      // Clipboard API unavailable.
    }
  }, [errorMessage, output]);

  return (
    <section className="flex h-full min-h-0 flex-col overflow-hidden bg-[#0b0e15] text-slate-200">
      {/* Console header */}
      <div className="flex h-11 shrink-0 items-center justify-between border-b border-white/[0.07] bg-[#131824] px-3">
        <div className="flex items-center gap-1 rounded-lg bg-[#0b0e15]/80 p-0.5 ring-1 ring-white/[0.06]">
          <button
            type="button"
            onClick={() => setActiveTab("output")}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-all",
              activeTab === "output"
                ? "bg-white/[0.09] text-slate-100 shadow-xs"
                : "text-slate-400 hover:text-slate-200",
            )}
          >
            <Terminal className="size-3.5 text-emerald-400" />
            Console
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("history")}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-all",
              activeTab === "history"
                ? "bg-white/[0.09] text-slate-100 shadow-xs"
                : "text-slate-400 hover:text-slate-200",
            )}
          >
            <History className="size-3.5 text-sky-400" />
            History
            {history.length > 0 && (
              <span className="rounded-full bg-sky-500/20 px-1.5 py-0 text-[10px] font-semibold text-sky-300">
                {history.length}
              </span>
            )}
          </button>
        </div>

        <div className="flex items-center gap-1">
          {activeTab === "output" ? (
            <>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                disabled={!output && !errorMessage}
                onClick={handleCopyOutput}
                className="h-7 gap-1 px-2 text-xs text-slate-400 hover:bg-white/[0.06] hover:text-slate-100"
              >
                {copiedOutput ? (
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
                onClick={onClearOutput}
                className="h-7 gap-1 px-2 text-xs text-slate-400 hover:bg-white/[0.06] hover:text-slate-100"
              >
                <Trash2 className="size-3.5" />
                <span className="hidden sm:inline">Clear</span>
              </Button>
            </>
          ) : (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              disabled={history.length === 0}
              onClick={onClearHistory}
              className="h-7 gap-1 px-2 text-xs text-slate-400 hover:bg-white/[0.06] hover:text-slate-100"
            >
              <Trash2 className="size-3.5" />
              Clear History
            </Button>
          )}
        </div>
      </div>

      {activeTab === "output" ? (
        <div className="flex min-h-0 flex-1 flex-col">
          {/* Status bar */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.06] bg-[#0e121b] px-3.5 py-2">
            <StatusBadge phase={phase} status={status} />
            <div className="flex items-center gap-3 text-[11px] text-slate-400">
              {submissionId && (
                <span
                  className="rounded bg-white/[0.04] px-2 py-0.5 font-mono text-slate-300"
                  title={submissionId}
                >
                  #{submissionId.slice(0, 8)}
                </span>
              )}
              {(phase !== "idle" || elapsedMs > 0) && (
                <span className="inline-flex items-center gap-1 font-mono tabular-nums text-slate-300">
                  <Clock className="size-3 text-slate-400" />
                  {formatDuration(elapsedMs)}
                </span>
              )}
            </div>
          </div>

          {/* Terminal body */}
          <div className="ide-scrollbar min-h-0 flex-1 overflow-auto p-4 font-mono text-sm leading-relaxed">
            {/* Simulated shell prompt */}
            <div className="mb-3 flex items-center gap-2 rounded-lg border border-white/[0.05] bg-white/[0.02] px-3 py-1.5 text-xs text-slate-400">
              <span className="font-semibold text-emerald-400">$</span>
              <span className="truncate text-slate-300">{commandPreview}</span>
            </div>

            {phase === "idle" && !output && !errorMessage && (
              <div className="flex h-[calc(100%-3rem)] flex-col items-center justify-center px-4 text-center">
                <div className="mb-4 flex size-12 items-center justify-center rounded-2xl border border-emerald-500/20 bg-emerald-500/10 text-emerald-400 shadow-[0_0_24px_rgba(16,185,129,0.12)]">
                  <Sparkles className="size-5" />
                </div>
                <p className="font-sans text-sm font-semibold text-slate-200">
                  Ready to compile &amp; run
                </p>
                <p className="mt-1.5 max-w-xs font-sans text-xs leading-relaxed text-slate-400">
                  Choose a language, edit your code, and click{" "}
                  <span className="font-medium text-emerald-400">Run Code</span>{" "}
                  or press{" "}
                  <kbd className="rounded border border-white/10 bg-white/[0.06] px-1.5 py-0.5 font-mono text-[11px] text-slate-200">
                    Ctrl+Enter
                  </kbd>
                  .
                </p>
              </div>
            )}

            {(phase === "submitting" || phase === "processing") && (
              <div className="rounded-xl border border-amber-500/20 bg-amber-500/[0.06] p-4">
                <div className="flex items-center gap-2.5 text-amber-300">
                  <Loader2 className="size-4 animate-spin" />
                  <span className="font-sans text-sm font-medium">
                    {phase === "submitting"
                      ? "Submitting code to execution queue..."
                      : "Executing on worker node..."}
                  </span>
                </div>
                <div className="mt-3 h-1 w-full overflow-hidden rounded-full bg-amber-500/15">
                  <div className="h-full w-1/2 animate-pulse rounded-full bg-gradient-to-r from-amber-400/40 via-amber-300 to-amber-400/40" />
                </div>
                <p className="mt-2.5 font-sans text-xs text-slate-400">
                  Checking submission result ({formatDuration(elapsedMs)} elapsed)
                </p>
              </div>
            )}

            {errorMessage && (
              <div className="mb-3 flex items-start gap-2.5 rounded-xl border border-rose-500/30 bg-rose-950/30 p-3.5 text-xs text-rose-200">
                <AlertCircle className="mt-0.5 size-4 shrink-0 text-rose-400" />
                <div className="whitespace-pre-wrap break-words leading-relaxed">
                  {errorMessage}
                </div>
              </div>
            )}

            {phase === "completed" && (
              <div>
                <div className="mb-2 flex items-center justify-between text-[11px] uppercase tracking-wider text-slate-500">
                  <span>Standard Output</span>
                  {status && (
                    <span
                      className={
                        status === "Failur" ? "text-rose-400" : "text-emerald-400"
                      }
                    >
                      {status === "Failur" ? "Exit Non-Zero" : "Exit 0"}
                    </span>
                  )}
                </div>
                {output && output.length > 0 ? (
                  <pre
                    className={cn(
                      "whitespace-pre-wrap break-words rounded-xl border p-4 text-sm leading-relaxed shadow-inner",
                      status === "Failur"
                        ? "border-rose-500/25 bg-rose-950/15 text-rose-200"
                        : "border-white/[0.07] bg-[#07090e] text-emerald-300",
                    )}
                  >
                    {output}
                  </pre>
                ) : (
                  <div className="rounded-xl border border-white/[0.07] bg-[#07090e] p-4 font-sans text-xs italic text-slate-400">
                    Execution finished with status &quot;{status}&quot; and produced no output.
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      ) : (
        /* History tab */
        <div className="ide-scrollbar min-h-0 flex-1 overflow-auto p-3">
          {history.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center text-slate-500">
              <div className="mb-3 flex size-11 items-center justify-center rounded-2xl border border-white/[0.07] bg-white/[0.03] text-slate-500">
                <History className="size-5" />
              </div>
              <p className="text-xs font-medium text-slate-300">No runs yet</p>
              <p className="mt-1 max-w-xs text-xs text-slate-500">
                Submissions from this session will be saved here for quick reload.
              </p>
            </div>
          ) : (
            <div className="space-y-2">
              {history.map((item) => (
                <button
                  key={`${item.id}-${item.createdAt}`}
                  type="button"
                  onClick={() => {
                    onSelectHistory(item);
                    setActiveTab("output");
                  }}
                  className="group w-full rounded-xl border border-white/[0.07] bg-[#111622] p-3 text-left transition-all hover:border-emerald-500/30 hover:bg-[#161c2b]"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="rounded-md bg-white/[0.06] px-2 py-0.5 font-mono text-[11px] font-semibold text-sky-300">
                        {item.language}
                      </span>
                      <span
                        className={cn(
                          "inline-flex items-center gap-1 text-xs font-medium",
                          item.status === "Success"
                            ? "text-emerald-400"
                            : item.status === "Processing"
                              ? "text-amber-300"
                              : "text-rose-400",
                        )}
                      >
                        {item.status}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 text-[11px] text-slate-500">
                      <span className="font-mono tabular-nums">
                        {new Date(item.createdAt).toLocaleTimeString()} ·{" "}
                        {formatDuration(item.durationMs)}
                      </span>
                      <Play className="size-3 text-slate-600 transition-colors group-hover:text-emerald-400" />
                    </div>
                  </div>
                  <p className="mt-2 truncate font-mono text-xs text-slate-400">
                    {item.output || item.code.split("\n")[0] || "(empty)"}
                  </p>
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
