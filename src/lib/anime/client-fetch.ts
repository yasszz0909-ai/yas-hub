/**
 * Wrapper fetch dengan timeout untuk sisi klien.
 * Digunakan oleh AnimeHub untuk panggil API agar UI tidak macet tanpa batas waktu.
 */

export interface FetchWithTimeoutOptions extends RequestInit {
  timeoutMs?: number;
}

/**
 * Fetch dengan timeout. Jika melebihi batas waktu, membatalkan request dan melempar Error.
 */
export async function fetchWithTimeout(
  url: string,
  options: FetchWithTimeoutOptions = {}
): Promise<Response> {
  const { timeoutMs = 10000, ...fetchOptions } = options;
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(url, {
      ...fetchOptions,
      signal: controller.signal,
    });
    return response;
  } finally {
    clearTimeout(timeoutId);
  }
}
