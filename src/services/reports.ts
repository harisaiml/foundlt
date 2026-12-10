import { supabase } from "@/lib/supabase";
import type { Report, NewReportInput } from "@/types";
import { validateImageFile, validateReport } from "@/lib/validation";
import { type SupabaseClient } from "@supabase/supabase-js";

const PUBLIC_REPORT_FIELDS = "id,report_type,title,category,description,location_text,incident_date,image_path,status,created_at,updated_at";

export class ReportsServiceError extends Error {
  public readonly status?: number;
  constructor(message: string, status?: number) {
    super(message);
    this.name = "ReportsServiceError";
    this.status = status;
  }
}

export interface UpdateReportInput extends NewReportInput {
  remove_image: boolean;
}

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
  location,
  date_from,
  date_to,
  sort = "newest",
  limit = 50,
  offset = 0,
}: {
  report_type?: "lost" | "found" | "all";
  category?: string;
  search?: string;
  location?: string;
  date_from?: string;
  date_to?: string;
  sort?: "newest" | "oldest";
  limit?: number;
  offset?: number;
}): Promise<{ data: Report[]; count: number; error: ReportsServiceError | null }> {
  const client = getClient();
  try {
    let query = client
      .from("reports")
      .select(PUBLIC_REPORT_FIELDS, { count: "exact" })
      .order("created_at", { ascending: sort === "oldest" })
      .range(offset, offset + limit - 1);

    if (report_type && report_type !== "all") {
      query = query.eq("report_type", report_type);
    }
    if (category) {
      query = query.eq("category", category);
    }
    if (date_from) query = query.gte("incident_date", date_from);
    if (date_to) query = query.lte("incident_date", date_to);

    const safeLocation = location?.trim().slice(0, 120).replace(/[^\p{L}\p{N}\s-]/gu, " ").replace(/\s+/g, " ").trim();
    if (safeLocation) query = query.ilike("location_text", `%${safeLocation}%`);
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

    const { data, error, count } = await query;

    if (error) throw new ReportsServiceError(error.message);
    return { data: (data as Report[]) ?? [], count: count ?? data?.length ?? 0, error: null };
  } catch (err) {
    if (err instanceof ReportsServiceError) return { data: [], count: 0, error: err };
    return {
      data: [],
      count: 0,
      error: new ReportsServiceError(
        err instanceof Error ? err.message : "Unknown error",
        err instanceof ReportsServiceError ? err.status : undefined,
      ),
    };
  }
}

