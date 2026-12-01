// Browser-side fetch helper for the admin screens.

export async function api<T>(url: string, init: { method?: string; body?: unknown } = {}): Promise<T> {
  const res = await fetch(url, {
    method: init.method ?? "GET",
    headers: init.body !== undefined ? { "Content-Type": "application/json" } : undefined,
    body: init.body !== undefined ? JSON.stringify(init.body) : undefined,
    cache: "no-store",
  });
  const data = (await res.json().catch(() => ({}))) as { error?: string };
  if (res.status === 401 && typeof window !== "undefined" && !url.endsWith("/login")) {
    // The session ended: reloading lets the admin layout send the user to the sign-in page.
    window.location.reload();
  }
  if (!res.ok) throw new Error(data.error || "Something went wrong. Please try again.");
  return data as T;
}
