import { API_BASE_URL } from "@/constants/languages";
import type {
  FetchSubmissionResponse,
  SubmissionRecord,
  SubmitCodeResponse,
} from "@/types/compiler";

export class ApiError extends Error {
  readonly status?: number;

  constructor(message: string, status?: number) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

async function parseJsonSafe<T>(response: Response): Promise<T> {
  const text = await response.text();
  if (!text) {
    throw new ApiError("Server returned an empty response.", response.status);
  }
  try {
    return JSON.parse(text) as T;
  } catch {
    throw new ApiError("Server returned invalid JSON.", response.status);
  }
}

/**
 * Submits source code and target language to the backend queue.
 */
export async function submitCode(
  code: string,
  language: string,
  signal?: AbortSignal,
): Promise<SubmitCodeResponse> {
  const response = await fetch(`${API_BASE_URL}/submission`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ code, language }),
    signal,
  });

  if (!response.ok) {
    throw new ApiError(
      `Submission failed with HTTP ${response.status}.`,
      response.status,
    );
  }

  const data = await parseJsonSafe<SubmitCodeResponse>(response);
  if (!data.id) {
    throw new ApiError("Backend response did not include a submission ID.");
  }
  return data;
}

/**
 * Polls the backend for the latest execution status and output of a submission.
 */
export async function fetchSubmissionStatus(
  submissionId: string,
  signal?: AbortSignal,
): Promise<SubmissionRecord | null> {
  const response = await fetch(
    `${API_BASE_URL}/submission/${encodeURIComponent(submissionId)}`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      signal,
    },
  );

  if (!response.ok) {
    throw new ApiError(
      `Failed to fetch submission status (HTTP ${response.status}).`,
      response.status,
    );
  }

  const data = await parseJsonSafe<FetchSubmissionResponse>(response);
  return data.submission ?? null;
}
