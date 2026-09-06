export type ClientUser = {
  user_id: number;
  full_name: string;
  email: string;
  profile_image?: string | null;
  job_title?: string | null;
  timezone?: string | null;
  role?: string;
};

export async function apiRequest<T>(
  url: string,
  options?: RequestInit
): Promise<{
  ok: boolean;
  status: number;
  data?: T;
  message?: string;
  code?: string;
}> {
  try {
    const isFormData =
      typeof FormData !== "undefined" && options?.body instanceof FormData;
    const headers = new Headers(options?.headers);
    if (!isFormData && !headers.has("Content-Type")) {
      headers.set("Content-Type", "application/json");
    }
    if (isFormData) {
      headers.delete("Content-Type");
    }
    const response = await fetch(url, {
      credentials: "include",
      ...options,
      headers,
    });
    let payload: { success?: boolean; data?: T; message?: string; code?: string } = {};
    try {
      payload = (await response.json()) as {
        success?: boolean;
        data?: T;
        message?: string;
        code?: string;
      };
    } catch {
      payload = {};
    }
    if (!response.ok || payload.success === false) {
      return {
        ok: false,
        status: response.status,
        code: payload.code,
        message:
          payload.message ||
          (response.status >= 500
            ? "Unable to connect to server"
            : "Request failed"),
      };
    }
    return {
      ok: true,
      status: response.status,
      data: payload.data,
      message: payload.message,
      code: payload.code,
    };
  } catch {
    return { ok: false, status: 0, message: "Unable to connect to server" };
  }
}
