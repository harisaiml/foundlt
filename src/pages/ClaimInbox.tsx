import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Inbox, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { listClaims, reviewClaim, type PrivateClaim } from "@/services/claims";

export default function ClaimInbox() {
  const [claims, setClaims] = useState<PrivateClaim[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const load = useCallback(async () => {
    setLoading(true);
    const result = await listClaims();
    setError(result.error);
    setClaims(result.data);
    setLoading(false);
  }, []);
  useEffect(() => { void load(); }, [load]);

  async function update(claim: PrivateClaim, status: "reviewed" | "closed") {
    setBusyId(claim.id);
    const failure = await reviewClaim(claim.id, status);
    if (failure) setError(failure);
    else setClaims((current) => current.map((item) => item.id === claim.id ? { ...item, status } : item));
    setBusyId(null);
  }

  return (
    <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
      <header className="mb-6 flex items-center justify-between gap-4">
        <div><div className="mb-2 flex items-center gap-2 text-brand-700"><Inbox className="h-5 w-5" /><span className="text-sm font-semibold">Private in-app inbox</span></div><h1 className="text-2xl font-bold text-slate-900">Contact requests</h1><p className="mt-1 text-sm text-slate-500">Requests are visible only to you and the other person. FoundIt does not send email or SMS notifications.</p></div>
        <Button type="button" variant="outline" size="sm" onClick={() => void load()} disabled={loading}><RefreshCw className="mr-2 h-4 w-4" />Refresh</Button>
      </header>
      {error && <p className="mb-4 rounded-lg bg-lost-50 p-3 text-sm text-lost-700" role="alert">{error}</p>}
      {loading ? <p className="card p-8 text-center text-sm text-slate-500" role="status">Loading requests…</p> : claims.length === 0 ? <div className="card p-10 text-center"><h2 className="font-semibold text-slate-900">No requests yet</h2><p className="mt-2 text-sm text-slate-500">Requests about your reports and requests you have sent will appear here.</p><Link to="/" className="mt-4 inline-block text-sm font-medium text-brand-700 hover:underline">Browse reports</Link></div> : (
        <div className="space-y-3">
          {claims.map((claim) => <article key={claim.id} className="card p-5">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
              <div className="min-w-0">
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{claim.role === "owner" ? "Incoming request" : "Request sent"}</p>
                <h2 className="mt-1 font-semibold text-slate-900">{claim.report?.title ?? "Report"}</h2>
                <Link to={`/reports/${claim.report_id}`} className="text-sm text-brand-700 hover:underline">View report</Link>
                <p className="mt-3 whitespace-pre-wrap text-sm text-slate-600">{claim.message || "No note included."}</p>
                <p className="mt-3 text-xs text-slate-500">Status: <span className="font-semibold capitalize">{claim.status}</span> · Sent {new Date(claim.created_at).toLocaleDateString()}</p>
              </div>
              {claim.role === "owner" && claim.status !== "closed" && <div className="flex shrink-0 gap-2">
                {claim.status === "pending" && <Button type="button" size="sm" variant="outline" disabled={busyId === claim.id} onClick={() => void update(claim, "reviewed")}>Mark reviewed</Button>}
                <Button type="button" size="sm" variant="outline" disabled={busyId === claim.id} onClick={() => void update(claim, "closed")}>Close request</Button>
              </div>}
            </div>
          </article>)}
        </div>
      )}
    </main>
  );
}
