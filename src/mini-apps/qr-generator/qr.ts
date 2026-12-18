import QRCode from "qrcode";

export type QrMode = "text" | "url" | "wifi";
export type QrErrorCorrection = "L" | "M" | "Q" | "H";
export type WifiEncryption = "WPA" | "WEP" | "nopass";

export const MAX_QR_CONTENT_LENGTH = 2000;

function escapeWifiValue(value: string): string {
  return value.replace(/([\\;,:"])/g, "\\$1");
}

export function buildWifiPayload(params: {
  ssid: string;
  password: string;
  encryption: WifiEncryption;
  hidden?: boolean;
}): string {
  const ssid = escapeWifiValue(params.ssid.trim());
  const password = params.encryption === "nopass" ? "" : escapeWifiValue(params.password);
  const hiddenFlag = params.hidden ? "true" : "false";
  return `WIFI:T:${params.encryption};S:${ssid};P:${password};H:${hiddenFlag};;`;
}

export async function generateQrOutputs(
  content: string,
  options: {
    size: number;
    errorCorrectionLevel: QrErrorCorrection;
  }
): Promise<{
  pngDataUrl: string;
  svgString: string;
}> {
  const size = Math.min(1024, Math.max(128, options.size));
  const [pngDataUrl, svgString] = await Promise.all([
    QRCode.toDataURL(content, {
      width: size,
      margin: 2,
      errorCorrectionLevel: options.errorCorrectionLevel,
      color: {
        dark: "#0F172A",
        light: "#FFFFFF",
      },
    }),
    QRCode.toString(content, {
      type: "svg",
      width: size,
      margin: 2,
      errorCorrectionLevel: options.errorCorrectionLevel,
      color: {
        dark: "#0F172A",
        light: "#FFFFFF",
      },
    }),
  ]);

  return { pngDataUrl, svgString };
}
