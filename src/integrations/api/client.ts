/** First-party client for the BevOry Node.js/Prisma/MySQL API. */

import { parseFilterScalar } from "./filterParser";
import { browserStorage } from "../../lib/browserStorage";

export type User = {
  id: string;
  email: string | null;
  phone: string | null;
  user_metadata: Record<string, any>;
  created_at: string;
};

export type Session = {
  access_token: string;
  token_type: string;
  expires_in: number;
  expires_at: number;
  refresh_token: string;
  user: User;
};

export const CURRENT_POLICY_VERSION = "2026-09-23";

export type PolicyAcceptanceInput = {
  accepted: true;
  termsVersion: typeof CURRENT_POLICY_VERSION;
  privacyVersion: typeof CURRENT_POLICY_VERSION;
};

export const currentPolicyAcceptance = (): PolicyAcceptanceInput => ({
  accepted: true,
  termsVersion: CURRENT_POLICY_VERSION,
  privacyVersion: CURRENT_POLICY_VERSION,
});

type ApiError = { message: string; status?: number };
type ApiResult<T = unknown> = { data: T | null; error: ApiError | null; count?: number | null };
type Filter = { column?: string; operator: string; value?: unknown; filters?: Filter[] };

const API_URL = import.meta.env.VITE_API_URL || "/api";
const SESSION_KEY = "bevory-session";
const listeners = new Set<(event: string, session: Session | null) => void>();

let currentSession: Session | null = null;
const uploadedPublicUrls = new Map<string, string>();
try {
  currentSession = JSON.parse(browserStorage.get(SESSION_KEY) || "null") as Session | null;
} catch {
  browserStorage.remove(SESSION_KEY);
}

const setSession = (session: Session | null, event: string) => {
  currentSession = session;
  if (session) browserStorage.set(SESSION_KEY, JSON.stringify(session));
  else browserStorage.remove(SESSION_KEY);
  listeners.forEach((listener) => listener(event, session));
};

const request = async <T>(path: string, init: RequestInit = {}, anonymous = false): Promise<ApiResult<T>> => {
  const isRead = !init.method || init.method === "GET" || (path === "/query" && String(init.body).includes('"operation":"select"'));
  const attempts = isRead ? 2 : 1;
  for (let attempt = 0; attempt < attempts; attempt += 1) try {
    const headers = new Headers(init.headers);
    if (!(init.body instanceof FormData)) headers.set("Content-Type", "application/json");
    if (!anonymous && currentSession?.access_token) headers.set("Authorization", `Bearer ${currentSession.access_token}`);
    const response = await fetch(`${API_URL}${path}`, { ...init, headers });
    const body = await response.json().catch(() => ({}));
    if (!response.ok) {
      const message = body?.error?.message || body?.error || `Request failed (${response.status})`;
      if (isRead && attempt === 0 && (response.status === 429 || response.status >= 500)) {
        await new Promise((resolve) => setTimeout(resolve, 250));
        continue;
      }
      return { data: body?.data ?? null, error: { message, status: response.status }, count: body?.count ?? null };
    }
    return body as ApiResult<T>;
  } catch (error) {
    if (isRead && attempt === 0) {
      await new Promise((resolve) => setTimeout(resolve, 250));
      continue;
    }
    return { data: null, error: { message: error instanceof Error ? error.message : "Network request failed" } };
  }
  return { data: null, error: { message: "Network request failed" } };
};

class QueryBuilder implements PromiseLike<ApiResult<any>> {
  private operation: "select" | "insert" | "update" | "delete" | "upsert" = "select";
  private values: unknown;
  private filters: Filter[] = [];
  private orders: Array<{ column: string; ascending?: boolean }> = [];
  private limitValue?: number;
  private rangeValue?: [number, number];
  private selectValue = "*";
  private countValue?: "exact";
  private headValue = false;
  private onConflict?: string;
  private singleMode: "none" | "single" | "maybeSingle" = "none";

  constructor(private readonly table: string) {}

  select(columns = "*", options?: { count?: "exact"; head?: boolean }) {
    this.selectValue = columns;
    this.countValue = options?.count;
    this.headValue = options?.head ?? false;
    return this;
  }

