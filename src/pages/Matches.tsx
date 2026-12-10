import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft, List, Sparkles, ShieldAlert, Clock } from "lucide-react";
import { listOwnedReports, listReports } from "@/services/reports";
import {
  requestMatches,
  reviewMatch,
  confidenceBadgeClass,
  confidenceLabel,
} from "@/services/matching";
import type { MatchSuggestion, Report } from "@/types";
import { Button } from "@/components/ui/Button";

const fadeUp = {
  hidden: { opacity: 0, y: 10 },
  visible: { opacity: 1, y: 0 },
};

const itemTypeLabel = (t: string) => (t === "lost" ? "Lost" : "Found");

interface MatchResult {
  suggestion: MatchSuggestion;
  report: Pick<Report, "id" | "title" | "category" | "location_text"> | null;
}

export default function Matches() {
  const navigate = useNavigate();
  const [reports, setReports] = useState<Report[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selected, setSelected] = useState<Report | null>(null);
  const [candidateReports, setCandidateReports] = useState<Report[]>([]);
  const [matching, setMatching] = useState(false);
  const [matches, setMatches] = useState<MatchResult[] | null>(null);
  const [matchError, setMatchError] = useState<string | null>(null);
  const [aiUsed, setAiUsed] = useState(false);
  const [reviewing, setReviewing] = useState<string | null>(null);

  useEffect(() => {
    loadReports();
  }, []);

  async function loadReports() {
    setLoading(true);
    const [owned, publicResult] = await Promise.all([
      listOwnedReports({ status: "active", limit: 100 }),
      listReports({ limit: 100 }),
    ]);
    const { data, error } = owned;
    if (error) {
      setError(error.message);
    } else {
      setReports((data ?? []).filter((report) => report.status === "open"));
      setCandidateReports(publicResult.data);
    }
    setLoading(false);
  }

  function chooseReport(report: Report) {
    setSelected(report);
    setMatches(null);
    setMatchError(null);
  }

  async function requestMatchFor(report: Report) {
    setMatching(true);
    setMatchError(null);
    const { matches: suggestions, error, aiUsed } = await requestMatches(report.id);
    setMatching(false);
    setAiUsed(aiUsed);

    if (error) {
      setMatchError(error.message);
      setMatches([]);
      return;
    }

    const enriched: MatchResult[] = suggestions.map((s) => {
      const candidate = (s as MatchSuggestion & { candidate?: MatchResult["report"] }).candidate
        ?? candidateReports.find((c) => c.id === s.candidate_report_id)
        ?? null;
      return { suggestion: s, report: candidate };
    });
    setMatches(enriched);
  }

  async function submitReview(match: MatchResult, decision: "confirmed" | "rejected") {
    if (!selected || !match.suggestion.suggestion_id) return;
    setReviewing(match.suggestion.suggestion_id);
    const reviewError = await reviewMatch(selected.id, match.suggestion.suggestion_id, decision);
    if (reviewError) setMatchError(reviewError.message);
    else setMatches((current) => current?.map((item) => item === match
      ? { ...item, suggestion: { ...item.suggestion, review_status: decision } }
      : item) ?? null);
    setReviewing(null);
  }

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-12 flex items-center justify-center h-64">
        <motion.div
          animate={{ opacity: [0, 1, 0], scale: [0.95, 1, 0.95] }}
          transition={{ repeat: Infinity, duration: 1.5 }}
          className="h-8 w-8 rounded-full border-3 border-brand-200 border-t-brand-600 animate-spin"
        />
      </div>
    );
  }

  if (error) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-12">
        <div className="text-center p-8 rounded-xl border border-dashed border-slate-200 bg-slate-50">
          <p className="text-sm text-slate-500 mb-2">Unable to load reports</p>
          <p className="text-sm text-slate-700 mb-4">{error}</p>
          <Button onClick={() => window.location.reload()}>Try again</Button>
        </div>
      </div>
    );
  }

  const lost = reports.filter((r) => r.report_type === "lost");
  const found = reports.filter((r) => r.report_type === "found");

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <Link to="/" className="inline-flex items-center gap-2 text-sm text-slate-500 hover:text-brand-600 mb-6">
        <ArrowLeft className="h-4 w-4" /> Back to reports
      </Link>

      <motion.div initial="hidden" animate="visible" variants={fadeUp} className="mb-8">
        <div className="flex items-center gap-3 mb-4">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-brand-100 text-brand-600">
            <Sparkles className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-slate-900">Possible matches</h2>
            <p className="text-sm text-slate-500">
              AI-assisted suggestions to help reconnect items.
            </p>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="grid sm:grid-cols-2 gap-4">
            <ReportPicker
              title="Lost items"
              count={lost.length}
              items={lost}
              selected={selected?.id ?? null}
              onSelect={chooseReport}
              emptyText="No lost reports yet"
            />
            <ReportPicker
              title="Found items"
              count={found.length}
              items={found}
              selected={selected?.id ?? null}
              onSelect={chooseReport}
              emptyText="No found reports yet"
            />
          </div>
        </div>
      </motion.div>

      {selected && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="mt-8 rounded-xl border border-slate-200 bg-white p-6 sm:p-8 shadow-sm"
        >
          <div className="flex items-center justify-between mb-6">
            <div>
              <p className="text-sm font-medium text-slate-500">Find matches for</p>
              <h3 className="text-lg font-bold text-slate-900">{selected.title}</h3>
              <p className="text-xs text-slate-400 mt-1">
                {itemTypeLabel(selected.report_type)} report • {selected.category}
              </p>
            </div>
            <div className="flex gap-2">
              <Button
                variant="outline"
                onClick={() => navigate(`/reports/${selected.id}`)}
                disabled={matching}
              >
                View details
              </Button>
              <Button
                onClick={() => requestMatchFor(selected)}
                disabled={matching}
                loading={matching}
              >
                {matching ? "Finding matches…" : "Find possible matches"}
              </Button>
            </div>
          </div>

          {matchError && (
            <div className="mb-6 rounded-lg border border-lost-200 bg-lost-50 p-4">
              <div className="flex items-start gap-3">
                <ShieldAlert className="h-5 w-5 mt-0.5 text-lost-600 shrink-0" />
                <div>
                  <p className="text-sm text-lost-700 font-medium">
                    Matching unavailable
                  </p>
                  <p className="text-sm text-lost-600 mt-1">{matchError}</p>
                </div>
              </div>
            </div>
          )}

          <div className="space-y-3">
            {matches && matches.length > 0 ? (
              <>
                <div className="flex items-center justify-between mb-3">
                  <h4 className="text-sm font-semibold text-slate-700">
                    Possible matches
                  </h4>
                  <span className="text-xs font-medium text-slate-500">
                    {aiUsed ? "AI-powered" : "Heuristic fallback"}
                  </span>
                </div>
                {matches.map((m) => (
                  <MatchCard
                    key={m.suggestion.suggestion_id ?? m.suggestion.candidate_report_id}
                    match={m}
                    busy={reviewing === m.suggestion.suggestion_id}
                    onReview={(decision) => submitReview(m, decision)}
                  />
                ))}
              </>
            ) : matches && matches.length === 0 ? (
              <div className="mt-4 text-center py-6 rounded-lg bg-slate-50">
                <p className="text-sm text-slate-500">
                  No possible matches found for this item yet.
                </p>
              </div>
            ) : null}
          </div>
        </motion.div>
      )}
    </div>
  );
}

