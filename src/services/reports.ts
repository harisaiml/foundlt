import { supabase } from "@/lib/supabase";
import type { Report, NewReportInput } from "@/types";

const PUBLIC_REPORT_FIELDS = "id,report_type,title,category,description,location_text,incident_date,image_path,status,created_at,updated_at";

export class ReportsServiceError extends Error {
  public readonly status?: number;
  constructor(message: string, status?: number) {
    super(message);
    this.name = "ReportsServiceError";
    this.status = status;
  }
}

import { type SupabaseClient } from "@supabase/supabase-js";

function getClient(): SupabaseClient {
  if (!supabase) {
    throw new ReportsServiceError(
      "Supabase is not configured. Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.",
    );
  }
  return supabase;
}

export async function listReports({
  report_type,
  category,
  search,
  limit = 50,
}: {
  report_type?: "lost" | "found" | "all";
  category?: string;
  search?: string;
  limit?: number;
}): Promise<{ data: Report[]; error: ReportsServiceError | null }> {
  const client = getClient();
  try {
    let query = client
      .from("reports")
      .select(PUBLIC_REPORT_FIELDS)
      .order("created_at", { ascending: false })
      .limit(limit);

    if (report_type && report_type !== "all") {
      query = query.eq("report_type", report_type);
    }
    if (category) {
      query = query.eq("category", category);
    }
    if (search) {
      const safeSearch = search
        .trim()
        .slice(0, 120)
        .replace(/[^\p{L}\p{N}\s-]/gu, " ")
        .replace(/\s+/g, " ")
        .trim();
      if (safeSearch) {
        query = query.or(
          `title.ilike.%${safeSearch}%,description.ilike.%${safeSearch}%,location_text.ilike.%${safeSearch}%`,
        );
      }
    }

    const { data, error } = await query;

    if (error) throw new ReportsServiceError(error.message);
    return { data: (data as Report[]) ?? [], error: null };
  } catch (err) {
    if (err instanceof ReportsServiceError) return { data: [], error: err };
    return {
      data: [],
      error: new ReportsServiceError(
        err instanceof Error ? err.message : "Unknown error",
        err instanceof ReportsServiceError ? err.status : undefined,
      ),
    };
  }
}

export async function getReport(id: string): Promise<{
  data: Report | null;
  error: ReportsServiceError | null;
}> {
  const client = getClient();
  try {
    const { data, error } = await client
      .from("reports")
      .select(PUBLIC_REPORT_FIELDS)
      .eq("id", id)
      .single();

    if (error) throw new ReportsServiceError(error.message);
    return { data: (data as Report) ?? null, error: null };
  } catch (err) {
    if (err instanceof ReportsServiceError) return { data: null, error: err };
    return {
      data: null,
      error: new ReportsServiceError(
        err instanceof Error ? err.message : "Unknown error",
        err instanceof ReportsServiceError ? err.status : undefined,
      ),
    };
  }
}

export async function createReport(input: NewReportInput): Promise<{
  data: Report | null;
  error: ReportsServiceError | null;
}> {
  const client = getClient();
  try {
    const { data: authData, error: authError } = await client.auth.getUser();
    if (authError) throw new ReportsServiceError(authError.message);
    if (!authData.user) throw new ReportsServiceError("Sign in before publishing a report.", 401);
    const userId = authData.user.id;

    let image_path: string | null = null;

    if (input.image_file) {
      const extensionByType: Record<string, string> = {
        "image/jpeg": "jpg",
        "image/png": "png",
        "image/webp": "webp",
        "image/gif": "gif",
      };
      const fileName = `${userId}/${crypto.randomUUID()}.${extensionByType[input.image_file.type] ?? "img"}`;
      const { data: uploadData, error: uploadError } = await client.storage
        .from("report-images")
        .upload(fileName, input.image_file, {
          cacheControl: "3600",
          upsert: false,
        });

      if (uploadError) {
        throw new ReportsServiceError(
          uploadError.message,
          typeof uploadError.status === "number" ? uploadError.status : 500,
        );
      }
      image_path = uploadData.path;
    }

    const { data, error } = await client
      .from("reports")
      .insert([
        {
          report_type: input.report_type,
          title: input.title,
          category: input.category,
          description: input.description,
          location_text: input.location_text,
          incident_date: input.incident_date,
          image_path,
          status: "open",
          user_id: userId,
        },
      ])
      .select(PUBLIC_REPORT_FIELDS)
      .single();

    if (error) throw new ReportsServiceError(error.message);

    return { data: (data as Report) ?? null, error: null };
  } catch (err) {
    if (err instanceof ReportsServiceError) return { data: null, error: err };
    return {
      data: null,
      error: new ReportsServiceError(
        err instanceof Error ? err.message : "Unknown error",
        err instanceof ReportsServiceError ? err.status : undefined,
      ),
    };
  }
}

export async function getImageUrl(path: string): Promise<{
  data: string | null;
  error: ReportsServiceError | null;
}> {
  const client = getClient();
  try {
    const { data } = client.storage.from("report-images").getPublicUrl(path);
    return { data: data.publicUrl, error: null };
  } catch (err) {
    return {
      data: null,
      error: new ReportsServiceError(err instanceof Error ? err.message : "Unknown error"),
    };
  }
}
