import { parseEnvelope, type Clash } from "@/features/events/api";
import { apiGet, apiPatch, apiPost, apiPut } from "@/lib/api-client";
import type { Article, ContentKey, SiteEvent, Subscriber, SubscriberPage, SubscriberStatus } from "../types";

type Envelope<T> = { success: boolean; data: T };

export interface SubscriberQuery {
  q?: string;
  status?: SubscriberStatus | "";
  page?: number;
}

/** Query string of the subscriber list and its CSV export. */
export function subscriberQuery({ q = "", status = "", page }: SubscriberQuery): string {
  const params = new URLSearchParams();
  if (q.trim()) params.set("q", q.trim());
  if (status) params.set("status", status);
  if (page && page > 1) params.set("page", String(page));
  const s = params.toString();
  return s ? `?${s}` : "";
}

const BASE = "/api/site";

export type ArticleInput = Partial<Omit<Article, "id" | "created_at" | "updated_at">>;
export type EventInput = Partial<
  Omit<SiteEvent, "id" | "created_at" | "updated_at" | "branch_name" | "coach_name" | "organiser_name" | "crm_event_id">
> & {
  /** Alasan tetap simpan saat jadwal bentrok; dicatat di server. */
  override_reason?: string;
};

/** The saved row plus the calendar warnings (classes in the same branch). */
export type SavedSiteEvent = SiteEvent & { warnings: Clash[] };

function saveEvent(path: string, method: "POST" | "PATCH", body: EventInput) {
  return fetch(path, { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }).then((res) =>
    parseEnvelope<SavedSiteEvent>(res)
  );
}

async function remove(path: string): Promise<void> {
  const res = await fetch(path, { method: "DELETE" });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error((json as { error?: string }).error || "Gagal menghapus");
}

export const siteAdminApi = {
  content: (key: ContentKey) => apiGet<Envelope<Record<string, unknown>>>(`${BASE}/content/${key}`).then((r) => r.data),
  saveContent: (key: ContentKey, value: Record<string, unknown>) =>
    apiPut<Envelope<Record<string, unknown>>>(`${BASE}/content/${key}`, value).then((r) => r.data),

  articles: () => apiGet<Envelope<Article[]>>(`${BASE}/articles`).then((r) => r.data),
  createArticle: (body: ArticleInput) => apiPost<Envelope<Article>>(`${BASE}/articles`, body).then((r) => r.data),
  updateArticle: (id: string, body: ArticleInput) => apiPatch<Envelope<Article>>(`${BASE}/articles/${id}`, body).then((r) => r.data),
  deleteArticle: (id: string) => remove(`${BASE}/articles/${id}`),

  events: () => apiGet<Envelope<SiteEvent[]>>(`${BASE}/events`).then((r) => r.data),
  /** Simpan event; 409 bentrok jadwal menjadi EventConflictError agar form menawarkan tetap simpan. */
  createEvent: (body: EventInput) => saveEvent(`${BASE}/events`, "POST", body),
  updateEvent: (id: string, body: EventInput) => saveEvent(`${BASE}/events/${id}`, "PATCH", body),
  deleteEvent: (id: string) => remove(`${BASE}/events/${id}`),

  subscribers: (query: SubscriberQuery) => apiGet<Envelope<SubscriberPage>>(`${BASE}/newsletter${subscriberQuery(query)}`).then((r) => r.data),
  setSubscriberStatus: (id: string, status: SubscriberStatus) =>
    apiPatch<Envelope<Subscriber>>(`${BASE}/newsletter/${id}`, { status }).then((r) => r.data),
  deleteSubscriber: (id: string) => remove(`${BASE}/newsletter/${id}`),
  /** The filtered list as CSV, downloaded through the browser (the session cookie authenticates it). */
  subscriberExportUrl: (query: SubscriberQuery) => `${BASE}/newsletter/export${subscriberQuery({ ...query, page: undefined })}`,

  async upload(file: File): Promise<string> {
    const data = new FormData();
    data.append("file", file);
    const res = await fetch(`${BASE}/uploads`, { method: "POST", body: data });
    const json = (await res.json().catch(() => ({}))) as { success?: boolean; error?: string; data?: { url: string } };
    if (!res.ok || !json.success || !json.data) throw new Error(json.error || "Upload gagal");
    return json.data.url;
  },
};