export async function listOwnedReports({
  report_type,
  status,
  limit = 20,
  offset = 0,
}: { report_type?: "lost" | "found"; status?: "active" | "closed"; limit?: number; offset?: number } = {}): Promise<{
  data: Report[];
  count: number;
  error: ReportsServiceError | null;
}> {
  const client = getClient();
  try {
    const { data: authData, error: authError } = await client.auth.getUser();
    if (authError) throw new ReportsServiceError(authError.message);
    if (!authData.user) throw new ReportsServiceError("Sign in to view your reports.", 401);
    let query = client
      .from("reports")
      .select(PUBLIC_REPORT_FIELDS, { count: "exact" })
      .eq("user_id", authData.user.id)
      .order("created_at", { ascending: false })
      .range(offset, offset + limit - 1);
    if (report_type) query = query.eq("report_type", report_type);
    if (status === "active") query = query.neq("status", "closed");
    else if (status === "closed") query = query.eq("status", "closed");
    const { data, error, count } = await query;
    if (error) throw new ReportsServiceError(error.message);
    return { data: (data as Report[]) ?? [], count: count ?? data?.length ?? 0, error: null };
  } catch (err) {
    return {
      data: [],
      count: 0,
      error: err instanceof ReportsServiceError ? err : new ReportsServiceError(err instanceof Error ? err.message : "Could not load your reports."),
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

export async function getOwnedReport(id: string): Promise<{
  data: Report | null;
  error: ReportsServiceError | null;
}> {
  const client = getClient();
  try {
    const { data: authData, error: authError } = await client.auth.getUser();
    if (authError) throw new ReportsServiceError(authError.message);
    if (!authData.user) throw new ReportsServiceError("Sign in to manage this report.", 401);

    const { data, error } = await client
      .from("reports")
      .select(PUBLIC_REPORT_FIELDS)
      .eq("id", id)
      .eq("user_id", authData.user.id)
      .maybeSingle();
    if (error) throw new ReportsServiceError(error.message);
    if (!data) throw new ReportsServiceError("You do not own this report.", 404);
    return { data: data as Report, error: null };
  } catch (err) {
    return { data: null, error: err instanceof ReportsServiceError ? err : new ReportsServiceError(err instanceof Error ? err.message : "Could not load your report.") };
  }
}

export async function isReportOwner(id: string): Promise<boolean> {
  const { data, error } = await getOwnedReport(id);
  return Boolean(data && !error);
}

export async function createReport(input: NewReportInput): Promise<{
  data: Report | null;
  error: ReportsServiceError | null;
}> {
  const client = getClient();
  let uploadedImagePath: string | null = null;
  try {
    const { data: authData, error: authError } = await client.auth.getUser();
    if (authError) throw new ReportsServiceError(authError.message);
    if (!authData.user) throw new ReportsServiceError("Sign in before publishing a report.", 401);
    const userId = authData.user.id;

    const validation = validateReport(input);
    if (!validation.valid) throw new ReportsServiceError(validation.errors[0]?.message ?? "Check the report fields.");

    const imageCheck = validateImageFile(input.image_file);
    if (!imageCheck.valid) throw new ReportsServiceError(imageCheck.error ?? "Invalid image file.");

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
      uploadedImagePath = image_path;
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
    if (uploadedImagePath) {
      await client.storage.from("report-images").remove([uploadedImagePath]).catch(() => undefined);
    }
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

export async function updateReport(id: string, input: UpdateReportInput): Promise<{
  data: Report | null;
  error: ReportsServiceError | null;
}> {
  const client = getClient();
  let uploadedImagePath: string | null = null;
  try {
    const { data: authData, error: authError } = await client.auth.getUser();
    if (authError) throw new ReportsServiceError(authError.message);
    if (!authData.user) throw new ReportsServiceError("Sign in before editing a report.", 401);
    const userId = authData.user.id;

    const validation = validateReport(input);
    if (!validation.valid) throw new ReportsServiceError(validation.errors[0]?.message ?? "Check the report fields.");
    const imageCheck = validateImageFile(input.image_file);
    if (!imageCheck.valid) throw new ReportsServiceError(imageCheck.error ?? "Invalid image file.");

    const { data: current, error: currentError } = await client
      .from("reports")
      .select("image_path")
      .eq("id", id)
      .eq("user_id", userId)
      .single();
    if (currentError) throw new ReportsServiceError(currentError.message);

    let nextImagePath = current.image_path as string | null;
    if (input.image_file) {
      const extensionByType: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "image/gif": "gif" };
      const fileName = `${userId}/${crypto.randomUUID()}.${extensionByType[input.image_file.type] ?? "img"}`;
      const { data: upload, error: uploadError } = await client.storage.from("report-images").upload(fileName, input.image_file, { cacheControl: "3600", upsert: false });
      if (uploadError) throw new ReportsServiceError(uploadError.message);
      nextImagePath = upload.path;
      uploadedImagePath = upload.path;
    } else if (input.remove_image) {
      nextImagePath = null;
    }

    const { data, error } = await client
      .from("reports")
      .update({
        report_type: input.report_type,
        title: input.title.trim(),
        category: input.category.trim(),
        description: input.description.trim(),
        location_text: input.location_text.trim(),
        incident_date: input.incident_date,
        image_path: nextImagePath,
        updated_at: new Date().toISOString(),
      })
      .eq("id", id)
      .eq("user_id", userId)
      .select(PUBLIC_REPORT_FIELDS)
      .single();
    if (error) throw new ReportsServiceError(error.message);

    if (current.image_path && current.image_path !== nextImagePath) {
      await client.storage.from("report-images").remove([current.image_path]);
    }
    return { data: data as Report, error: null };
  } catch (err) {
    if (uploadedImagePath) await client.storage.from("report-images").remove([uploadedImagePath]).catch(() => undefined);
    return { data: null, error: err instanceof ReportsServiceError ? err : new ReportsServiceError(err instanceof Error ? err.message : "Could not update the report.") };
  }
}

export async function setReportStatus(id: string, status: "open" | "closed"): Promise<ReportsServiceError | null> {
  const client = getClient();
  try {
    const { data: authData, error: authError } = await client.auth.getUser();
    if (authError) throw new ReportsServiceError(authError.message);
    if (!authData.user) throw new ReportsServiceError("Sign in before changing report status.", 401);
    const { error } = await client
      .from("reports")
      .update({ status, updated_at: new Date().toISOString() })
      .eq("id", id)
      .eq("user_id", authData.user.id)
      .select("id")
      .single();
    if (error) throw new ReportsServiceError(error.message);
    return null;
  } catch (err) {
    return err instanceof ReportsServiceError ? err : new ReportsServiceError(err instanceof Error ? err.message : "Could not change the report status.");
  }
}

export async function deleteReport(id: string): Promise<ReportsServiceError | null> {
  const client = getClient();
  try {
    const { data: authData, error: authError } = await client.auth.getUser();
    if (authError) throw new ReportsServiceError(authError.message);
    if (!authData.user) throw new ReportsServiceError("Sign in before deleting a report.", 401);
    const { data: current, error: currentError } = await client
      .from("reports")
      .select("image_path")
      .eq("id", id)
      .eq("user_id", authData.user.id)
      .single();
    if (currentError) throw new ReportsServiceError(currentError.message);
    const { error } = await client.from("reports").delete().eq("id", id).eq("user_id", authData.user.id).select("id").single();
    if (error) throw new ReportsServiceError(error.message);
    if (current.image_path) {
      const { error: imageError } = await client.storage.from("report-images").remove([current.image_path]);
      if (imageError) throw new ReportsServiceError("The report was deleted, but its photo could not be removed.");
    }
    return null;
  } catch (err) {
    return err instanceof ReportsServiceError ? err : new ReportsServiceError(err instanceof Error ? err.message : "Could not delete the report.");
  }
}

export async function getImageUrl(path: string): Promise<{
  data: string | null;
  error: ReportsServiceError | null;
}> {
  const client = getClient();
  try {
    const { data, error } = await client.storage.from("report-images").createSignedUrl(path, 3600);
    if (error) throw new ReportsServiceError(error.message);
    return { data: data.signedUrl, error: null };
  } catch (err) {
    return {
      data: null,
      error: new ReportsServiceError(err instanceof Error ? err.message : "Unknown error"),
    };
  }
}
