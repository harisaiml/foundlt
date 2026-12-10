import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useNavigate, useSearchParams, Link } from "react-router-dom";
import { ArrowLeft, Image as ImageIcon, AlertTriangle, CheckCircle } from "lucide-react";
import { createReport, getImageUrl, updateReport } from "@/services/reports";
import { validateReport, validateImageFile, CATEGORIES } from "@/lib/validation";
import type { Report, NewReportInput } from "@/types";
import { Button, LinkButton } from "@/components/ui/Button";

export default function CreateReport({ editingReport }: { editingReport?: Report }) {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const isEditing = Boolean(editingReport);

  const [form, setForm] = useState<{
    report_type: "lost" | "found";
    title: string;
    category: string;
    description: string;
    location_text: string;
    incident_date: string;
  }>({
    report_type: editingReport?.report_type ?? (searchParams.get("type") === "found" ? "found" : "lost"),
    title: editingReport?.title ?? "",
    category: editingReport?.category ?? "",
    description: editingReport?.description ?? "",
    location_text: editingReport?.location_text ?? "",
    incident_date: editingReport?.incident_date ?? "",
  });
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [removeExistingImage, setRemoveExistingImage] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [success, setSuccess] = useState<boolean>(false);
  const [savedReport, setSavedReport] = useState<Report | null>(null);
  const userChangedImage = useRef(false);

  useEffect(() => {
    let active = true;
    if (editingReport?.image_path) {
      void getImageUrl(editingReport.image_path).then(({ data }) => {
        if (active && !userChangedImage.current) setImagePreview(data);
      });
    }
    return () => { active = false; };
  }, [editingReport?.image_path]);

  useEffect(() => {
    return () => {
      if (imagePreview?.startsWith("blob:")) URL.revokeObjectURL(imagePreview);
    };
  }, [imagePreview]);

  const fields = [
    { key: "title", label: "Item title", placeholder: "e.g. Navy backpack", type: "text" },
    { key: "category", label: "Category", placeholder: "Select a category", type: "select" },
    { key: "description", label: "Description", placeholder: "Distinctive details, color, brand, condition…", type: "textarea" },
    { key: "location_text", label: "Approximate location", placeholder: "e.g. Library, 2nd floor", type: "text" },
    { key: "incident_date", label: "Date it was lost or found", type: "date" },
  ];

  function handleChange(key: string, value: string) {
    setForm((prev) => ({ ...prev, [key]: value }));
    setSubmitError(null);
  }

  function handleImageChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0] ?? null;
    if (!file) return;
    const check = validateImageFile(file);
    if (!check.valid) {
      setSubmitError(check.error ?? null);
      return;
    }
    setImageFile(file);
    userChangedImage.current = true;
    setImagePreview(URL.createObjectURL(file));
    setRemoveExistingImage(false);
    e.currentTarget.value = "";
    setSubmitError(null);
  }

  function removeImage() {
    userChangedImage.current = true;
    setImageFile(null);
    setImagePreview(null);
    setRemoveExistingImage(Boolean(editingReport?.image_path));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitError(null);

    const check = validateReport({ ...form, image_file: imageFile });
    if (!check.valid) {
      setSubmitError(check.errors[0]?.message ?? "Please fix the highlighted fields.");
      return;
    }

    setSubmitting(true);
    const input: NewReportInput = { ...form, image_file: imageFile };
    const { data, error } = isEditing && editingReport
      ? await updateReport(editingReport.id, { ...input, remove_image: removeExistingImage })
      : await createReport(input);
    setSubmitting(false);

    if (error) {
      setSubmitError(error.message || "Could not save the report. Try again.");
      return;
    }

    if (data) {
      setSavedReport(data);
      setSuccess(true);
    }
  }

  if (success && !submitting) {
    return (
      <div className="max-w-md mx-auto px-4 py-12">
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="text-center p-8 rounded-2xl border border-green-100 bg-green-50"
        >
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-green-100 mb-4">
            <CheckCircle className="h-10 w-10 text-green-600" />
          </div>
          <h3 className="text-lg font-bold text-slate-900">{isEditing ? "Report updated" : "Report submitted"}</h3>
          <p className="mt-2 text-green-700">{isEditing ? "Your changes have been saved." : "Your report has been saved and is now visible to others."}</p>
          <div className="mt-6 flex gap-3">
            <LinkButton href={savedReport ? `/reports/${savedReport.id}` : "/"} variant="outline" className="text-sm">
              {savedReport ? "View report" : "Browse reports"}
            </LinkButton>
            {!isEditing && <Button onClick={() => navigate("/create")}>Report another item</Button>}
          </div>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto px-4 py-8">
      <Link to="/" className="inline-flex items-center gap-2 text-sm text-slate-500 hover:text-brand-600 mb-6">
        <ArrowLeft className="h-4 w-4" /> Back to reports
      </Link>

      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="card p-6 sm:p-8"
      >
        <h2 className="text-xl font-bold text-slate-900 mb-2">
          {isEditing ? "Edit report" : `Report a ${form.report_type} item`}
        </h2>
        <p className="text-slate-500 mb-6">Tell us what happened so someone can match it.</p>

        {submitError && (
          <div className="mb-6 rounded-lg border border-lost-200 bg-lost-50 p-4">
            <div className="flex items-start gap-3">
              <AlertTriangle className="h-5 w-5 mt-0.5 text-lost-600 shrink-0" />
              <p className="text-sm text-lost-700">{submitError}</p>
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="flex gap-3">
            {["lost", "found"].map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => {
                  setForm((prev) => ({ ...prev, report_type: t as "lost" | "found" }));
                  setSubmitError(null);
                }}
                className={`flex-1 rounded-lg border py-3 text-sm font-medium transition-colors ${
                  form.report_type === t
                    ? t === "lost"
                      ? "border-lost-600 bg-lost-50 text-lost-700"
                      : "border-found-600 bg-found-50 text-found-700"
                    : "border-slate-200 bg-white text-slate-600 hover:border-slate-300"
                }`}
              >
                {t.charAt(0).toUpperCase() + t.slice(1)}
              </button>
            ))}
          </div>

          {fields.map((field) => {
            const input = (
              <>
                {field.key === "category" ? (
                  <select
                    value={form.category}
                    onChange={(e) => handleChange(field.key, e.target.value)}
                    className="input"
                  >
                    <option value="">Select a category</option>
                    {CATEGORIES.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                ) : field.type === "textarea" ? (
                  <textarea
                    value={form[field.key as keyof typeof form]}
                    onChange={(e) => handleChange(field.key, e.target.value)}
                    rows={3}
                    className="input"
                    placeholder={field.placeholder}
                  />
                ) : (
                  <input
                    key={field.key}
                    type={field.type}
                    value={form[field.key as keyof typeof form]}
                    onChange={(e) => handleChange(field.key, e.target.value)}
                    className="input"
                    placeholder={field.placeholder}
                  />
                )}
              </>
            );
            return (
              <div key={field.key} className="mb-4">
                <label className="label">{field.label}</label>
                {input}
              </div>
            );
          })}

          <div>
            <label className="label">Optional photo</label>
            <div className="relative flex items-center gap-3">
              <button type="button" onClick={() => document.getElementById("image-input")!.click()} className="flex items-center gap-2 rounded-lg border border-dashed border-slate-300 bg-white px-4 py-3 text-sm text-slate-600 hover:border-brand-500 hover:text-brand-600 transition-colors">
                <ImageIcon className="h-4 w-4" /> Choose image
              </button>
              <input id="image-input" type="file" accept="image/jpeg,image/png,image/webp,image/gif" className="sr-only" onChange={handleImageChange} />
            </div>
            {imagePreview && (
              <div className="mt-3 relative rounded-lg overflow-hidden border border-slate-200">
                <img src={imagePreview} alt="Preview" className="h-32 w-32 object-cover" />
                <button type="button" onClick={removeImage} className="absolute right-1 top-1 rounded-full bg-black/50 px-1.5 py-0.5 text-xs text-white hover:bg-black/70">
                  Remove
                </button>
              </div>
            )}
            <p className="mt-1 helper">Item photos only; avoid faces and identity documents. JPEG, PNG, WebP or GIF, up to 5 MB.</p>
          </div>

          <div className="pt-4 flex gap-3">
              <Button type="submit" variant="primary" disabled={submitting} loading={submitting} className="flex-1">
              {isEditing ? "Save changes" : "Publish report"}
            </Button>
            <Button type="button" variant="outline" onClick={() => navigate("/")} disabled={submitting}>
              Cancel
            </Button>
          </div>
        </form>

        <AnimatePresence>
          {success ? (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="mt-6 rounded-lg border border-green-100 bg-green-50 p-4"
            >
              <div className="flex items-start gap-3">
                <CheckCircle className="h-5 w-5 mt-0.5 text-green-600 shrink-0" />
                <p className="text-sm text-green-700">Report published successfully.</p>
              </div>
            </motion.div>
          ) : null}
        </AnimatePresence>
      </motion.div>
    </div>
  );
}
