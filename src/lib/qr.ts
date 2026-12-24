import qrcode from "qrcode-generator";

export function buildPairUri(params: {
  scheme: string;
  formattedCode: string;
  apiBaseUrl: string;
}): string {
  const { scheme, formattedCode, apiBaseUrl } = params;
  const cleanScheme = scheme.replace(/[^a-z0-9+.-]/gi, "") || "trmnlcompanion";
  const query = new URLSearchParams({
    code: formattedCode,
    api: apiBaseUrl.replace(/\/+$/, ""),
  });
  return `${cleanScheme}://pair?${query.toString()}`;
}

/**
 * Renders a crisp, zero-dependency inline 1-bit SVG QR code suitable for both
 * the HTML settings portal and e-paper screens.
 */
export function renderQrSvg(content: string, cellSize = 5, margin = 2): string {
  const qr = qrcode(0, "M");
  qr.addData(content);
  qr.make();
  return qr.createSvgTag({ cellSize, margin, scalable: true });
}
