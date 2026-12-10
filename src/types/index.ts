export type ReportType = "lost" | "found";

export type ReportStatus = "open" | "matched" | "closed";

export type ConfidenceBand = "low" | "medium" | "high";

export interface Report {
  id: string;
  report_type: ReportType;
  title: string;
  category: string;
  description: string;
  location_text: string;
  incident_date: string;
  image_path: string | null;
  status: ReportStatus;
  created_at: string;
  updated_at: string;
  user_id?: string | null;
}

export interface NewReportInput {
  report_type: ReportType;
  title: string;
  category: string;
  description: string;
  location_text: string;
  incident_date: string;
  image_file: File | null;
}

export interface MatchSuggestion {
  suggestion_id?: string;
  candidate_report_id: string;
  confidence: ConfidenceBand;
  reason: string;
  review_status?: "pending" | "confirmed" | "rejected";
  source?: "ai" | "heuristic";
}

export interface MatchRequest {
  report_id: string;
}

export interface MatchResponse {
  matches: MatchSuggestion[];
}

export interface Claim {
  id: string;
  report_id: string;
  requester_id: string | null;
  message: string | null;
  status: "pending" | "reviewed" | "closed";
  created_at: string;
}

export interface NewClaimInput {
  report_id: string;
  message: string;
}

export interface AppError {
  message: string;
  status?: number;
}
