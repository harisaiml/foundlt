import type { MatchResponse, MatchSuggestion } from "@/types";
import { supabase } from "@/lib/supabase";

const MATCH_API = "/api/match";

export class MatchingError extends Error {
  public readonly status?: number;
  public readonly fallback?: MatchSuggestion[];
  constructor(message: string, status?: number, fallback?: MatchSuggestion[]) {
    super(message);
    this.name = "MatchingError";
    this.status = status;
    this.fallback = fallback;
  }
}

export async function requestMatches(
  reportId: string,
): Promise<{ matches: MatchSuggestion[]; error: MatchingError | null; aiUsed: boolean }> {
  if (!supabase) {
    return { matches: [], error: new MatchingError("Matching requires a configured account."), aiUsed: false };
  }
  try {
    const { data: { session }, error: sessionError } = await supabase.auth.getSession();
    if (sessionError || !session?.access_token) {
      return { matches: [], error: new MatchingError("Sign in to find possible matches", 401), aiUsed: false };
    }
    const res = await fetch(MATCH_API, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${session.access_token}` },
      body: JSON.stringify({ report_id: reportId }),
    });

    if (!res.ok) {
      const body = await res.json().catch(() => ({}));
      throw new MatchingError(body.error ?? `Server error (${res.status})`, res.status);
    }

    const data = (await res.json()) as MatchResponse & { ai_used?: boolean; fallback?: boolean };
    return {
      matches: data.matches ?? [],
      error: null,
      aiUsed: Boolean(data.ai_used),
    };
  } catch (err) {
    if (err instanceof MatchingError) {
      return { matches: err.fallback ?? [], error: err, aiUsed: false };
    }
    return {
      matches: [],
      error: new MatchingError(err instanceof Error ? err.message : "Matching service unavailable"),
      aiUsed: false,
    };
  }
}

export async function reviewMatch(
  reportId: string,
  matchId: string,
  decision: "confirmed" | "rejected",
): Promise<MatchingError | null> {
  if (!supabase) return new MatchingError("Matching requires a configured account.");
  try {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session?.access_token) return new MatchingError("Sign in to review this suggestion", 401);
    const response = await fetch(MATCH_API, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${session.access_token}` },
      body: JSON.stringify({ action: "review", report_id: reportId, match_id: matchId, decision }),
    });
    if (!response.ok) {
      const body = await response.json().catch(() => ({}));
      return new MatchingError(body.error ?? `Server error (${response.status})`, response.status);
    }
    return null;
  } catch (error) {
    return new MatchingError(error instanceof Error ? error.message : "Unable to save review");
  }
}

export function confidenceLabel(confidence: "low" | "medium" | "high"): string {
  return {
    low: "Low confidence",
    medium: "Medium confidence",
    high: "High confidence",
  }[confidence];
}

export function confidenceColor(confidence: "low" | "medium" | "high"): string {
  return {
    low: "text-amber-600 bg-amber-50 border-amber-100",
    medium: "text-blue-600 bg-blue-50 border-blue-100",
    high: "text-emerald-600 bg-emerald-50 border-emerald-100",
  }[confidence];
}

export function confidenceBadgeClass(confidence: "low" | "medium" | "high"): string {
  return `inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium border ${confidenceColor(confidence)}`;
}
