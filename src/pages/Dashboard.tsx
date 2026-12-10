import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { UserRound, ChevronLeft, ChevronRight, PlusCircle } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { listOwnedReports } from "@/services/reports";
import type { Report } from "@/types";
import { Button } from "@/components/ui/Button";
import { updateFullName } from "@/services/auth";

const PAGE_SIZE = 20;

export default function Dashboard() {
  const { user } = useAuth();
  const [reports, setReports] = useState<Report[]>([]);
  const [count, setCount] = useState(0);
  const [reportType, setReportType] = useState<"all" | "lost" | "found">("all");
  const [status, setStatus] = useState<"all" | "active" | "closed">("all");
  const [page, setPage] = useState(0);
  const [refresh, setRefresh] = useState(0);
  const [editingName, setEditingName] = useState(false);
  const [nameDraft, setNameDraft] = useState("");
  const [savedDisplayName, setSavedDisplayName] = useState<string | null>(null);
  const [profileMessage, setProfileMessage] = useState<string | null>(null);
  const [profileError, setProfileError] = useState<string | null>(null);
  const [savingProfile, setSavingProfile] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const requestVersion = useRef(0);

  useEffect(() => {
    const request = ++requestVersion.current;
    setLoading(true);
    setError(null);
    void Promise.resolve().then(() => listOwnedReports({
      report_type: reportType === "all" ? undefined : reportType,
      status: status === "all" ? undefined : status,
      limit: PAGE_SIZE,
      offset: page * PAGE_SIZE,
    })).then(({ data, count: resultCount, error: loadError }) => {
      if (request !== requestVersion.current) return;
      if (loadError) setError(loadError.message);
      else {
        setReports(data);
        setCount(resultCount);
        if (page > 0 && data.length === 0 && resultCount <= page * PAGE_SIZE) {
          setPage(Math.max(0, Math.ceil(resultCount / PAGE_SIZE) - 1));
        }
      }
      setLoading(false);
    }).catch((err: unknown) => {
      if (request !== requestVersion.current) return;
      setError(err instanceof Error ? err.message : "Could not load your reports.");
      setLoading(false);
    });
    return () => { requestVersion.current += 1; };
  }, [reportType, status, page, refresh]);

  const displayName = savedDisplayName ?? (typeof user?.user_metadata?.full_name === "string" && user.user_metadata.full_name.trim()
    ? user.user_metadata.full_name
    : "Your account");

  async function saveProfile(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSavingProfile(true);
    setProfileError(null);
    setProfileMessage(null);
    try {
      const updatedUser = await updateFullName(nameDraft);
      const updatedName = typeof updatedUser.user_metadata?.full_name === "string" ? updatedUser.user_metadata.full_name : nameDraft.trim();
      setNameDraft(updatedName);
      setSavedDisplayName(updatedName);
      setProfileMessage("Your profile name was updated.");
      setEditingName(false);
    } catch (err) {
      setProfileError(err instanceof Error ? err.message : "Could not update your profile.");
    } finally {
      setSavingProfile(false);
    }
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <header className="mb-8 flex flex-col gap-4 rounded-2xl bg-brand-900 p-6 text-white sm:flex-row sm:items-center sm:justify-between sm:p-8">
        <div className="flex items-center gap-4">
          <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-white/10"><UserRound className="h-6 w-6" /></span>
          <div><p className="text-sm text-brand-100">My FoundIt account</p><h1 className="text-2xl font-bold">{displayName}</h1><p className="mt-1 text-sm text-brand-100">{user?.email}</p></div>
        </div>
        <Link to="/create" className="inline-flex items-center justify-center gap-2 rounded-lg bg-white px-4 py-2 text-sm font-semibold text-brand-900 hover:bg-brand-50"><PlusCircle className="h-4 w-4" /> New report</Link>
      </header>

      <section className="mb-8 card p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div><h2 className="font-semibold text-slate-900">Profile settings</h2><p className="mt-1 text-sm text-slate-500">Your name is stored in your private Supabase Auth profile.</p></div>
          {!editingName && <Button type="button" variant="outline" size="sm" onClick={() => { setNameDraft(displayName === "Your account" ? "" : displayName); setEditingName(true); }}>Edit name</Button>}
        </div>
        {profileMessage && <p className="mt-3 text-sm text-found-700" role="status">{profileMessage}</p>}
        {profileError && <p className="mt-3 text-sm text-lost-700" role="alert">{profileError}</p>}
        {editingName && <form onSubmit={saveProfile} className="mt-4 flex flex-col gap-3 sm:flex-row"><input className="input max-w-sm" aria-label="Profile name" value={nameDraft} onChange={(event) => setNameDraft(event.target.value)} required maxLength={100} /><Button type="submit" size="sm" loading={savingProfile}>Save name</Button><Button type="button" size="sm" variant="ghost" disabled={savingProfile} onClick={() => setEditingName(false)}>Cancel</Button></form>}
        <Link to="/forgot-password" className="mt-3 inline-block text-sm font-medium text-brand-700 hover:underline">Reset password</Link>
      </section>

      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div><h2 className="text-xl font-bold text-slate-900">Your reports</h2><p className="mt-1 text-sm text-slate-500">Manage the reports you created and check their current status.</p></div>
        <div className="flex flex-wrap gap-2">
          <select aria-label="Filter by report type" value={reportType} onChange={(event) => { setReportType(event.target.value as typeof reportType); setPage(0); }} className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm">
            <option value="all">All types</option><option value="lost">Lost</option><option value="found">Found</option>
          </select>
          <select aria-label="Filter by status" value={status} onChange={(event) => { setStatus(event.target.value as typeof status); setPage(0); }} className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm">
            <option value="all">All statuses</option><option value="active">Active</option><option value="closed">Closed</option>
          </select>
        </div>
      </div>

      {error ? (
        <div className="card p-8 text-center"><p className="mb-4 text-sm text-lost-700" role="alert">{error}</p><Button type="button" variant="outline" onClick={() => setRefresh((current) => current + 1)}>Try again</Button></div>
      ) : loading ? (
        <div className="card p-12 text-center text-sm text-slate-500" role="status">Loading your reports…</div>
      ) : reports.length === 0 ? (
        <div className="card p-12 text-center"><h3 className="font-semibold text-slate-900">No reports in this view</h3><p className="mt-2 text-sm text-slate-500">Create a report and it will appear here.</p><Link to="/create" className="mt-5 inline-flex font-medium text-brand-700 hover:underline">Create a report</Link></div>
      ) : (
        <div className="space-y-3">
          {reports.map((report) => <DashboardReport key={report.id} report={report} />)}
        </div>
      )}

      {count > PAGE_SIZE && <div className="mt-6 flex items-center justify-between gap-4"><Button type="button" variant="outline" disabled={page === 0 || loading} onClick={() => setPage((current) => current - 1)}><ChevronLeft className="mr-1 h-4 w-4" />Previous</Button><span className="text-sm text-slate-500">{page * PAGE_SIZE + 1}–{Math.min((page + 1) * PAGE_SIZE, count)} of {count}</span><Button type="button" variant="outline" disabled={(page + 1) * PAGE_SIZE >= count || loading} onClick={() => setPage((current) => current + 1)}>Next<ChevronRight className="ml-1 h-4 w-4" /></Button></div>}
    </div>
  );
}

function DashboardReport({ report }: { report: Report }) {
  const isClosed = report.status === "closed";
  return (
    <article className="card flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
      <div className="min-w-0">
        <div className="mb-2 flex items-center gap-2"><span className={report.report_type === "lost" ? "badge-lost" : "badge-found"}>{report.report_type === "lost" ? "Lost" : "Found"}</span><span className={`badge ${isClosed ? "bg-slate-100 text-slate-600" : "bg-found-50 text-found-700"}`}>{isClosed ? "Closed" : "Active"}</span></div>
        <h3 className="truncate font-semibold text-slate-900">{report.title}</h3>
        <p className="mt-1 line-clamp-1 text-sm text-slate-500">{report.category} · {report.location_text}</p>
        <p className="mt-2 text-xs text-slate-400">Reported {new Date(report.created_at).toLocaleDateString()}</p>
      </div>
      <div className="flex shrink-0 gap-2">
        <Link to={`/reports/${report.id}`} className="rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50">Details</Link>
        <Link to={`/reports/${report.id}/edit`} className="rounded-lg bg-brand-600 px-3 py-2 text-sm font-medium text-white hover:bg-brand-700">Edit</Link>
      </div>
    </article>
  );
}