  insert(values: unknown) { this.operation = "insert"; this.values = values; return this; }
  update(values: unknown) { this.operation = "update"; this.values = values; return this; }
  delete() { this.operation = "delete"; return this; }
  upsert(values: unknown, options?: { onConflict?: string; ignoreDuplicates?: boolean }) {
    this.operation = "upsert";
    this.values = values;
    this.onConflict = options?.onConflict;
    return this;
  }

  eq(column: string, value: unknown) { this.filters.push({ column, operator: "eq", value }); return this; }
  neq(column: string, value: unknown) { this.filters.push({ column, operator: "neq", value }); return this; }
  gt(column: string, value: unknown) { this.filters.push({ column, operator: "gt", value }); return this; }
  gte(column: string, value: unknown) { this.filters.push({ column, operator: "gte", value }); return this; }
  lt(column: string, value: unknown) { this.filters.push({ column, operator: "lt", value }); return this; }
  lte(column: string, value: unknown) { this.filters.push({ column, operator: "lte", value }); return this; }
  is(column: string, value: unknown) { this.filters.push({ column, operator: "is", value }); return this; }
  in(column: string, value: unknown[]) { this.filters.push({ column, operator: "in", value }); return this; }
  ilike(column: string, value: string) { this.filters.push({ column, operator: "ilike", value }); return this; }
  contains(column: string, value: unknown[]) { this.filters.push({ column, operator: "contains", value }); return this; }
  not(column: string, operator: string, value: unknown) {
    this.filters.push({ column, operator: operator === "is" ? "neq" : "neq", value });
    return this;
  }

  or(expression: string) {
    const filters = expression.split(",").map((part) => {
      const [column, operator, ...rest] = part.split(".");
      return { column, operator, value: parseFilterScalar(rest.join(".")) };
    });
    this.filters.push({ operator: "or", filters });
    return this;
  }

  order(column: string, options?: { ascending?: boolean }) {
    this.orders.push({ column, ascending: options?.ascending ?? true });
    return this;
  }

  limit(value: number) { this.limitValue = value; return this; }
  range(from: number, to: number) { this.rangeValue = [from, to]; return this; }
  single() { this.singleMode = "single"; return this.execute(); }
  maybeSingle() { this.singleMode = "maybeSingle"; return this.execute(); }

  private async execute(): Promise<ApiResult<any>> {
    const result = await request<any>("/query", {
      method: "POST",
      body: JSON.stringify({
        table: this.table,
        operation: this.operation,
        values: this.values,
        filters: this.filters,
        orders: this.orders,
        limit: this.limitValue,
        range: this.rangeValue,
        select: this.selectValue,
        count: this.countValue,
        head: this.headValue,
        onConflict: this.onConflict,
      }),
    });
    if (this.singleMode !== "none" && Array.isArray(result.data)) {
      if (result.data.length === 1) return { ...result, data: result.data[0] };
      if (result.data.length === 0 && this.singleMode === "maybeSingle") return { ...result, data: null };
      return { ...result, data: null, error: { message: "Expected a single row" } };
    }
    return result;
  }

  then<TResult1 = ApiResult<any>, TResult2 = never>(
    onfulfilled?: ((value: ApiResult<any>) => TResult1 | PromiseLike<TResult1>) | null,
    onrejected?: ((reason: unknown) => TResult2 | PromiseLike<TResult2>) | null,
  ): PromiseLike<TResult1 | TResult2> {
    return this.execute().then(onfulfilled, onrejected);
  }
}

