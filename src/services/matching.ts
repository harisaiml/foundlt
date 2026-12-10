import type { MatchResponse, MatchSuggestion, Report } from "@/types";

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
  targetReport: Report,
  candidates: Report[],
): Promise<{ matches: MatchSuggestion[]; error: MatchingError | null; aiUsed: boolean }> {
  const candidateIds = candidates.map((c) => c.id);
  try {
    const res = await fetch(MATCH_API, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        report_id: reportId,
        candidate_ids: candidateIds,
        target_report: targetReport,
        candidates,
      }),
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
