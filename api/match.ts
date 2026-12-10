// api/match.ts — Vercel serverless function
// Server-side Nemotron integration for lost/found item matching.
// The NVIDIA API key must never be exposed to the browser.

import type { MatchSuggestion, ConfidenceBand } from "@/types";

interface MatchRequestBody {
  report_id: string;
  candidate_ids: string[];
  target_report: CandidateReport;
  candidates: CandidateReport[];
}

interface CandidateReport {
  id: string;
  report_type: "lost" | "found";
  title: string;
  category: string;
  description: string;
  location_text: string;
  incident_date: string;
}

interface NemotronMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

interface NemotronRequest {
  model: string;
  messages: NemotronMessage[];
  temperature: number;
  max_tokens: number;
  response_format?: { type: "json_object" };
}

const NVIDIA_API_KEY = process.env.NVIDIA_API_KEY;
const NVIDIA_BASE_URL = process.env.NVIDIA_BASE_URL ?? "https://integrate.api.nvidia.com/v1";
const NVIDIA_MODEL = process.env.NVIDIA_NEMOTRON_MODEL ?? "nvidia/nemotron-3.5-bolt-e4b";

const ALLOWED_CONFIDENCE: ConfidenceBand[] = ["low", "medium", "high"];

function isValidConfidence(value: string): value is ConfidenceBand {
  return ALLOWED_CONFIDENCE.includes(value as ConfidenceBand);
}

function normalizeConfidence(raw: unknown): ConfidenceBand {
  if (typeof raw === "string" && isValidConfidence(raw)) return raw;
  return "low";
}

function sanitizeReason(raw: unknown): string {
  if (typeof raw !== "string" || raw.length === 0) return "No explanation provided.";
  return raw.slice(0, 500);
}

function validateCandidateIds(
  supplied: string[],
  candidates: Record<string, CandidateReport>,
): string[] {
  const seen = new Set<string>();
  return supplied.filter((id) => {
    if (!candidates[id]) return false;
    if (seen.has(id)) return false;
    seen.add(id);
    return true;
  });
}

// ---- Heuristic fallback (clearly labeled, not AI) ----

function overlapScore(a: string, b: string): number {
  const wordsA = a.toLowerCase().split(/\W+/).filter(Boolean);
  const wordsB = b.toLowerCase().split(/\W+/).filter(Boolean);
  if (wordsA.length === 0 || wordsB.length === 0) return 0;
  const setB = new Set(wordsB);
  const overlap = wordsA.filter((w) => setB.has(w)).length;
  return overlap / Math.max(wordsA.length, wordsB.length);
}

function heuristicMatch(
  target: CandidateReport,
  candidate: CandidateReport,
): MatchSuggestion {
  let score = 0;
  const reasons: string[] = [];

  // Category match is the strongest structural signal
  if (target.category.toLowerCase() === candidate.category.toLowerCase()) {
    score += 0.4;
    reasons.push(`Same category (${target.category})`);
  } else {
    reasons.push(`Different category: ${target.category} vs ${candidate.category}`);
  }

  // Location overlap
  const locOverlap = overlapScore(target.location_text, candidate.location_text);
  if (locOverlap > 0.3) {
    score += 0.25;
    reasons.push("Similar location");
  } else if (target.location_text.toLowerCase() !== candidate.location_text.toLowerCase()) {
    reasons.push("Different location");
  }

  // Description/title keyword overlap
  const descOverlap = overlapScore(
    `${target.title} ${target.description}`,
    `${candidate.title} ${candidate.description}`,
  );
  if (descOverlap > 0.25) {
    score += 0.2;
    reasons.push("Similar item description");
  }

  // Date proximity (within 7 days)
  const targetDate = new Date(target.incident_date).getTime();
  const candDate = new Date(candidate.incident_date).getTime();
  const daysApart = Math.abs(targetDate - candDate) / (1000 * 60 * 60 * 24);
  if (daysApart <= 7) {
    score += 0.15;
    reasons.push(`Dates within ${Math.round(daysApart)} day(s)`);
  } else {
    reasons.push(`Dates ${Math.round(daysApart)} days apart`);
  }

  let confidence: ConfidenceBand = "low";
  if (score >= 0.65) confidence = "high";
  else if (score >= 0.4) confidence = "medium";

  return {
    candidate_report_id: candidate.id,
    confidence,
    reason: reasons.length ? reasons.join("; ") + "." : "No strong overlapping details.",
  };
}

// ---- Nemotron provider ----

