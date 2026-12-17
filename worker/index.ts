import { spawn } from "bun";
import fs from "fs";
import path from "path";
import { createClient } from "redis";
import { prisma } from "./db";

const CODE_DIR = path.join(__dirname, "code");
const EXEC_TIMEOUT_MS = 10_000;

interface JobPayload {
  submissionId?: string;
  code: string;
  language: string;
}

interface ExecutionResult {
  ok: boolean;
  output: string;
}

async function runProcess(
  cmd: string[],
  timeoutMs = EXEC_TIMEOUT_MS,
): Promise<ExecutionResult> {
  let proc: ReturnType<typeof spawn<"ignore", "pipe", "pipe">>;
  try {
    proc = spawn(cmd, {
      stdin: "ignore",
      stdout: "pipe",
      stderr: "pipe",
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return {
      ok: false,
      output: `Failed to start "${cmd[0]}": ${message}`,
    };
  }

  let timedOut = false;
  const timer = setTimeout(() => {
    timedOut = true;
    try {
      proc.kill();
    } catch {
      // Ignore if process already exited.
    }
  }, timeoutMs);

  try {
    const [stdoutText, stderrText, exitCode] = await Promise.all([
      proc.stdout ? new Response(proc.stdout).text() : Promise.resolve(""),
      proc.stderr ? new Response(proc.stderr).text() : Promise.resolve(""),
      proc.exited,
    ]);

    if (timedOut) {
      const partial = [stdoutText.trim(), stderrText.trim()]
        .filter(Boolean)
        .join("\n");
      return {
        ok: false,
        output: partial
          ? `${partial}\n\n[Execution timed out after ${timeoutMs / 1000}s]`
          : `Execution timed out after ${timeoutMs / 1000}s.`,
      };
    }

    const combined = [stdoutText.trimEnd(), stderrText.trimEnd()]
      .filter((part) => part.length > 0)
      .join("\n");

    return {
      ok: exitCode === 0,
      output: combined || (exitCode === 0 ? "(no output)" : `Exited with code ${exitCode}`),
    };
  } finally {
    clearTimeout(timer);
  }
}

async function executeCode(
  code: string,
  language: string,
): Promise<ExecutionResult> {
  fs.mkdirSync(CODE_DIR, { recursive: true });

  if (language === "js") {
    const filePath = path.join(CODE_DIR, "a.js");
    fs.writeFileSync(filePath, code, "utf8");
    return runProcess(["node", filePath]);
  }

  if (language === "py") {
    const filePath = path.join(CODE_DIR, "a.py");
    fs.writeFileSync(filePath, code, "utf8");
    return runProcess(["python3", filePath]);
  }

  if (language === "C++") {
    const srcPath = path.join(CODE_DIR, "a.cpp");
    const binName = process.platform === "win32" ? "a.exe" : "a.out";
    const binPath = path.join(CODE_DIR, binName);
    fs.writeFileSync(srcPath, code, "utf8");

    const compileResult = await runProcess(["g++", srcPath, "-o", binPath]);
    if (!compileResult.ok) {
      return {
        ok: false,
        output: compileResult.output.includes("Failed to start")
          ? "C++ compiler (g++) was not found on this machine. Install MinGW/GCC and add g++ to PATH to run C++ code."
          : compileResult.output,
      };
    }

    return runProcess([binPath]);
  }

  return {
    ok: false,
    output: `Unsupported language: ${language}`,
  };
}

const client = createClient();
client.on("error", (err) => {
  console.error("Redis client error:", err);
});

client.connect().then(async () => {
  console.log("Worker is connected to Redis and waiting for jobs...");

  while (true) {
    try {
      // brPop blocks until a job arrives, eliminating the 1s idle polling delay.
      const popped = await client.brPop("problem", 0);
      if (!popped) continue;

      const payload = JSON.parse(popped.element) as JobPayload;
      const { submissionId, code, language } = payload;

      console.log(`Executing ${language} submission ${submissionId ?? "(no id)"}`);
      const result = await executeCode(code, language);

      if (submissionId) {
        await prisma.submissions.update({
          where: { id: submissionId },
          data: {
            status: result.ok ? "Success" : "Failur",
            output: result.output,
          },
        });
      }
    } catch (err) {
      console.error("Worker job failed:", err);
    }
  }
});
