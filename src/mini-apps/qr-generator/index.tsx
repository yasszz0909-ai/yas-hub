"use client";

import { useEffect, useMemo, useState } from "react";
import { Check, Copy, Download, Link2, QrCode, Type, Wifi } from "lucide-react";
import {
  MAX_QR_CONTENT_LENGTH,
  buildWifiPayload,
  generateQrOutputs,
  type QrErrorCorrection,
  type QrMode,
  type WifiEncryption,
} from "./qr";

const SIZE_OPTIONS = [192, 256, 384, 512, 768] as const;
const ECC_OPTIONS: readonly { value: QrErrorCorrection; label: string }[] = [
  { value: "L", label: "L (7%)" },
  { value: "M", label: "M (15%)" },
  { value: "Q", label: "Q (25%)" },
  { value: "H", label: "H (30%)" },
];

export default function QrGenerator() {
  const [mode, setMode] = useState<QrMode>("url");
  const [textValue, setTextValue] = useState("https://yas-hub.app");
  const [wifiSsid, setWifiSsid] = useState("");
  const [wifiPassword, setWifiPassword] = useState("");
  const [wifiEncryption, setWifiEncryption] = useState<WifiEncryption>("WPA");
  const [wifiHidden, setWifiHidden] = useState(false);

  const [size, setSize] = useState<number>(256);
  const [errorLevel, setErrorLevel] = useState<QrErrorCorrection>("M");

  const [pngUrl, setPngUrl] = useState<string>("");
  const [svgMarkup, setSvgMarkup] = useState<string>("");
  const [error, setError] = useState<string | null>(null);
  const [copiedSvg, setCopiedSvg] = useState(false);

  const payload = useMemo(() => {
    if (mode === "wifi") {
      if (!wifiSsid.trim()) return "";
      return buildWifiPayload({
        ssid: wifiSsid,
        password: wifiPassword,
        encryption: wifiEncryption,
        hidden: wifiHidden,
      });
    }
    return textValue.trim();
  }, [mode, textValue, wifiSsid, wifiPassword, wifiEncryption, wifiHidden]);

  useEffect(() => {
    let active = true;
    const timer = window.setTimeout(async () => {
      if (!payload) {
        if (active) {
          setPngUrl("");
          setSvgMarkup("");
          setError(null);
        }
        return;
      }

      if (payload.length > MAX_QR_CONTENT_LENGTH) {
        if (active) {
          setPngUrl("");
          setSvgMarkup("");
          setError(`Panjang konten melebihi batas maksimal ${MAX_QR_CONTENT_LENGTH} karakter.`);
        }
        return;
      }

      try {
        const result = await generateQrOutputs(payload, {
          size,
          errorCorrectionLevel: errorLevel,
        });
        if (active) {
          setPngUrl(result.pngDataUrl);
          setSvgMarkup(result.svgString);
          setError(null);
        }
      } catch (err) {
        if (active) {
          setPngUrl("");
          setSvgMarkup("");
          setError(err instanceof Error ? err.message : "Gagal membuat kode QR.");
        }
      }
    }, 100);

    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [payload, size, errorLevel]);

  const downloadPng = () => {
    if (!pngUrl) return;
    const a = document.createElement("a");
    a.href = pngUrl;
    a.download = `yashub-qr-${mode}.png`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const downloadSvg = () => {
    if (!svgMarkup) return;
    const blob = new Blob([svgMarkup], { type: "image/svg+xml;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `yashub-qr-${mode}.svg`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const copySvg = async () => {
    if (!svgMarkup) return;
    try {
      await navigator.clipboard.writeText(svgMarkup);
      setCopiedSvg(true);
      window.setTimeout(() => setCopiedSvg(false), 1800);
    } catch {
      setCopiedSvg(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-2">
        {[
          { id: "url" as const, label: "URL", icon: Link2 },
          { id: "text" as const, label: "Teks", icon: Type },
          { id: "wifi" as const, label: "Wi-Fi", icon: Wifi },
        ].map((item) => {
          const Icon = item.icon;
          const active = mode === item.id;
          return (
            <button
              key={item.id}
              type="button"
              aria-pressed={active}
              onClick={() => setMode(item.id)}
              className={`inline-flex items-center gap-1.5 rounded-[var(--yh-radius-control)] border px-4 py-2 text-sm font-medium transition-colors ${
                active
                  ? "border-[var(--yh-accent)] bg-[var(--yh-btn-primary-bg)] text-[var(--yh-btn-primary-fg)]"
                  : "border-[var(--yh-border-surface)] bg-[var(--yh-bg-secondary)]/50 text-[var(--yh-text-secondary)] hover:border-[var(--yh-accent)] hover:text-[var(--yh-accent-text)]"
              }`}
            >
              <Icon className="h-4 w-4" aria-hidden="true" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>

      <div className="grid gap-6 md:grid-cols-[1fr_auto]">
        <div className="space-y-4">
          {mode === "wifi" ? (
            <>
              <div>
                <label
                  htmlFor="qr-wifi-ssid"
                  className="mb-1.5 block text-sm font-medium text-[var(--yh-text-primary)]"
                >
                  Nama Jaringan (SSID) *
                </label>
                <input
                  id="qr-wifi-ssid"
                  type="text"
                  value={wifiSsid}
                  onChange={(e) => setWifiSsid(e.target.value)}
                  placeholder="Contoh: Rumah-WiFi"
                  className="w-full rounded-[var(--yh-radius-control)] border border-[var(--yh-input-border)] bg-[var(--yh-input-bg)] px-3.5 py-2.5 text-sm text-[var(--yh-text-primary)] placeholder:text-[var(--yh-text-muted)] focus:border-[var(--yh-accent)] focus:outline-2 focus:outline-[var(--yh-accent)]"
                />
              </div>
              <div>
                <label
                  htmlFor="qr-wifi-encryption"
                  className="mb-1.5 block text-sm font-medium text-[var(--yh-text-primary)]"
                >
                  Enkripsi
                </label>
                <select
                  id="qr-wifi-encryption"
                  value={wifiEncryption}
                  onChange={(e) => setWifiEncryption(e.target.value as WifiEncryption)}
                  className="w-full rounded-[var(--yh-radius-control)] border border-[var(--yh-input-border)] bg-[var(--yh-input-bg)] px-3.5 py-2.5 text-sm text-[var(--yh-text-primary)] focus:border-[var(--yh-accent)] focus:outline-2 focus:outline-[var(--yh-accent)]"
                >
                  <option value="WPA">WPA / WPA2 / WPA3</option>
                  <option value="WEP">WEP</option>
                  <option value="nopass">Tanpa Password</option>
                </select>
              </div>
              {wifiEncryption !== "nopass" && (
                <div>
                  <label
                    htmlFor="qr-wifi-password"
                    className="mb-1.5 block text-sm font-medium text-[var(--yh-text-primary)]"
                  >
                    Password Wi-Fi
                  </label>
                  <input
                    id="qr-wifi-password"
                    type="text"
                    value={wifiPassword}
                    onChange={(e) => setWifiPassword(e.target.value)}
                    placeholder="Password hanya diproses lokal di browser"
                    autoComplete="off"
                    className="w-full rounded-[var(--yh-radius-control)] border border-[var(--yh-input-border)] bg-[var(--yh-input-bg)] px-3.5 py-2.5 text-sm text-[var(--yh-text-primary)] placeholder:text-[var(--yh-text-muted)] focus:border-[var(--yh-accent)] focus:outline-2 focus:outline-[var(--yh-accent)]"
                  />
                </div>
              )}
              <label className="flex cursor-pointer items-center gap-2 text-sm text-[var(--yh-text-secondary)]">
                <input
                  type="checkbox"
                  checked={wifiHidden}
                  onChange={(e) => setWifiHidden(e.target.checked)}
                  className="h-4 w-4 accent-[var(--yh-accent)]"
                />
                <span>Jaringan tersembunyi (hidden SSID)</span>
              </label>
            </>
          ) : (
            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <label
                  htmlFor="qr-content"
                  className="text-sm font-medium text-[var(--yh-text-primary)]"
                >
                  {mode === "url" ? "URL Tujuan" : "Konten Teks"}
                </label>
                <span className="text-xs text-[var(--yh-text-muted)]">
                  {textValue.length} / {MAX_QR_CONTENT_LENGTH}
                </span>
              </div>
              <textarea
                id="qr-content"
                value={textValue}
                onChange={(e) => setTextValue(e.target.value)}
                rows={4}
                placeholder={
                  mode === "url" ? "https://contoh.com" : "Tulis teks untuk kode QR..."
                }
                className="w-full resize-y rounded-[var(--yh-radius-control)] border border-[var(--yh-input-border)] bg-[var(--yh-input-bg)] p-3.5 text-sm text-[var(--yh-text-primary)] placeholder:text-[var(--yh-text-muted)] focus:border-[var(--yh-accent)] focus:outline-2 focus:outline-[var(--yh-accent)]"
              />
            </div>
          )}

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label
                htmlFor="qr-size"
                className="mb-1.5 block text-sm font-medium text-[var(--yh-text-primary)]"
              >
                Ukuran Output
              </label>
              <select
                id="qr-size"
                value={size}
                onChange={(e) => setSize(Number(e.target.value))}
                className="w-full rounded-[var(--yh-radius-control)] border border-[var(--yh-input-border)] bg-[var(--yh-input-bg)] px-3 py-2 text-sm text-[var(--yh-text-primary)] focus:outline-2 focus:outline-[var(--yh-accent)]"
              >
                {SIZE_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt} × {opt} px
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label
                htmlFor="qr-ecc"
                className="mb-1.5 block text-sm font-medium text-[var(--yh-text-primary)]"
              >
                Error Correction
              </label>
              <select
                id="qr-ecc"
                value={errorLevel}
                onChange={(e) => setErrorLevel(e.target.value as QrErrorCorrection)}
                className="w-full rounded-[var(--yh-radius-control)] border border-[var(--yh-input-border)] bg-[var(--yh-input-bg)] px-3 py-2 text-sm text-[var(--yh-text-primary)] focus:outline-2 focus:outline-[var(--yh-accent)]"
              >
                {ECC_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {error && (
            <div
              role="alert"
              className="rounded-[var(--yh-radius-control)] border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-700 dark:text-red-300"
            >
              {error}
            </div>
          )}
        </div>

        <div className="flex flex-col items-center justify-between gap-4 rounded-[var(--yh-radius-card)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-secondary)]/40 p-5 md:w-72">
          {pngUrl ? (
            <div className="rounded-xl bg-white p-3 shadow-sm">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={pngUrl}
                alt="Pratinjau QR Code"
                className="h-48 w-48 object-contain"
              />
            </div>
          ) : (
            <div className="flex h-48 w-48 flex-col items-center justify-center rounded-xl border border-dashed border-[var(--yh-border-strong)] text-center text-xs text-[var(--yh-text-muted)]">
              <QrCode className="mb-2 h-8 w-8 opacity-60" aria-hidden="true" />
              <span>Masukkan konten untuk membuat QR</span>
            </div>
          )}

          <div className="flex w-full flex-col gap-2">
            <button
              type="button"
              onClick={downloadPng}
              disabled={!pngUrl}
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-[var(--yh-radius-control)] bg-[var(--yh-btn-primary-bg)] px-4 py-2 text-sm font-medium text-[var(--yh-btn-primary-fg)] transition-colors hover:bg-[var(--yh-btn-primary-hover)] disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Download className="h-4 w-4" aria-hidden="true" />
              <span>Unduh PNG</span>
            </button>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={downloadSvg}
                disabled={!svgMarkup}
                className="inline-flex items-center justify-center gap-1 rounded-[var(--yh-radius-control)] border border-[var(--yh-border-surface)] px-3 py-1.5 text-xs font-medium text-[var(--yh-text-secondary)] transition-colors hover:border-[var(--yh-accent)] hover:text-[var(--yh-accent-text)] disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                <span>SVG</span>
              </button>
              <button
                type="button"
                onClick={copySvg}
                disabled={!svgMarkup}
                className="inline-flex items-center justify-center gap-1 rounded-[var(--yh-radius-control)] border border-[var(--yh-border-surface)] px-3 py-1.5 text-xs font-medium text-[var(--yh-text-secondary)] transition-colors hover:border-[var(--yh-accent)] hover:text-[var(--yh-accent-text)] disabled:cursor-not-allowed disabled:opacity-50"
              >
                {copiedSvg ? (
                  <>
                    <Check className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Disalin</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Salin SVG</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      </div>

      <p className="text-xs text-[var(--yh-text-muted)]">
        Seluruh kode QR (termasuk kredensial Wi-Fi) diproses 100% lokal di browser menggunakan pustaka berlisensi MIT (<code>qrcode</code>). Tidak ada data yang dikirim ke server.
      </p>
    </div>
  );
}