const auth = {
  onAuthStateChange(callback: (event: string, session: Session | null) => void) {
    listeners.add(callback);
    return { data: { subscription: { unsubscribe: () => listeners.delete(callback) } } };
  },

  async getSession() {
    const oauthToken = new URLSearchParams(window.location.hash.slice(1)).get("bevory_oauth");
    if (oauthToken) {
      window.history.replaceState({}, document.title, `${window.location.pathname}${window.location.search}`);
      currentSession = {
        access_token: oauthToken,
        token_type: "bearer",
        expires_in: 604800,
        expires_at: Math.floor(Date.now() / 1000) + 604800,
        refresh_token: "",
        user: { id: "", email: null, phone: null, user_metadata: {}, created_at: "" },
      };
      const result = await request<{ user: User }>("/auth/me");
      if (result.data?.user) {
        const session = { ...currentSession, user: result.data.user };
        setSession(session, "SIGNED_IN");
      } else {
        setSession(null, "SIGNED_OUT");
      }
    }
    if (!currentSession) return { data: { session: null }, error: null };
    const result = await request<{ user: User }>("/auth/me");
    if (result.error || !result.data?.user) {
      setSession(null, "SIGNED_OUT");
      return { data: { session: null }, error: result.error };
    }
    currentSession = { ...currentSession, user: result.data.user };
    return { data: { session: currentSession }, error: null };
  },

  async getUser(token?: string) {
    const previous = currentSession;
    if (token && previous) currentSession = { ...previous, access_token: token };
    const result = await request<{ user: User }>("/auth/me");
    currentSession = previous;
    return result;
  },

  async signInWithPassword(input: { email: string; password: string }) {
    const result = await request<{ user: User; session: Session }>("/auth/signin", {
      method: "POST",
      body: JSON.stringify(input),
    });
    if (result.data?.session) setSession(result.data.session, "SIGNED_IN");
    return result;
  },

  async signUp(input: {
    email?: string;
    phone?: string;
    password?: string;
    options?: { data?: Record<string, unknown>; emailRedirectTo?: string; policyAcceptance?: PolicyAcceptanceInput };
  }) {
    const result = await request<{ user: User; session: Session | null }>("/auth/signup", {
      method: "POST",
      body: JSON.stringify({
        email: input.email,
        phone: input.phone,
        password: input.password,
        data: input.options?.data,
        policyAcceptance: input.options?.policyAcceptance,
      }),
    });
    if (result.data?.session) setSession(result.data.session, "SIGNED_IN");
    return result;
  },

  async signInWithOAuth(input?: {
    provider?: string;
    options?: { redirectTo?: string; policyAcceptance?: PolicyAcceptanceInput };
  }) {
    if (input?.provider && input.provider !== "google") {
      return { data: null, error: { message: `Unsupported OAuth provider: ${input.provider}` } };
    }
    const providers = await request<{ google: boolean }>("/auth/providers");
    if (providers.error || !providers.data?.google) {
      return { data: null, error: { message: providers.error?.message || "Google sign-in is not configured yet." } };
    }
    const redirectTo = input?.options?.redirectTo || window.location.origin;
    const query = new URLSearchParams({ redirect_to: redirectTo });
    const policyAcceptance = input?.options?.policyAcceptance;
    if (policyAcceptance) {
      query.set("policy_accepted", String(policyAcceptance.accepted));
      query.set("terms_version", policyAcceptance.termsVersion);
      query.set("privacy_version", policyAcceptance.privacyVersion);
    }
    const url = `${API_URL}/auth/google?${query.toString()}`;
    window.location.assign(url);
    return { data: { url }, error: null };
  },

  async signInWithOtp(input: { phone: string; policyAcceptance?: PolicyAcceptanceInput }) {
    return request<{ phone: string; expiresIn: number }>("/auth/otp/send", {
      method: "POST",
      body: JSON.stringify(input),
    });
  },

  async verifyOtp(input: { phone: string; token: string; type?: string; policyAcceptance?: PolicyAcceptanceInput }) {
    const result = await request<{ user: User; session: Session }>("/auth/otp/verify", {
      method: "POST",
      body: JSON.stringify(input),
    });
    if (result.data?.session) setSession(result.data.session, "SIGNED_IN");
    return result;
  },

  async signOut() {
    setSession(null, "SIGNED_OUT");
    return { error: null };
  },
};

