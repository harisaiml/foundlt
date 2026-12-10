import { useState, useEffect, useRef } from "react";
import { useSearchParams } from "react-router-dom";
import { motion } from "framer-motion";
import { Search, Plus, MessageSquare, MapPin, Clock } from "lucide-react";
import { listReports } from "@/services/reports";
import type { Report } from "@/types";
import { Button } from "@/components/ui/Button";
import { Link } from "react-router-dom";
import { Hero } from "@/components/layout/Hero";

const ITEM_CATEGORIES = [
  "Bag",
  "Keys",
  "Wallet",
  "Phone",
  "Laptop",
  "Headphones",
  "Watch",
  "Jewelry",
  "Clothing",
  "ID / Documents",
  "Book",
  "Bicycle",
  "Other",
];
const PAGE_SIZE = 12;

const itemIcon: Record<string, React.ReactNode> = {
  Bag: <span className="text-sm">👜</span>,
  Keys: <span className="text-sm">🔑</span>,
  Wallet: <span className="text-sm">👛</span>,
  Phone: <span className="text-sm">📱</span>,
  Laptop: <span className="text-sm">💻</span>,
  Headphones: <span className="text-sm">🎧</span>,
  Watch: <span className="text-sm">⌚</span>,
  Jewelry: <span className="text-sm">💍</span>,
  Clothing: <span className="text-sm">👕</span>,
  "ID / Documents": <span className="text-sm">🪪</span>,
  Book: <span className="text-sm">📖</span>,
  Bicycle: <span className="text-sm">🚲</span>,
  Other: <span className="text-sm">📦</span>,
};

export default function Home() {
  const [reports, setReports] = useState<Report[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filterType, setFilterType] = useState<"all" | "lost" | "found">("all");
  const [filterCategory, setFilterCategory] = useState<string>("all");
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [locationFilter, setLocationFilter] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [sort, setSort] = useState<"newest" | "oldest">("newest");
  const [page, setPage] = useState(0);
  const [reportCount, setReportCount] = useState(0);
  const [searchParams, setSearchParams] = useSearchParams();
  const searchInputRef = useRef<HTMLInputElement>(null);
  const requestVersion = useRef(0);

  useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedSearch(search), 300);
    return () => window.clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    void loadReports();
    return () => {
      requestVersion.current += 1;
    };
  }, [filterType, filterCategory, debouncedSearch, locationFilter, dateFrom, dateTo, sort, page]);

  useEffect(() => {
    if (searchParams.get("focus") !== "search") return;
    searchInputRef.current?.focus();
    const nextParams = new URLSearchParams(searchParams);
    nextParams.delete("focus");
    setSearchParams(nextParams, { replace: true });
  }, [searchParams, setSearchParams]);

  async function loadReports() {
    const currentRequest = ++requestVersion.current;
    setLoading(true);
    setError(null);
    try {
      const { data, count, error } = await listReports({
        report_type: filterType === "all" ? undefined : filterType,
        category: filterCategory === "all" ? undefined : filterCategory,
        search: debouncedSearch || undefined,
        location: locationFilter || undefined,
        date_from: dateFrom || undefined,
        date_to: dateTo || undefined,
        sort,
        limit: PAGE_SIZE,
        offset: page * PAGE_SIZE,
      });
      if (currentRequest !== requestVersion.current) return;
      if (error) {
        setError(error.message);
      } else {
        setReports(data);
        setReportCount(count);
        if (page > 0 && data.length === 0 && count <= page * PAGE_SIZE) {
          setPage(Math.max(0, Math.ceil(count / PAGE_SIZE) - 1));
        }
      }
    } catch (err) {
      if (currentRequest === requestVersion.current) {
        setError(err instanceof Error ? err.message : "Unable to load reports.");
      }
    } finally {
      if (currentRequest === requestVersion.current) setLoading(false);
    }
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <Hero />
      <HomeHeader />
      <FiltersBar
        filterType={filterType}
        filterCategory={filterCategory}
        search={search}
        location={locationFilter}
        dateFrom={dateFrom}
        dateTo={dateTo}
        sort={sort}
        searchInputRef={searchInputRef}
        onTypeChange={(value) => { setFilterType(value); setPage(0); }}
        onCategoryChange={(value) => { setFilterCategory(value); setPage(0); }}
        onSearchChange={(value) => { setSearch(value); setPage(0); }}
        onLocationChange={(value) => { setLocationFilter(value); setPage(0); }}
        onDateFromChange={(value) => { setDateFrom(value); setPage(0); }}
        onDateToChange={(value) => { setDateTo(value); setPage(0); }}
        onSortChange={(value) => { setSort(value); setPage(0); }}
      />
      <div className="mt-8">
        {error ? (
          <div className="text-center p-8 rounded-xl border border-dashed border-slate-200 bg-slate-50" role="alert">
            <p className="text-sm text-slate-500 mb-2">Unable to load reports</p>
            <p className="text-sm text-slate-700 mb-4">{error}</p>
            <Button onClick={() => void loadReports()}>Try again</Button>
          </div>
        ) : loading ? (
          <div className="flex h-48 items-center justify-center text-sm text-slate-500" role="status">Loading reports…</div>
        ) : <ReportsList reports={reports} />}
      </div>
      {!error && reportCount > PAGE_SIZE && (
        <div className="mt-6 flex items-center justify-between gap-4" aria-label="Report pages">
          <Button type="button" variant="outline" disabled={page === 0 || loading} onClick={() => setPage((current) => Math.max(0, current - 1))}>Previous</Button>
          <p className="text-sm text-slate-500">{page * PAGE_SIZE + 1}–{Math.min(page * PAGE_SIZE + reports.length, reportCount)} of {reportCount}</p>
          <Button type="button" variant="outline" disabled={(page + 1) * PAGE_SIZE >= reportCount || loading} onClick={() => setPage((current) => current + 1)}>Next</Button>
        </div>
      )}
      <CreateShortcuts />
    </div>
  );
}

