// Import this client from the PWA. Keep the PWA and API under the same site
// (for example yurcar.ru and api.yurcar.ru) for SameSite=Lax cookie sessions.
export class YurcarApi {
  constructor(baseUrl = "") {
    this.baseUrl = baseUrl.replace(/\/$/, "");
    this.garageRevision = null;
  }

  async request(path, { method = "GET", body, headers = {} } = {}) {
    const form = body instanceof FormData;
    const response = await fetch(this.baseUrl + "/v1" + path, {
      method,
      credentials: "include",
      cache: "no-store",
      headers: {
        "X-Yurcar-CSRF": "1",
        ...(!form && body !== undefined ? { "Content-Type": "application/json" } : {}),
        ...headers,
      },
      body: body === undefined ? undefined : form ? body : JSON.stringify(body),
    });
    const data = response.status === 204 ? null : await response.json();
    if (!response.ok) {
      const error = new Error(typeof data.detail === "string" ? data.detail : "Проверьте введённые данные. Для юридического лица укажите название и действительный 10-значный ИНН.");
      error.status = response.status;
      throw error;
    }
    return { data, etag: response.headers.get("ETag") };
  }

}
