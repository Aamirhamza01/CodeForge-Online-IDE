export type SupportedLanguageId = "js" | "py" | "C++";

export interface LanguageOption {
  id: SupportedLanguageId;
  label: string;
  shortLabel: string;
  fileName: string;
  runtimeLabel: string;
  commandPreview: string;
  dotColorClass: string;
  defaultCode: string;
}

export type SubmissionStatus = "Processing" | "Success" | "Failur";

export interface SubmissionRecord {
  id: string;
  code: string;
  language: string;
  status: SubmissionStatus;
  output: string | null;
}

export interface SubmitCodeResponse {
  message: string;
  id: string;
}

export interface FetchSubmissionResponse {
  submission: SubmissionRecord | null;
}

export interface RunHistoryItem {
  id: string;
  language: string;
  code: string;
  status: SubmissionStatus | "TimedOut" | "NetworkError";
  output: string | null;
  createdAt: number;
  durationMs: number | null;
}
