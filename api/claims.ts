import { createClient } from "@supabase/supabase-js";

const URL = process.env.VITE_SUPABASE_URL;
const ANON_KEY = process.env.VITE_SUPABASE_ANON_KEY;
const SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

const errorResponse = (message: string, status: number) => Response.json({ error: message }, { status });

export default async function handler(req: Request): Promise<Response> {
  if (req.method !== "POST") return errorResponse("Method not allowed", 405);
  if (!URL || !ANON_KEY || !SERVICE_KEY) return errorResponse("Claim service is not configured", 503);
  const token = req.headers.get("authorization")?.match(/^Bearer\s+(.+)$/i)?.[1];
  if (!token) return errorResponse("Sign in to use requests", 401);

  const auth = createClient(URL, ANON_KEY, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data: { user }, error: authError } = await auth.auth.getUser(token);
  if (authError || !user) return errorResponse("Your session is invalid or expired", 401);
  const admin = createClient(URL, SERVICE_KEY, { auth: { persistSession: false, autoRefreshToken: false } });

  let body: Record<string, unknown>;
  try {
    const raw = await req.text();
    if (raw.length > 4096) return errorResponse("Request is too large", 413);
    body = JSON.parse(raw) as Record<string, unknown>;
  } catch {
    return errorResponse("Invalid JSON body", 400);
  }
  const action = body.action;

  if (action === "list") {
    const { data: ownedReports, error: reportsError } = await admin.from("reports").select("id").eq("user_id", user.id);
    if (reportsError) return errorResponse("Unable to load your requests", 500);
    const ownedIds = (ownedReports ?? []).map((row) => row.id as string);
    let query = admin.from("claims").select("id,report_id,requester_id,message,status,created_at,updated_at")
      .order("created_at", { ascending: false }).limit(100);
    if (ownedIds.length) query = query.or(`requester_id.eq.${user.id},report_id.in.(${ownedIds.join(",")})`);
    else query = query.eq("requester_id", user.id);
    const { data: claims, error } = await query;
    if (error) return errorResponse("Unable to load your requests", 500);
    const reportIds = [...new Set((claims ?? []).map((claim) => claim.report_id))];
    const { data: reports } = reportIds.length
      ? await admin.from("reports").select("id,title,report_type").in("id", reportIds)
      : { data: [] };
    const reportMap = new Map((reports ?? []).map((report) => [report.id, report]));
    return Response.json({ claims: (claims ?? []).map((claim) => {
      const { requester_id: requesterId, ...privateClaim } = claim;
      return {
        ...privateClaim,
        report: reportMap.get(claim.report_id) ?? null,
        role: requesterId === user.id ? "requester" : "owner",
      };
    }) });
  }

  if (action === "create") {
    const reportId = body.report_id;
    const message = typeof body.message === "string" ? body.message.trim().slice(0, 500) : "";
    if (typeof reportId !== "string" || !UUID.test(reportId)) return errorResponse("A valid report_id is required", 400);
    const { data: report, error } = await admin.from("reports").select("id,user_id,status").eq("id", reportId).maybeSingle();
    if (error) return errorResponse("Unable to load this report", 500);
    if (!report || report.status !== "open") return errorResponse("This report is not open for requests", 409);
    if (report.user_id === user.id) return errorResponse("You cannot request your own report", 403);
    const { data: existing, error: existingError } = await admin.from("claims").select("id,status")
      .eq("report_id", reportId).eq("requester_id", user.id).order("created_at", { ascending: false }).limit(1).maybeSingle();
    if (existingError) return errorResponse("Unable to check your existing request", 500);
    if (existing && existing.status !== "closed") return errorResponse("You already have an open request for this report", 409);
    const saved = existing
      ? await admin.from("claims").update({ message: message || null, status: "pending", updated_at: new Date().toISOString() }).eq("id", existing.id).select("id").single()
      : await admin.from("claims").insert({ report_id: reportId, requester_id: user.id, message: message || null }).select("id").single();
    if (saved.error) return errorResponse("Unable to submit your request", 500);
    return Response.json({ ok: true, claim_id: saved.data.id }, { status: existing ? 200 : 201 });
  }

  if (action === "review") {
    const claimId = body.claim_id;
    const status = body.status;
    if (typeof claimId !== "string" || !UUID.test(claimId) || !["reviewed", "closed"].includes(String(status))) {
      return errorResponse("A valid request and status are required", 400);
    }
    const { data: claim, error } = await admin.from("claims").select("id,report_id,status").eq("id", claimId).maybeSingle();
    if (error) return errorResponse("Unable to load this request", 500);
    if (!claim) return errorResponse("Request not found", 404);
    if (claim.status === "closed") return errorResponse("This request is already closed", 409);
    const { data: report } = await admin.from("reports").select("user_id").eq("id", claim.report_id).maybeSingle();
    if (report?.user_id !== user.id) return errorResponse("Only the report owner can review this request", 403);
    const { error: updateError } = await admin.from("claims").update({ status, updated_at: new Date().toISOString() }).eq("id", claim.id);
    if (updateError) return errorResponse("Unable to update this request", 500);
    return Response.json({ ok: true, status });
  }
  return errorResponse("Unknown action", 400);
}
