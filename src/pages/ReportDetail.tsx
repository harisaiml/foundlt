import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { useParams, useNavigate, Link } from "react-router-dom";
import { ArrowLeft, Image as ImageIcon, MapPin, Clock, ShieldCheck, Pencil, Trash2, Sparkles } from "lucide-react";
import { deleteReport, getReport, getImageUrl, isReportOwner, setReportStatus } from "@/services/reports";
import type { Report } from "@/types";
import { Button, LinkButton } from "@/components/ui/Button";
import { useAuth } from "@/contexts/AuthContext";
import { createClaim } from "@/services/claims";

const fadeUp = {
  hidden: { opacity: 0, y: 10 },
  visible: { opacity: 1, y: 0 },
};

export default function ReportDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [report, setReport] = useState<Report | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [isOwner, setIsOwner] = useState(false);

  useEffect(() => {
    let active = true;
    void loadReport(active);
    return () => { active = false; };
  }, [id, user?.id]);

  async function loadReport(active: boolean) {
    setLoading(true);
    setError(null);
    setImageUrl(null);
    const { data, error } = await getReport(id ?? "");
    if (!active) return;
    if (error) {
      setError(error.message);
      setReport(null);
      setLoading(false);
      return;
    }
    setReport(data);
    if (data?.image_path) {
      const { data: urlData } = await getImageUrl(data.image_path);
      if (active) setImageUrl(urlData);
    }
    const owner = user && data ? await isReportOwner(data.id) : false;
    if (active) setIsOwner(owner);
    setLoading(false);
  }

  if (loading) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-12 flex items-center justify-center h-64">
        <motion.div animate={{ opacity: [0, 1, 0], scale: [0.95, 1, 0.95] }} transition={{ repeat: Infinity, duration: 1.5 }} className="h-8 w-8 rounded-full border-3 border-brand-200 border-t-brand-600 animate-spin" />
      </div>
    );
  }

  if (error || !report) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-12">
        <div className="text-center p-8 rounded-xl border border-dashed border-slate-200 bg-slate-50">
          <p className="text-sm text-slate-500 mb-2">Report not found</p>
          <p className="text-sm text-slate-700 mb-4">{error ?? "This report no longer exists."}</p>
          <Button onClick={() => navigate("/")}>Back to reports</Button>
        </div>
      </div>
    );
  }

  const isLost = report.report_type === "lost";

  return (
    <div className="max-w-2xl mx-auto px-4 py-8">
      <Link to="/" className="inline-flex items-center gap-2 text-sm text-slate-500 hover:text-brand-600 mb-6">
        <ArrowLeft className="h-4 w-4" /> Back to reports
      </Link>

      <motion.div initial="hidden" animate="visible" variants={fadeUp} className="card overflow-hidden">
        {/* Image */}
        {imageUrl ? (
          <div className="relative h-64 md:h-80 overflow-hidden bg-slate-100">
            <img src={imageUrl} alt="Report photo" className="h-full w-full object-cover" />
            <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/20 to-transparent" />
            <div className="absolute bottom-3 left-3 flex items-center gap-2 bg-black/60 px-3 py-1.5 rounded-lg text-xs text-white">
              <ImageIcon className="h-3 w-3" /> Photo
            </div>
          </div>
        ) : (
          <div className="h-64 md:h-80 bg-slate-100 flex items-center justify-center">
            <ImageIcon className="h-12 w-12 text-slate-400" />
            <p className="ml-2 text-sm text-slate-500">No photo attached</p>
          </div>
        )}

        <div className="p-6 sm:p-8">
          <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3 mb-4">
            <div>
              <div className="flex items-center gap-2 mb-2">
                <span
                  className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-bold ${
                    isLost
                      ? "bg-lost-100 text-lost-700 border border-lost-200"
                      : "bg-found-100 text-found-700 border border-found-200"
                  }`}
                >
                  {report.report_type === "lost" ? "Lost" : "Found"}
                </span>
                <span className="text-xs font-medium text-slate-500">· Status: {report.status}</span>
              </div>
              <h1 className="text-2xl font-bold text-slate-900">{report.title}</h1>
              <p className="mt-2 text-lg text-slate-600">{report.description}</p>
            </div>
            <div className="text-right hidden sm:block">
              <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">Reported</p>
              <p className="text-sm text-slate-900">
                {new Date(report.created_at).toLocaleDateString(undefined, {
                  month: "long",
                  day: "numeric",
                  year: "numeric",
                })}
              </p>
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-4 mb-6">
            <DetailRow label="Category" value={report.category} />
            <DetailRow label="Location" value={report.location_text} icon={<MapPin className="h-4 w-4" />} />
            <DetailRow label="Date" value={new Date(report.incident_date).toLocaleDateString()} icon={<Clock className="h-4 w-4" />} />
          </div>

          <div className="mb-8">
            <div className="flex items-center gap-2 mb-3">
              <ShieldCheck className="h-4 w-4 text-brand-600" />
              <h3 className="text-sm font-semibold text-slate-900">How to connect</h3>
            </div>
            <p className="text-sm text-slate-600 mb-4">
              Contact details are private. Compare this report with the opposite
              report type to look for a possible match.
            </p>

            {isOwner ? (
              <ManageReport
                report={report}
                onStatusChange={(status) => setReport({ ...report, status })}
                onDeleted={() => navigate("/", { replace: true })}
              />
            ) : <ActionButtons report={report} signedIn={Boolean(user)} />}
          </div>

          {/* Note about AI matching */}
          <div className="mt-8 pt-6 border-t border-slate-100">
            <p className="text-xs text-slate-400">
              AI-assisted possible matches can be requested from the report list.
              Matches are suggestions only — always verify with the reporter before
              assuming ownership.
            </p>
          </div>
        </div>
      </motion.div>
    </div>
  );
}

function DetailRow({ label, value, icon }: { label: string; value: string; icon?: React.ReactNode }) {
  return (
    <div className="rounded-lg border border-slate-200 bg-white p-3">
      <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">{label}</p>
      <div className="flex items-center gap-2 mt-1 text-sm text-slate-900">
        {icon && <span className="text-slate-400">{icon}</span>}
        {value}
      </div>
    </div>
  );
}

function ManageReport({ report, onStatusChange, onDeleted }: {
  report: Report;
  onStatusChange: (status: "open" | "closed") => void;
  onDeleted: () => void;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function toggleStatus() {
    setBusy(true);
    setError(null);
    const nextStatus = report.status === "closed" ? "open" : "closed";
    const result = await setReportStatus(report.id, nextStatus);
    setBusy(false);
    if (result) setError(result.message);
    else onStatusChange(nextStatus);
  }

  async function removeReport() {
    if (!window.confirm("Delete this report and its photo? This cannot be undone.")) return;
    setBusy(true);
    setError(null);
    const result = await deleteReport(report.id);
    setBusy(false);
    if (result) setError(result.message);
    else onDeleted();
  }

  return (
    <div>
      {error && <p className="mb-3 text-sm text-lost-700" role="alert">{error}</p>}
      <div className="flex flex-wrap gap-3">
        <LinkButton href={`/reports/${report.id}/edit`} variant="outline"><Pencil className="mr-2 h-4 w-4" />Edit report</LinkButton>
        <Button type="button" variant="outline" disabled={busy} onClick={() => void toggleStatus()}>{report.status === "closed" ? "Reopen report" : "Close report"}</Button>
        <Button type="button" variant="danger" disabled={busy} onClick={() => void removeReport()}><Trash2 className="mr-2 h-4 w-4" />Delete report</Button>
      </div>
    </div>
  );
}

function ActionButtons({ report, signedIn }: { report: Report; signedIn: boolean }) {
  const [message, setMessage] = useState("");
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSending(true);
    setError(null);
    setFeedback(null);
    const result = await createClaim(report.id, message);
    setSending(false);
    if (result.error) setError(result.error);
    else {
      setMessage("");
      setFeedback("Request sent. Check your private Requests inbox for updates.");
    }
  }

  return (
    <div>
      {report.status === "open" && (signedIn ? (
        <form onSubmit={submit} className="max-w-lg rounded-xl border border-slate-200 bg-slate-50 p-4">
          <h4 className="font-semibold text-slate-900">Interested in this report?</h4>
          <p className="mt-1 text-sm text-slate-600">Send a private in-app request to the reporter. Do not include phone numbers or email addresses.</p>
          <label className="mt-3 block text-xs font-medium text-slate-600" htmlFor="claim-message">Optional note</label>
          <textarea id="claim-message" className="input mt-1 min-h-20 w-full resize-y" maxLength={500} value={message} onChange={(event) => setMessage(event.target.value)} placeholder="Share a detail that helps the reporter identify your connection." />
          {error && <p className="mt-2 text-sm text-lost-700" role="alert">{error}</p>}
          {feedback && <p className="mt-2 text-sm text-found-700" role="status">{feedback}</p>}
          <div className="mt-3 flex flex-wrap items-center gap-3"><Button type="submit" size="sm" loading={sending}>Send private request</Button><LinkButton href="/matches" size="sm" variant="outline"><Sparkles className="mr-2 h-4 w-4" />Find possible matches</LinkButton></div>
        </form>
      ) : <div className="flex flex-wrap items-center gap-3">
        <Link to="/login" state={{ from: { pathname: `/reports/${report.id}` } }} className="text-sm font-medium text-brand-700 hover:underline">Sign in to contact the reporter</Link>
        <LinkButton href="/matches" variant="outline"><Sparkles className="mr-2 h-4 w-4" />Find possible matches</LinkButton>
      </div>)}
      {report.status !== "open" && <p className="text-sm text-slate-500">This report is no longer open for new requests.</p>}
    </div>
  );
}
