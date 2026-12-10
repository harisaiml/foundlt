import { supabase } from "@/lib/supabase";

export interface PrivateClaim {
  id: string;
  report_id: string;
  requester_id: string;
  message: string | null;
  status: "pending" | "reviewed" | "closed";
  created_at: string;
  updated_at: string;
  role: "requester" | "owner";
  report: { id: string; title: string; report_type: "lost" | "found" } | null;
}

async function callClaims(body: Record<string, unknown>): Promise<{ data?: unknown; error?: string }> {
  if (!supabase) return { error: "Requests require a configured account." };
  const { data: { session } } = await supabase.auth.getSession();
  if (!session?.access_token) return { error: "Sign in to use requests." };
  try {
    const response = await fetch("/api/claims", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${session.access_token}` },
      body: JSON.stringify(body),
    });
    const result = await response.json().catch(() => ({}));
    if (!response.ok) return { error: result.error ?? `Request failed (${response.status})` };
    return { data: result };
  } catch (error) {
    return { error: error instanceof Error ? error.message : "Request service unavailable." };
  }
}

export async function createClaim(reportId: string, message: string) {
  return callClaims({ action: "create", report_id: reportId, message });
}

export async function listClaims() {
  const result = await callClaims({ action: "list" });
  return {
    data: result.data && Array.isArray((result.data as { claims?: unknown }).claims)
      ? (result.data as { claims: PrivateClaim[] }).claims : [],
    error: result.error ?? null,
  };
}

export async function reviewClaim(claimId: string, status: "reviewed" | "closed") {
  const result = await callClaims({ action: "review", claim_id: claimId, status });
  return result.error ?? null;
}