function ReportPicker({
  title,
  count,
  items,
  selected,
  onSelect,
  emptyText,
}: {
  title: string;
  count: number;
  items: Report[];
  selected: string | null;
  onSelect: (r: Report) => void;
  emptyText: string;
}) {
  return (
    <section>
      <h3 className="text-sm font-semibold text-slate-700 mb-3 flex items-center gap-2">
        <List className="h-4 w-4 text-slate-400" />
        {title} ({count})
      </h3>
      <div className="space-y-2">
        {items.map((r) => (
          <button
            key={r.id}
            onClick={() => onSelect(r)}
            className={`flex items-center justify-between gap-2 px-3 py-2 rounded-lg text-left text-sm transition-colors ${
              selected === r.id
                ? "bg-brand-50 text-brand-700 border border-brand-100"
                : "bg-slate-50 text-slate-600 border border-slate-100 hover:bg-slate-100"
            }`}
          >
            <div className="flex items-center gap-2">
              <Clock className="h-3 w-3 text-slate-400 shrink-0" />
              <span className="truncate">{r.title}</span>
            </div>
            <span className="text-xs text-slate-400">{r.category}</span>
          </button>
        ))}
        {items.length === 0 && <p className="text-xs text-slate-400 italic">{emptyText}</p>}
      </div>
    </section>
  );
}

function MatchCard({ match, busy, onReview }: {
  match: MatchResult;
  busy: boolean;
  onReview: (decision: "confirmed" | "rejected") => void;
}) {
  const { suggestion, report: candidate } = match;
  return (
    <motion.div
      layoutId={suggestion.candidate_report_id}
      whileHover={{ y: -2 }}
      className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm transition-all"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          {candidate ? (
            <Link to={`/reports/${candidate.id}`} className="flex flex-col gap-1">
              <h4 className="font-semibold text-slate-900">{candidate.title}</h4>
              <p className="text-xs text-slate-500">
                {candidate.category} • {candidate.location_text}
              </p>
            </Link>
          ) : (
            <div className="flex flex-col gap-1">
              <h4 className="font-semibold text-slate-900">Report</h4>
              <p className="text-xs text-slate-500">Candidate no longer available</p>
            </div>
          )}
        </div>
        <span className={confidenceBadgeClass(suggestion.confidence)}>
          {confidenceLabel(suggestion.confidence)}
        </span>
      </div>
      <div className="mt-3">
        <p className="text-sm text-slate-600">{suggestion.reason}</p>
      </div>
      <div className="mt-4 text-xs text-slate-500 flex items-center gap-1">
        <span className="font-semibold text-slate-700">⚠</span>
        Possible match — verify with the reporter before assuming ownership.
      </div>
      <div className="mt-4 flex items-center gap-2">
        {suggestion.review_status === "pending" ? (
          <>
            <Button size="sm" onClick={() => onReview("confirmed")} disabled={busy}>This may be mine</Button>
            <Button size="sm" variant="outline" onClick={() => onReview("rejected")} disabled={busy}>Not a match</Button>
            {busy && <span className="text-xs text-slate-500">Saving…</span>}
          </>
        ) : (
          <span className="text-xs font-medium text-slate-600">Your review: {suggestion.review_status}</span>
        )}
      </div>
    </motion.div>
  );
}
