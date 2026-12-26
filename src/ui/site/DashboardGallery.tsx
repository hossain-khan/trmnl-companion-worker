import { Preview } from "../components/Preview.js";

const DASHBOARDS = [
  {
    id: "combined",
    asset: "combined",
    label: "Combined: Daily Goals",
    desc: "Steps, sleep, and screen time against your goals.",
  },
  {
    id: "combined-breakdown",
    asset: "breakdown_combined",
    label: "Combined: Screen Time Breakdown",
    desc: "Screen time and app categories, alongside health metrics.",
  },
  {
    id: "health",
    asset: "health",
    label: "Health Only",
    desc: "Steps, sleep stages, and heart rate.",
  },
  {
    id: "screen-time",
    asset: "screen_time",
    label: "Screen Time Only",
    desc: "Daily usage, budget, unlocks, and category bars.",
  },
] as const;
type Dashboard = (typeof DASHBOARDS)[number];

function DashboardPicture({
  asset,
  alt,
  loading,
  fetchpriority,
}: {
  asset: Dashboard["asset"];
  alt: string;
  loading?: "lazy";
  fetchpriority?: "high";
}) {
  return (
    <picture>
      <source
        srcset={`/assets/dashboards/${asset}-dark.webp`}
        media="(prefers-color-scheme: dark)"
      />
      <img
        src={`/assets/dashboards/${asset}-og_png.webp`}
        alt={alt}
        loading={loading}
        fetchpriority={fetchpriority}
      />
    </picture>
  );
}

export function DashboardCards() {
  return (
    <>
      {/* Prioritize the first visible preview and defer the rest. */}
      {DASHBOARDS.map(({ id, asset, label, desc }, index) => (
        <article class="dashboard-card">
          <a href={`#preview-${id}`} aria-label={`Enlarge ${label} dashboard`}>
            <DashboardPicture
              asset={asset}
              alt={`Sample ${label} dashboard on a TRMNL display`}
              loading={index === 0 ? undefined : "lazy"}
              fetchpriority={index === 0 ? "high" : undefined}
            />
          </a>
          <h3>{label}</h3>
          <p>{desc}</p>
          <a class="preview-expand" href={`#preview-${id}`}>
            View larger
          </a>
        </article>
      ))}
    </>
  );
}

export function DashboardPreviews() {
  return (
    <>
      {DASHBOARDS.map(({ id, asset, label }) => (
        <Preview
          id={`preview-${id}`}
          label={`${label} dashboard preview`}
          closeHref="#"
        >
          <DashboardPicture
            asset={asset}
            alt={`Sample ${label} dashboard. Values are illustrative.`}
          />
        </Preview>
      ))}
    </>
  );
}