async function callNemotron(
  target: CandidateReport,
  candidates: CandidateReport[],
): Promise<{ matches: MatchSuggestion[]; aiUsed: boolean } | null> {
  if (!NVIDIA_API_KEY) return null;

  try {
    const system = `You are a careful matching assistant for a lost-and-found platform. Compare a target report against candidate reports and return possible matches as JSON only.

Rules:
- Return a JSON object with a "matches" array (max 3 entries).
- Each entry: { "candidate_report_id": string, "confidence": "low" | "medium" | "high", "reason": string }.
- Consider category, distinctive item details, color/material/brand, location, and date.
- Do not treat generic overlap (e.g. "black bag") as a strong match by itself.
- Never claim a match is confirmed or that ownership is proven.
- Explain which details overlap and which are uncertain.
- Do not include candidate IDs not in the supplied candidate set.
- Output only valid JSON, no markdown fences, no extra text.`;

    const candidateList = candidates
      .map(
        (c) =>
          `ID ${c.id}: ${c.report_type} - ${c.title} (${c.category}) — "${c.description}" — ${c.location_text} — ${c.incident_date}`,
      )
      .join("\n");

    const user = `Target report:
ID ${target.id}: ${target.report_type} - ${target.title} (${target.category}) — "${target.description}" — ${target.location_text} — ${target.incident_date}

Candidate reports:
${candidateList}`;

    const body: NemotronRequest = {
      model: NVIDIA_MODEL,
      messages: [
        { role: "system", content: system },
        { role: "user", content: user },
      ],
      temperature: 0.2,
      max_tokens: 600,
      stream: false,
      response_format: { type: "json_object" },
    };

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 20000);

    const res = await fetch(`${NVIDIA_BASE_URL}/chat/completions`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${NVIDIA_API_KEY}`,
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify(body),
      signal: controller.signal,
    });

    clearTimeout(timeout);

    if (!res.ok) {
      const text = await res.text().catch(() => "");
      console.error("Nemotron API error", res.status, text);
      return null;
    }

    const data = await res.json();
    const content = data.choices?.[0]?.message?.content;
    if (!content) return null;

    let parsed: { matches: unknown };
    try {
      parsed = JSON.parse(content);
    } catch {
      return null;
    }

    const validCandidates: Record<string, CandidateReport> = {};
    candidates.forEach((c) => {
      validCandidates[c.id] = c;
    });

    const rawMatches = Array.isArray(parsed.matches) ? parsed.matches : [];
    const matches: MatchSuggestion[] = rawMatches
      .map((m: unknown) => {
        if (typeof m !== "object" || m === null) return null;
        const mm = m as Record<string, unknown>;
        const id = String(mm.candidate_report_id ?? "");
        if (!validateCandidateIds([id], validCandidates)) return null;
        return {
          candidate_report_id: id,
          confidence: normalizeConfidence(mm.confidence),
          reason: sanitizeReason(mm.reason),
        };
      })
      .filter(Boolean) as MatchSuggestion[];

    return { matches, aiUsed: true };
  } catch (err) {
    console.error("Nemotron integration failed", err);
    return null;
  }
}

export default async function handler(req: Request): Promise<Response> {
  // Only allow POST
  if (req.method !== "POST") {
    return Response.json({ error: "Method not allowed" }, { status: 405 });
  }

  let body: MatchRequestBody;
  try {
    body = (await req.json()) as MatchRequestBody;
  } catch {
    return Response.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  if (
    !body.report_id ||
    !Array.isArray(body.candidate_ids) ||
    body.candidate_ids.length === 0 ||
    !body.target_report ||
    !Array.isArray(body.candidates)
  ) {
    return Response.json(
      { error: "report_id, candidate_ids, target_report, and candidates are required" },
      { status: 400 },
    );
  }

  // Bound candidate count
  const candidateIds = body.candidate_ids.slice(0, 20);

  // Validate candidate IDs against the candidate set actually supplied
  const validCandidates: Record<string, CandidateReport> = {};
  body.candidates.forEach((c) => {
    validCandidates[c.id] = c;
  });
  const validIds = validateCandidateIds(candidateIds, validCandidates);
  const candidates = validIds.map((id) => validCandidates[id]);

  if (candidates.length === 0) {
    return Response.json({ matches: [], ai_used: false }, { status: 200 });
  }

  // Try Nemotron AI first
  const nemotron = await callNemotron(body.target_report, candidates);
  if (nemotron && nemotron.matches.length > 0) {
    return Response.json({
      matches: nemotron.matches,
      ai_used: true,
    });
  }

  // Heuristic fallback — clearly NOT AI
  const fallbackMatches = candidates.map((c) => heuristicMatch(body.target_report, c));

  return Response.json({
    matches: fallbackMatches.slice(0, 3),
    ai_used: false,
    fallback: true,
  });
}
