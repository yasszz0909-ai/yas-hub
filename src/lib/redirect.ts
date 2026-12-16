export function getSafeRedirectPath(
  value: string | null | undefined,
  origin: string,
  fallback = "/akun"
): string {
  if (
    !value ||
    !value.startsWith("/") ||
    value.startsWith("//") ||
    /[\u0000-\u001f\u007f-\u009f\\]/.test(value) ||
    /%(?![0-9a-f]{2})/i.test(value)
  ) {
    return fallback
  }

  let decoded = value
  for (let index = 0; index < 16; index += 1) {
    decoded = decoded.replace(/%([0-9a-f]{2})/gi, (_, hex: string) =>
      String.fromCharCode(Number.parseInt(hex, 16))
    )

    if (
      /[\u0000-\u001f\u007f-\u009f\\]/.test(decoded) ||
      decoded.split(/[?#]/, 1)[0].startsWith("//")
    ) {
      return fallback
    }

    if (!/%[0-9a-f]{2}/i.test(decoded)) break
    if (index === 15) return fallback
  }

  try {
    const appOrigin = new URL(origin).origin
    const destination = new URL(value, appOrigin)
    if (destination.origin !== appOrigin) return fallback
    return `${destination.pathname}${destination.search}${destination.hash}`
  } catch {
    return fallback
  }
}