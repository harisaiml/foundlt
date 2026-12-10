import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import CreateReport from "@/pages/CreateReport";
import { getOwnedReport } from "@/services/reports";
import type { Report } from "@/types";

export default function EditReport() {
  const { id } = useParams();
  const [report, setReport] = useState<Report | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    if (!id) {
      setError("Report ID is missing.");
      setLoading(false);
      return;
    }
    setLoading(true);
    void getOwnedReport(id).then(({ data, error: loadError }) => {
      if (!active) return;
      setReport(data);
      setError(loadError?.message ?? null);
      setLoading(false);
    });
    return () => { active = false; };
  }, [id]);

  if (loading) return <div className="mx-auto max-w-2xl px-4 py-16 text-center text-sm text-slate-500" role="status">Loading report…</div>;
  if (error || !report) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-12 text-center">
        <p className="mb-4 text-sm text-lost-700" role="alert">{error ?? "Report not found."}</p>
        <Link className="font-medium text-brand-700 hover:underline" to={id ? `/reports/${id}` : "/"}>Back to report</Link>
      </div>
    );
  }

  return <CreateReport editingReport={report} />;
}
