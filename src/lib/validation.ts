import type { NewReportInput, ReportType, NewClaimInput } from "@/types";

const MAX_TITLE = 120;
const MAX_DESCRIPTION = 1000;
const MAX_LOCATION = 200;
const MAX_MESSAGE = 500;

const ALLOWED_CATEGORIES = [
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
] as const;

export type Category = (typeof ALLOWED_CATEGORIES)[number];

export interface ValidationError {
  field: string;
  message: string;
}

export function isValidReportType(value: string): value is ReportType {
  return value === "lost" || value === "found";
}

export function isValidCategory(value: string): value is Category {
  return ALLOWED_CATEGORIES.includes(value as Category);
}

export function validateIncidentDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(year, month - 1, day);
  if (
    date.getFullYear() !== year ||
    date.getMonth() !== month - 1 ||
    date.getDate() !== day
  ) return false;

  const today = new Date();
  const todayText = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
  return value <= todayText;
}

export interface ValidateReportResult {
  valid: boolean;
  errors: ValidationError[];
  data: Partial<NewReportInput> | null;
}

export function validateReport(input: {
  report_type: string;
  title: string;
  category: string;
  description: string;
  location_text: string;
  incident_date: string;
  image_file: File | null;
}): ValidateReportResult {
  const errors: ValidationError[] = [];

  const report_type = String(input.report_type ?? "").trim();
  const title = String(input.title ?? "").trim();
  const category = String(input.category ?? "").trim();
  const description = String(input.description ?? "").trim();
  const location_text = String(input.location_text ?? "").trim();
  const incident_date = String(input.incident_date ?? "").trim();

  if (!report_type || !isValidReportType(report_type)) {
    errors.push({ field: "report_type", message: "Select whether the item was lost or found." });
  }

  if (!title) {
    errors.push({ field: "title", message: "Item title is required." });
  } else if (title.length > MAX_TITLE) {
    errors.push({ field: "title", message: `Title must be ${MAX_TITLE} characters or fewer.` });
  }

  if (!category || !isValidCategory(category)) {
    errors.push({ field: "category", message: "Select a valid category." });
  }

  if (!description) {
    errors.push({ field: "description", message: "Description is required." });
  } else if (description.length > MAX_DESCRIPTION) {
    errors.push({ field: "description", message: `Description must be ${MAX_DESCRIPTION} characters or fewer.` });
  }

  if (!location_text) {
    errors.push({ field: "location_text", message: "Approximate location is required." });
  } else if (location_text.length > MAX_LOCATION) {
    errors.push({ field: "location_text", message: `Location must be ${MAX_LOCATION} characters or fewer.` });
  }

  if (!incident_date) {
    errors.push({ field: "incident_date", message: "Date is required." });
  } else if (!validateIncidentDate(incident_date)) {
    errors.push({ field: "incident_date", message: "Enter a valid date that is not in the future." });
  }

  return {
    valid: errors.length === 0,
    errors,
    data: errors.length === 0
      ? {
          report_type: report_type as ReportType,
          title,
          category,
          description,
          location_text,
          incident_date,
          image_file: input.image_file ?? null,
        }
      : null,
  };
}

export interface ValidateClaimResult {
  valid: boolean;
  errors: ValidationError[];
  data: Partial<NewClaimInput> | null;
}

export function validateClaim(input: {
  report_id: string;
  message: string;
}): ValidateClaimResult {
  const errors: ValidationError[] = [];
  const message = String(input.message ?? "").trim();

  if (!message) {
    errors.push({ field: "message", message: "A message is required." });
  } else if (message.length > MAX_MESSAGE) {
    errors.push({ field: "message", message: `Message must be ${MAX_MESSAGE} characters or fewer.` });
  }

  return {
    valid: errors.length === 0,
    errors,
    data: errors.length === 0 ? { message } : null,
  };
}

export function validateImageFile(file: File | null): { valid: boolean; error?: string } {
  if (!file) return { valid: true };
  const allowedTypes = ["image/jpeg", "image/png", "image/webp", "image/gif"];
  const maxSize = 5 * 1024 * 1024; // 5 MB

  if (!allowedTypes.includes(file.type)) {
    return {
      valid: false,
      error: "Please upload a JPEG, PNG, WebP, or GIF image.",
    };
  }
  if (file.size > maxSize) {
    return {
      valid: false,
      error: "Image must be smaller than 5 MB.",
    };
  }
  return { valid: true };
}

export const CATEGORIES = ALLOWED_CATEGORIES;
