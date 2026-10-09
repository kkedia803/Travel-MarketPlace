export type ApiError = { code: string; message: string; fields?: Record<string, string> }

export async function send<T>(method: "POST" | "PATCH" | "PUT" | "DELETE", path: string, body?: unknown):
  Promise<{ data: T; error?: never } | { data?: never; error: ApiError }> {
  try {
    const response = await fetch(`/api/v1${path}`, {
      method,
      headers: { "Content-Type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
    })
    const json = await response.json()
    return response.ok ? { data: json.data as T } : { error: json.error as ApiError }
  } catch {
    return { error: { code: "network", message: "Could not reach the server. Check your connection and try again." } }
  }
}
