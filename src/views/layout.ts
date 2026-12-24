import { escapeHtml } from "../lib/http.js";

export interface TrmnlMarkupBundle {
  markup: string;
  markup_half_horizontal: string;
  markup_half_vertical: string;
  markup_quadrant: string;
}

export function formatNumber(n: number | null | undefined): string {
  if (n == null || !Number.isFinite(n)) return "-";
  return Math.round(n).toLocaleString("en-US");
}

export function clampPct(value: number, goal: number): number {
  if (goal <= 0 || !Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(100, Math.round((value / goal) * 100)));
}

export function renderProgressBarSvg(pct: number, width = 220, height = 12): string {
  const clamped = Math.max(0, Math.min(100, pct));
  const fillWidth = Math.round((width * clamped) / 100);
  return `<svg width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${clamped}%">
    <rect x="0.5" y="0.5" width="${width - 1}" height="${height - 1}" rx="3" fill="#fff" stroke="#000" stroke-width="1"/>
    ${fillWidth > 0 ? `<rect x="1" y="1" width="${Math.max(2, fillWidth - 2)}" height="${height - 2}" rx="2" fill="#000"/>` : ""}
  </svg>`;
}

export interface BarDatum {
  label: string;
  value: number;
}

/**
 * Renders a crisp 1-bit inline SVG vertical bar chart with optional dashed goal line.
 */
export function renderBarChartSvg(params: {
  data: BarDatum[];
  goal?: number;
  width?: number;
  height?: number;
}): string {
  const { data, goal, width = 280, height = 96 } = params;
  if (data.length === 0) return "";

  const padTop = 8;
  const padBottom = 18;
  const chartHeight = height - padTop - padBottom;
  const maxVal = Math.max(goal ?? 0, ...data.map((d) => d.value), 1);
  const slotWidth = width / data.length;
  const barWidth = Math.max(8, Math.min(28, Math.floor(slotWidth * 0.6)));

  const bars = data
    .map((d, i) => {
      const h = Math.max(2, Math.round((d.value / maxVal) * chartHeight));
      const x = Math.round(i * slotWidth + (slotWidth - barWidth) / 2);
      const y = padTop + chartHeight - h;
      const labelX = Math.round(i * slotWidth + slotWidth / 2);
      const isLast = i === data.length - 1;
      return `<rect x="${x}" y="${y}" width="${barWidth}" height="${h}" rx="2" fill="${isLast ? "#000" : "#555"}"/>
        <text x="${labelX}" y="${height - 4}" text-anchor="middle" font-size="10" font-family="sans-serif" fill="#000">${escapeHtml(d.label)}</text>`;
    })
    .join("");

  let goalLine = "";
  if (goal && goal > 0) {
    const gy = padTop + chartHeight - Math.round((goal / maxVal) * chartHeight);
    goalLine = `<line x1="0" y1="${gy}" x2="${width}" y2="${gy}" stroke="#000" stroke-width="1" stroke-dasharray="4 3"/>`;
  }

  return `<svg width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="7-day trend">
    ${goalLine}
    ${bars}
  </svg>`;
}

export function renderSleepStagesSvg(params: {
  awake: number;
  light: number;
  deep: number;
  rem: number;
  width?: number;
  height?: number;
}): string {
  const { awake, light, deep, rem, width = 260, height = 16 } = params;
  const total = awake + light + deep + rem;
  if (total <= 0) return "";

  const segments = [
    { val: deep, fill: "#000000" },
    { val: rem, fill: "#444444" },
    { val: light, fill: "#999999" },
    { val: awake, fill: "#ffffff" },
  ];

  let x = 0;
  const rects = segments
    .filter((s) => s.val > 0)
    .map((s) => {
      const w = Math.max(2, Math.round((s.val / total) * width));
      const rect = `<rect x="${x}" y="1" width="${Math.min(w, width - x)}" height="${height - 2}" fill="${s.fill}" stroke="#000" stroke-width="0.5"/>`;
      x += w;
      return rect;
    })
    .join("");

  return `<svg width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Sleep stages">
    <rect x="0.5" y="0.5" width="${width - 1}" height="${height - 1}" fill="#fff" stroke="#000" stroke-width="1"/>
    ${rects}
  </svg>`;
}

export function renderTitleBar(title: string, instance?: string): string {
  return `<div class="title_bar">
    <span class="title">${escapeHtml(title)}</span>
    ${instance ? `<span class="instance">${escapeHtml(instance)}</span>` : ""}
  </div>`;
}

export function shortDayLabel(isoDate: string): string {
  const parts = isoDate.split("-");
  if (parts.length !== 3) return isoDate;
  const dt = new Date(Date.UTC(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2])));
  const days = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];
  return days[dt.getUTCDay()] ?? isoDate.slice(8);
}