const storage = {
  from(bucket: string) {
    return {
      async upload(path: string, file: File) {
        const body = new FormData();
        body.set("bucket", bucket);
        body.set("path", path);
        body.set("file", file);
        const result = await request<{ id: string; path: string; publicUrl: string; provider: string }>("/storage/upload", { method: "POST", body });
        if (result.data?.publicUrl) uploadedPublicUrls.set(`${bucket}/${result.data.path}`, result.data.publicUrl);
        return result;
      },
      getPublicUrl(path: string) {
        const encoded = path.split("/").map(encodeURIComponent).join("/");
        const publicUrl = uploadedPublicUrls.get(`${bucket}/${path}`)
          || `${window.location.origin}/uploads/${encodeURIComponent(bucket)}/${encoded}`;
        return { data: { publicUrl } };
      },
    };
  },
};

const functions = {
  async invoke(name: string, options?: { body?: unknown }) {
    try {
      const headers = new Headers({ "Content-Type": "application/json" });
      if (currentSession?.access_token) headers.set("Authorization", `Bearer ${currentSession.access_token}`);
      const response = await fetch(`${API_URL}/functions/${encodeURIComponent(name)}`, {
        method: "POST",
        headers,
        body: JSON.stringify(options?.body ?? {}),
      });
      const body = await response.json().catch(() => ({}));
      if (!response.ok) {
        return { data: null, error: { message: body?.error?.message || body?.error || `Function failed (${response.status})` } };
      }
      return { data: body, error: null };
    } catch (error) {
      return { data: null, error: { message: error instanceof Error ? error.message : "Function request failed" } };
    }
  },
};

const catalog = {
  getProduct(cityId: string, identifier: string) {
    return request(`/catalog/${encodeURIComponent(cityId)}/products/${encodeURIComponent(identifier)}`, { credentials: "omit" }, true);
  },
  getCity(cityId: string, view: "full" | "home" | "category" = "full", categorySlug?: string, pagination?: { offset: number; limit: number }) {
    const category = categorySlug ? `&category=${encodeURIComponent(categorySlug)}` : "";
    const page = pagination ? `&offset=${pagination.offset}&limit=${pagination.limit}` : "";
    return request<{
      categories: Array<Record<string, unknown>>;
      products: Array<Record<string, unknown>>;
      totalProducts: number;
      categoryCounts?: Record<string, number>;
      brandNames?: string[];
      hasMore?: boolean;
      offset?: number;
      limit?: number;
    }>(`/catalog/${encodeURIComponent(cityId)}?view=${view}${category}${page}`);
  },
  searchCity(cityId: string, query: string, pagination?: { offset: number; limit: number }) {
    const params = new URLSearchParams({ q: query });
    if (pagination) {
      params.set("offset", String(pagination.offset));
      params.set("limit", String(pagination.limit));
    }
    return request<{
      products: Array<Record<string, unknown>>;
      totalProducts: number;
      hasMore: boolean;
      offset: number;
      limit: number;
    }>(`/catalog/${encodeURIComponent(cityId)}/search?${params.toString()}`);
  },
  getCollection(cityId: string, collection: "favourites" | "trending", categorySlug?: string, pagination?: { offset: number; limit: number }) {
    const params = new URLSearchParams();
    if (categorySlug) params.set("category", categorySlug);
    if (pagination) {
      params.set("offset", String(pagination.offset));
      params.set("limit", String(pagination.limit));
    }
    return request<{
      products: Array<Record<string, unknown>>;
      totalProducts: number;
      curated: boolean;
      hasMore: boolean;
      offset: number;
      limit: number;
    }>(`/catalog/${encodeURIComponent(cityId)}/collections/${collection}?${params.toString()}`);
  },
};

const admin = {
  getSummary() {
    return request<Record<
      "products" | "categories" | "cities" | "profiles" | "product_reviews" | "blog_posts" | "brand_spotlights" | "cocktails",
      number
    >>("/admin/summary");
  },
};

export const apiClient: any = {
  from: (table: string) => new QueryBuilder(table),
  auth,
  storage,
  functions,
  catalog,
  admin,
  marketing: {
    subscribe: (details: { name: string; email: string; mobile: string; city: string; adult: boolean; consent: boolean }) =>
      request<{ received: boolean }>("/marketing-leads", { method: "POST", body: JSON.stringify(details) }),
  },
};
