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

export function rawPct(value: number, goal: number): number {
  if (goal <= 0 || !Number.isFinite(value)) return 0;
  return Math.max(0, Math.round((value / goal) * 100));
}

export function clampPct(value: number, goal: number): number {
  return Math.min(100, rawPct(value, goal));
}

export function renderProgressBar(percent: number, size: "small" | "xsmall" = "small"): string {
  return `<div class="progress-bar progress-bar--${size} w--full" aria-hidden="true">
    <div class="track"><div class="fill" style="width: ${percent}%"></div></div>
  </div>`;
}

export function renderHorizontalTrend(
  metric: string,
  chart?: { id: string; label: string },
): string {
  return `<div class="layout layout--col layout--center-y layout--stretch-x">
    ${chart ? `<div class="grid grid--cols-5 gap--medium portrait:gap--small w--full">
      <div class="col--span-2 self--center">${metric}</div>
      <div class="col--span-3 outline p--2 flex flex--col gap--xsmall flex--center-x">
        <span class="label">${escapeHtml(chart.label)}</span>
        <div id="${escapeHtml(chart.id)}" class="w--full"></div>
      </div>
    </div>` : `<div class="w--full w--max-80 self--center">${metric}</div>`}
  </div>`;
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

/**
 * Formats an ISO-8601 timestamp (e.g. "2026-12-23T07:12:00-05:00") as "HH:MM"
 * while preserving the timestamp's local wall-clock time without timezone drift.
 */
export function formatShortTime(isoTimestamp: string | null | undefined): string | null {
  if (!isoTimestamp) return null;
  const match = /T(\d{2}:\d{2})/.exec(isoTimestamp);
  return match?.[1] ?? null;
}

/**
 * Escapes `<` so embedded JSON data cannot terminate a surrounding <script> tag.
 */
export function safeJsonForScript(value: unknown): string {
  return JSON.stringify(value).replace(/</g, "\\u003c");
}

export const TRMNL_CHARTS_SCRIPTS = `<script src="https://trmnl.com/js/highcharts/12.3.0/highcharts.js"></script>
<script src="https://trmnl.com/js/highcharts/12.3.0/pattern-fill.js"></script>`;

/**
 * Wraps chart initialization in a polling guard so it runs once both the TRMNL
 * Framework runtime (TRMNLCharts / TRMNLPaint) and Highcharts CDN scripts are ready.
 */
export function renderChartsScript(initBody: string): string {
  return `${TRMNL_CHARTS_SCRIPTS}
<script>
  (function () {
    var tries = 0;
    function boot() {
      if (window.TRMNLCharts && window.TRMNLPaint && window.Highcharts) {
        ${initBody}
        return;
      }
      if (++tries > 200) return;
      setTimeout(boot, 50);
    }
    boot();
  })();
</script>`;
}

export interface AreaChartConfig {
  elementId: string;
  categories: string[];
  seriesName: string;
  data: number[];
  height: number;
  goal?: number;
  min?: number;
  max?: number;
  tickInterval?: number;
  showMarkers?: boolean;
}

export function renderAreaChartInit(config: AreaChartConfig): string {
  const {
    elementId,
    categories,
    seriesName,
    data,
    height,
    goal,
    min = 0,
    max,
    tickInterval,
    showMarkers = true,
  } = config;
  const plotLines =
    goal && goal > 0
      ? `, plotLines: [{ value: ${Math.round(goal)}, width: px(2), dashStyle: "Dash", color: TRMNLCharts.paint("black", { el: el }), zIndex: 5 }]`
      : "";
  const maxOpt = max !== undefined ? `, max: ${Math.round(max)}` : "";
  const tickOpt = tickInterval !== undefined ? `, tickInterval: ${Math.round(tickInterval)}` : "";

  return `TRMNLCharts.watch(${safeJsonForScript(elementId)}, function () {
    var el = ${safeJsonForScript(elementId)};
    var px = function (n) { return TRMNLPaint.px(n, { el: el }); };
    return Highcharts.chart(el, TRMNLCharts.merge(TRMNLCharts.options({ el: el }), {
      chart: { type: "area", height: px(${height}), spacingTop: px(8), spacingBottom: px(4) },
      xAxis: { categories: ${safeJsonForScript(categories)} },
      yAxis: { title: { text: null }, min: ${Math.round(min)}${maxOpt}${tickOpt}${plotLines} },
      plotOptions: {
        area: {
          lineWidth: px(3),
          marker: { enabled: ${showMarkers ? "true" : "false"}, radius: px(4) }
        }
      },
      series: [{
        name: ${safeJsonForScript(seriesName)},
        data: ${safeJsonForScript(data)},
        color: TRMNLCharts.series(0, 1, { el: el })
      }]
    }));
  });`;
}

export interface ColumnChartConfig {
  elementId: string;
  categories: string[];
  seriesName: string;
  data: number[];
  height: number;
  goal?: number;
}

export function renderColumnChartInit(config: ColumnChartConfig): string {
  const { elementId, categories, seriesName, data, height, goal } = config;
  const plotLines =
    goal && goal > 0
      ? `, plotLines: [{ value: ${Math.round(goal)}, width: px(2), dashStyle: "Dash", color: TRMNLCharts.paint("black", { el: el }), zIndex: 5 }]`
      : "";

  return `TRMNLCharts.watch(${safeJsonForScript(elementId)}, function () {
    var el = ${safeJsonForScript(elementId)};
    var px = function (n) { return TRMNLPaint.px(n, { el: el }); };
    return Highcharts.chart(el, TRMNLCharts.merge(TRMNLCharts.options({ el: el }), {
      chart: { type: "column", height: px(${height}), spacingTop: px(8), spacingBottom: px(4) },
      xAxis: { categories: ${safeJsonForScript(categories)} },
      yAxis: { title: { text: null }, min: 0${plotLines} },
      plotOptions: { column: { borderRadius: px(2), pointPadding: 0.12, groupPadding: 0.08 } },
      series: [{
        name: ${safeJsonForScript(seriesName)},
        data: ${safeJsonForScript(data)},
        color: TRMNLCharts.series(0, 1, { el: el })
      }]
    }));
  });`;
}

export interface DonutSlice {
  name: string;
  value: number;
}

export interface DonutChartConfig {
  elementId: string;
  centerText: string;
  slices: DonutSlice[];
  height: number;
  centerFontSize?: number;
}

export function renderDonutChartInit(config: DonutChartConfig): string {
  const { elementId, centerText, slices, height, centerFontSize = 16 } = config;
  const total = slices.length;
  const dataJs = slices
    .map(
      (s, i) =>
        `{ name: ${safeJsonForScript(s.name)}, y: ${Math.max(0, s.value)}, color: TRMNLCharts.series(${i}, ${total}, { el: el }) }`,
    )
    .join(", ");

  return `TRMNLCharts.watch(${safeJsonForScript(elementId)}, function () {
    var el = ${safeJsonForScript(elementId)};
    var px = function (n) { return TRMNLPaint.px(n, { el: el }); };
    var chart = Highcharts.chart(el, TRMNLCharts.merge(TRMNLCharts.options({ el: el }), {
      chart: { type: "pie", height: px(${height}), spacing: [0, 0, 0, 0] },
      title: {
        text: ${safeJsonForScript(centerText)},
        align: "center",
        verticalAlign: "middle",
        y: px(4),
        style: { fontSize: px(${centerFontSize}) + "px" }
      },
      plotOptions: {
        pie: {
          innerSize: "62%",
          borderWidth: px(2),
          dataLabels: { enabled: false }
        }
      },
      series: [{ name: "Breakdown", data: [${dataJs}] }]
    }));
    TRMNLCharts.applySwatches({ el: el });
    return chart;
  });`;
}