function HomeHeader() {
  return (
    <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-8">
      <div>
        <h2 className="text-2xl font-bold text-slate-900">Recent reports</h2>
        <p className="text-slate-500">Browse lost and found items reported nearby.</p>
      </div>
    </div>
  );
}

function FiltersBar({
  filterType,
  filterCategory,
  search,
  location,
  dateFrom,
  dateTo,
  sort,
  searchInputRef,
  onTypeChange,
  onCategoryChange,
  onSearchChange,
  onLocationChange,
  onDateFromChange,
  onDateToChange,
  onSortChange,
}: {
  filterType: "all" | "lost" | "found";
  filterCategory: string;
  search: string;
  location: string;
  dateFrom: string;
  dateTo: string;
  sort: "newest" | "oldest";
  searchInputRef: React.RefObject<HTMLInputElement | null>;
  onTypeChange: (v: "all" | "lost" | "found") => void;
  onCategoryChange: (v: string) => void;
  onSearchChange: (v: string) => void;
  onLocationChange: (v: string) => void;
  onDateFromChange: (v: string) => void;
  onDateToChange: (v: string) => void;
  onSortChange: (v: "newest" | "oldest") => void;
}) {
  return (
    <div className="flex flex-wrap gap-3 md:flex-nowrap md:overflow-x-auto md:pb-2 md:scrollbar-hide">
      <button
        onClick={() => onTypeChange("all")}
        className={`px-3 py-1.5 rounded-full text-sm font-medium transition-colors ${
          filterType === "all"
            ? "bg-brand-600 text-white"
            : "bg-slate-100 text-slate-600 hover:bg-slate-200"
        }`}
      >
        All
      </button>
      <button
        onClick={() => onTypeChange("lost")}
        className={`px-3 py-1.5 rounded-full text-sm font-medium transition-colors ${
          filterType === "lost"
            ? "bg-lost-100 text-lost-700"
            : "bg-slate-100 text-slate-600 hover:bg-slate-200"
        }`}
      >
        Lost
      </button>
      <button
        onClick={() => onTypeChange("found")}
        className={`px-3 py-1.5 rounded-full text-sm font-medium transition-colors ${
          filterType === "found"
            ? "bg-found-100 text-found-700"
            : "bg-slate-100 text-slate-600 hover:bg-slate-200"
        }`}
      >
        Found
      </button>

      <div className="flex items-center gap-2">
        <label className="hidden sm:block text-xs font-medium text-slate-500 uppercase tracking-wider">Category</label>
        <select
          value={filterCategory}
          onChange={(e) => onCategoryChange(e.target.value)}
          className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-brand-500"
        >
          <option value="all">All categories</option>
          {ITEM_CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
      </div>

      <input aria-label="Filter by location" value={location} onChange={(event) => onLocationChange(event.target.value)} placeholder="Location" className="rounded-lg border border-slate-200 px-3 py-1.5 text-sm" />
      <label className="flex items-center gap-2 text-xs text-slate-500">From<input aria-label="Date from" type="date" value={dateFrom} onChange={(event) => onDateFromChange(event.target.value)} className="rounded-lg border border-slate-200 px-2 py-1.5 text-sm text-slate-700" /></label>
      <label className="flex items-center gap-2 text-xs text-slate-500">To<input aria-label="Date to" type="date" value={dateTo} onChange={(event) => onDateToChange(event.target.value)} className="rounded-lg border border-slate-200 px-2 py-1.5 text-sm text-slate-700" /></label>
      <select aria-label="Sort reports" value={sort} onChange={(event) => onSortChange(event.target.value as "newest" | "oldest")} className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm text-slate-700">
        <option value="newest">Newest first</option>
        <option value="oldest">Oldest first</option>
      </select>

      <div className="relative flex-1 min-w-[200px]">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
        <input
          id="report-search"
          ref={searchInputRef}
          type="text"
          placeholder="Search title, description, location…"
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
          className="w-full rounded-lg border border-slate-200 bg-white pl-9 pr-3 py-1.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-brand-500"
        />
      </div>
    </div>
  );
}

function ReportsList({ reports }: { reports: Report[] }) {
  if (reports.length === 0) {
    return (
      <div className="text-center py-16">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-slate-100 text-slate-400 mb-4">
          <Search className="h-8 w-8" />
        </div>
        <h3 className="text-lg font-semibold text-slate-900">No reports found</h3>
        <p className="text-slate-500 mt-1">Try adjusting your filters or search.</p>
      </div>
    );
  }

  return (
    <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
      {reports.map((report) => (
        <ReportCard key={report.id} report={report} />
      ))}
    </div>
  );
}

function ReportCard({ report }: { report: Report }) {
  const isLost = report.report_type === "lost";
  const badge = isLost ? (
    <span className="badge-lost">Lost</span>
  ) : (
    <span className="badge-found">Found</span>
  );

  return (
    <Link to={`/reports/${report.id}`}>
      <motion.div
        whileHover={{ y: -4 }}
        className="group card p-4 hover:shadow-md transition-all"
      >
        <div className="flex flex-col gap-3">
          <div className="flex items-center justify-between gap-2">
            <span className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
              {itemIcon[report.category] ?? itemIcon.Other}
              {report.category}
            </span>
            {badge}
          </div>
          <h3 className="font-semibold text-slate-900 line-clamp-1">{report.title}</h3>
          <p className="text-sm text-slate-500 line-clamp-2">{report.description}</p>
          <div className="mt-3 flex items-center gap-2 text-xs text-slate-500">
            <MapPin className="h-3 w-3" /> {report.location_text}
            <span className="mx-1">·</span>
            <Clock className="h-3 w-3" />{" "}
            {new Date(report.incident_date).toLocaleDateString(undefined, {
              month: "short",
              day: "numeric",
            })}
          </div>
          <div className="mt-4 flex items-center justify-between text-xs text-slate-400">
            <span>Open</span>
            <MessageSquare className="h-3 w-3" />
          </div>
        </div>
      </motion.div>
    </Link>
  );
}

function CreateShortcuts() {
  return (
    <section className="mt-16 rounded-2xl bg-brand-900 p-8 sm:p-12 text-center text-white">
      <h2 className="text-2xl font-bold mb-4">Have something to report?</h2>
      <p className="text-brand-100 mb-8 max-w-xl mx-auto">Add a lost or found report with an optional photo. It takes under a minute.</p>
      <div className="flex flex-col sm:flex-row gap-4 justify-center">
        <Link to="/create?type=lost">
          <button className="flex items-center justify-center gap-2 px-6 py-3 text-lg font-semibold bg-white text-lost-700 rounded-xl hover:bg-brand-200 transition-all">
            <Plus className="h-5 w-5" /> Report a lost item
          </button>
        </Link>
        <Link to="/create?type=found">
          <button className="flex items-center justify-center gap-2 px-6 py-3 text-lg font-semibold border border-white/20 bg-white/10 text-white hover:bg-white/20 rounded-xl transition-all">
            <Plus className="h-5 w-5" /> Report a found item
          </button>
        </Link>
      </div>
    </section>
  );
}
