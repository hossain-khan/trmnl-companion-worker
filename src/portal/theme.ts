/**
 * Shared TRMNL Companion web design system.
 * Palette, typography, shapes, and "Line-and-Stop" status banners align with
 * the Android companion app's docs/DESIGN.md (Warm Paper light / Obsidian dark).
 */
export const TRMNL_THEME_CSS = `
  :root {
    /* Raw light tokens (Warm Paper & Charcoal Ink) */
    --bg-light: #F2EFE9;
    --surface-light: #F6F4F0;
    --surface-inset-light: #EBE7DF;
    --surface-bone-light: #E3E1DC;
    --ink-heading-light: #22201E;
    --ink-body-light: #3D3D3E;
    --ink-muted-light: #5E5D5B;
    --hairline-light: rgba(72, 68, 62, 0.18);
    --hairline-strong-light: rgba(72, 68, 62, 0.34);
    --primary-light: #E05B44;
    --primary-hover-light: #CE4B35;
    --on-primary-light: #FFFFFF;
    --link-light: #B23A26;
    --secondary-btn-light: #22201E;
    --on-secondary-btn-light: #F6F1EA;
    --code-plate-light: #DCE3D2;
    --code-ink-light: #1C261B;
    --ok-bg-light: #D8EDCE;
    --ok-ink-light: #215513;
    --err-bg-light: #F7DFDB;
    --err-ink-light: #7A272B;
    --info-bg-light: #DFE6F3;
    --info-ink-light: #113CA1;
    --danger-bg-light: transparent;
    --danger-border-light: rgba(178, 58, 38, 0.45);
    --danger-ink-light: #9E262A;
    --danger-hover-light: #F7DFDB;
    --focus-light: #E05B44;
    --android-bg-light: #DFEFE3;
    --android-border-light: rgba(45, 138, 78, 0.30);
    --android-ink-light: #1B5E31;
    --android-icon-light: #2D8A4E;
    --scroll-track-light: #EBE7DF;
    --scroll-thumb-light: #8A867E;

    /* Raw dark tokens (Obsidian & Warm Cream) */
    --bg-dark: #161615;
    --surface-dark: #1E1D1C;
    --surface-inset-dark: #282726;
    --surface-bone-dark: #322D28;
    --ink-heading-dark: #EFEBE4;
    --ink-body-dark: #DEDAD2;
    --ink-muted-dark: #B0AAA0;
    --hairline-dark: rgba(239, 235, 228, 0.14);
    --hairline-strong-dark: rgba(239, 235, 228, 0.28);
    --primary-dark: #FF8A75;
    --primary-hover-dark: #FF9E8C;
    --on-primary-dark: #3D0E06;
    --link-dark: #FF9E8C;
    --secondary-btn-dark: #EFEBE4;
    --on-secondary-btn-dark: #22201E;
    --code-plate-dark: #232C26;
    --code-ink-dark: #DCE3D2;
    --ok-bg-dark: #1F2E1B;
    --ok-ink-dark: #A7E095;
    --err-bg-dark: #381E20;
    --err-ink-dark: #FFB4AB;
    --info-bg-dark: #1C263B;
    --info-ink-dark: #A9C4FF;
    --danger-bg-dark: transparent;
    --danger-border-dark: rgba(255, 180, 171, 0.42);
    --danger-ink-dark: #FFB4AB;
    --danger-hover-dark: #381E20;
    --focus-dark: #FF8A75;
    --android-bg-dark: #1A2B20;
    --android-border-dark: rgba(61, 220, 132, 0.30);
    --android-ink-dark: #A8E6BE;
    --android-icon-dark: #3DDC84;
    --scroll-track-dark: #1E1D1C;
    --scroll-thumb-dark: #6E6A63;

    /* Locked section accent plates */
    --sec-sand: #D9C3A0;
    --sec-lavender: #CDC6DD;
    --sec-rose: #D4B5A8;
    --sec-sage: #B8B7A2;
    --sec-icon-ink: #22201E;

    /* Semantic status rails */
    --rail-ok: #469633;
    --rail-err: #CF5054;
    --rail-info: #3674FF;

    /* Active semantic tokens (fallback defaults to light) */
    --bg: var(--bg-light);
    --surface: var(--surface-light);
    --surface-inset: var(--surface-inset-light);
    --surface-bone: var(--surface-bone-light);
    --ink-heading: var(--ink-heading-light);
    --ink-body: var(--ink-body-light);
    --ink-muted: var(--ink-muted-light);
    --hairline: var(--hairline-light);
    --hairline-strong: var(--hairline-strong-light);
    --primary: var(--primary-light);
    --primary-hover: var(--primary-hover-light);
    --on-primary: var(--on-primary-light);
    --link: var(--link-light);
    --secondary-btn: var(--secondary-btn-light);
    --on-secondary-btn: var(--on-secondary-btn-light);
    --code-plate: var(--code-plate-light);
    --code-ink: var(--code-ink-light);
    --ok-bg: var(--ok-bg-light);
    --ok-ink: var(--ok-ink-light);
    --err-bg: var(--err-bg-light);
    --err-ink: var(--err-ink-light);
    --info-bg: var(--info-bg-light);
    --info-ink: var(--info-ink-light);
    --danger-bg: var(--danger-bg-light);
    --danger-border: var(--danger-border-light);
    --danger-ink: var(--danger-ink-light);
    --danger-hover: var(--danger-hover-light);
    --focus: var(--focus-light);
    --android-bg: var(--android-bg-light);
    --android-border: var(--android-border-light);
    --android-ink: var(--android-ink-light);
    --android-icon: var(--android-icon-light);
    --scroll-track: var(--scroll-track-light);
    --scroll-thumb: var(--scroll-thumb-light);

    --font-sans: ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
    --font-mono: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;

    color-scheme: light dark;
    accent-color: var(--primary);
    scrollbar-color: var(--scroll-thumb) var(--scroll-track);
  }

  @media (prefers-color-scheme: dark) {
    :root {
      --bg: var(--bg-dark);
      --surface: var(--surface-dark);
      --surface-inset: var(--surface-inset-dark);
      --surface-bone: var(--surface-bone-dark);
      --ink-heading: var(--ink-heading-dark);
      --ink-body: var(--ink-body-dark);
      --ink-muted: var(--ink-muted-dark);
      --hairline: var(--hairline-dark);
      --hairline-strong: var(--hairline-strong-dark);
      --primary: var(--primary-dark);
      --primary-hover: var(--primary-hover-dark);
      --on-primary: var(--on-primary-dark);
      --link: var(--link-dark);
      --secondary-btn: var(--secondary-btn-dark);
      --on-secondary-btn: var(--on-secondary-btn-dark);
      --code-plate: var(--code-plate-dark);
      --code-ink: var(--code-ink-dark);
      --ok-bg: var(--ok-bg-dark);
      --ok-ink: var(--ok-ink-dark);
      --err-bg: var(--err-bg-dark);
      --err-ink: var(--err-ink-dark);
      --info-bg: var(--info-bg-dark);
      --info-ink: var(--info-ink-dark);
      --danger-bg: var(--danger-bg-dark);
      --danger-border: var(--danger-border-dark);
      --danger-ink: var(--danger-ink-dark);
      --danger-hover: var(--danger-hover-dark);
      --focus: var(--focus-dark);
      --android-bg: var(--android-bg-dark);
      --android-border: var(--android-border-dark);
      --android-ink: var(--android-ink-dark);
      --android-icon: var(--android-icon-dark);
      --scroll-track: var(--scroll-track-dark);
      --scroll-thumb: var(--scroll-thumb-dark);
    }
  }

  @supports (color: light-dark(white, black)) {
    :root {
      --bg: light-dark(var(--bg-light), var(--bg-dark));
      --surface: light-dark(var(--surface-light), var(--surface-dark));
      --surface-inset: light-dark(var(--surface-inset-light), var(--surface-inset-dark));
      --surface-bone: light-dark(var(--surface-bone-light), var(--surface-bone-dark));
      --ink-heading: light-dark(var(--ink-heading-light), var(--ink-heading-dark));
      --ink-body: light-dark(var(--ink-body-light), var(--ink-body-dark));
      --ink-muted: light-dark(var(--ink-muted-light), var(--ink-muted-dark));
      --hairline: light-dark(var(--hairline-light), var(--hairline-dark));
      --hairline-strong: light-dark(var(--hairline-strong-light), var(--hairline-strong-dark));
      --primary: light-dark(var(--primary-light), var(--primary-dark));
      --primary-hover: light-dark(var(--primary-hover-light), var(--primary-hover-dark));
      --on-primary: light-dark(var(--on-primary-light), var(--on-primary-dark));
      --link: light-dark(var(--link-light), var(--link-dark));
      --secondary-btn: light-dark(var(--secondary-btn-light), var(--secondary-btn-dark));
      --on-secondary-btn: light-dark(var(--on-secondary-btn-light), var(--on-secondary-btn-dark));
      --code-plate: light-dark(var(--code-plate-light), var(--code-plate-dark));
      --code-ink: light-dark(var(--code-ink-light), var(--code-ink-dark));
      --ok-bg: light-dark(var(--ok-bg-light), var(--ok-bg-dark));
      --ok-ink: light-dark(var(--ok-ink-light), var(--ok-ink-dark));
      --err-bg: light-dark(var(--err-bg-light), var(--err-bg-dark));
      --err-ink: light-dark(var(--err-ink-light), var(--err-ink-dark));
      --info-bg: light-dark(var(--info-bg-light), var(--info-bg-dark));
      --info-ink: light-dark(var(--info-ink-light), var(--info-ink-dark));
      --danger-bg: light-dark(var(--danger-bg-light), var(--danger-bg-dark));
      --danger-border: light-dark(var(--danger-border-light), var(--danger-border-dark));
      --danger-ink: light-dark(var(--danger-ink-light), var(--danger-ink-dark));
      --danger-hover: light-dark(var(--danger-hover-light), var(--danger-hover-dark));
      --focus: light-dark(var(--focus-light), var(--focus-dark));
      --android-bg: light-dark(var(--android-bg-light), var(--android-bg-dark));
      --android-border: light-dark(var(--android-border-light), var(--android-border-dark));
      --android-ink: light-dark(var(--android-ink-light), var(--android-ink-dark));
      --android-icon: light-dark(var(--android-icon-light), var(--android-icon-dark));
      --scroll-track: light-dark(var(--scroll-track-light), var(--scroll-track-dark));
      --scroll-thumb: light-dark(var(--scroll-thumb-light), var(--scroll-thumb-dark));
    }
  }

  @media (forced-colors: active) {
    :root {
      --bg: Canvas;
      --surface: Canvas;
      --surface-inset: Canvas;
      --surface-bone: Canvas;
      --ink-heading: CanvasText;
      --ink-body: CanvasText;
      --ink-muted: GrayText;
      --hairline: ButtonBorder;
      --hairline-strong: CanvasText;
      --primary: Highlight;
      --on-primary: HighlightText;
      --link: LinkText;
      --secondary-btn: ButtonFace;
      --on-secondary-btn: ButtonText;
      --focus: Highlight;
    }
  }

  *, *::before, *::after {
    box-sizing: border-box;
  }

  body {
    margin: 0;
    min-height: 100vh;
    background-color: var(--bg);
    color: var(--ink-body);
    font-family: var(--font-sans);
    font-size: 1rem;
    line-height: 1.5;
    -webkit-font-smoothing: antialiased;
  }

  .page {
    max-width: 680px;
    margin: 0 auto;
    padding: 2rem 1rem 3.5rem;
  }

  @media (min-width: 640px) {
    .page {
      padding: 2.75rem 1.5rem 4rem;
    }
  }

  /* Header */
  .site-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 1rem;
    padding-bottom: 1.25rem;
    margin-bottom: 1.75rem;
    border-bottom: 1px solid var(--hairline);
    flex-wrap: wrap;
  }

  .brand {
    display: flex;
    align-items: center;
    gap: 0.75rem;
  }

  .brand-mark {
    width: 46px;
    height: 46px;
    border-radius: 12px;
    background: var(--surface);
    border: 1px solid var(--hairline);
    display: grid;
    place-items: center;
    color: var(--ink-heading);
    flex-shrink: 0;
  }

  .brand-text h1 {
    margin: 0;
    font-size: 1.35rem;
    font-weight: 500;
    letter-spacing: -0.025em;
    line-height: 1.15;
    color: var(--ink-heading);
  }

  .brand-text .subtitle {
    margin: 0.1rem 0 0;
    font-size: 0.85rem;
    color: var(--ink-muted);
  }

  /* Paper Card */
  .card {
    background: var(--surface);
    border: 1px solid var(--hairline);
    border-radius: 16px;
    padding: 1.25rem;
    margin-bottom: 1.25rem;
  }

  @media (min-width: 640px) {
    .card {
      padding: 1.5rem;
    }
  }

  .card-head {
    display: flex;
    align-items: center;
    gap: 0.85rem;
    margin-bottom: 1.1rem;
  }

  .card-head-text h2 {
    margin: 0;
    font-size: 1.075rem;
    font-weight: 550;
    letter-spacing: -0.015em;
    line-height: 1.25;
    color: var(--ink-heading);
  }

  .card-head-text p {
    margin: 0.15rem 0 0;
    font-size: 0.875rem;
    color: var(--ink-muted);
  }

  .preferences-header {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 0.75rem;
    margin-bottom: 1.1rem;
  }

  .preferences-header .card-head { margin-bottom: 0; }

  .preferences-feedback {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.5rem;
  }

  .preferences-status {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.5rem;
  }

  .preferences-badge {
    display: inline-flex;
    align-items: center;
    gap: 0.35rem;
    padding: 0.35rem 0.65rem;
    border-radius: 999px;
    background: var(--surface-inset);
    color: var(--ink-heading);
    font-size: 0.85rem;
    font-weight: 550;
  }

  .preferences-status[data-state="saved"] .preferences-badge {
    background: var(--ok-bg);
    color: var(--ok-ink);
  }

  .preferences-status[data-state="error"] .preferences-badge {
    background: var(--err-bg);
    color: var(--err-ink);
  }

  .preferences-icon { display: none; }
  .preferences-status[data-state="neutral"] [data-icon="neutral"],
  .preferences-status[data-state="saved"] [data-icon="saved"],
  .preferences-status[data-state="error"] [data-icon="error"] { display: inline-flex; }

  .icon-plate {
    width: 40px;
    height: 40px;
    border-radius: 999px;
    display: grid;
    place-items: center;
    color: var(--sec-icon-ink);
    flex-shrink: 0;
  }

  .plate-sand { background: var(--sec-sand); }
  .plate-rose { background: var(--sec-rose); }
  .plate-lavender { background: var(--sec-lavender); }
  .plate-sage { background: var(--sec-sage); }

  /* Typography helpers */
  p { margin: 0 0 0.75rem; }
  p:last-child { margin-bottom: 0; }
  .muted { color: var(--ink-muted); }
  .small { font-size: 0.875rem; }
  .tnum { font-variant-numeric: tabular-nums lining-nums; }

  a {
    color: var(--link);
    text-decoration-thickness: 1px;
    text-underline-offset: 2px;
  }

  a:hover {
    text-decoration-thickness: 2px;
  }

  code {
    font-family: var(--font-mono);
    font-size: 0.875em;
    background: var(--code-plate);
    color: var(--code-ink);
    padding: 0.12rem 0.38rem;
    border-radius: 6px;
  }

  /* "Line-and-Stop" Status Banners */
  .banner {
    display: flex;
    align-items: flex-start;
    gap: 0.65rem;
    padding: 0.85rem 1rem;
    border-radius: 12px;
    margin-bottom: 1.25rem;
    font-size: 0.9375rem;
    line-height: 1.45;
  }

  .banner svg {
    flex-shrink: 0;
    margin-top: 0.1rem;
  }

  .banner-ok {
    background: var(--ok-bg);
    color: var(--ok-ink);
    border-inline-start: 3px solid var(--rail-ok);
  }

  .banner-err {
    background: var(--err-bg);
    color: var(--err-ink);
    border-inline-start: 3px solid var(--rail-err);
  }

  .banner-info {
    background: var(--info-bg);
    color: var(--info-ink);
    border-inline-start: 3px solid var(--rail-info);
  }

  .banner-split {
    align-items: center;
    justify-content: space-between;
    gap: 1rem;
    flex-wrap: wrap;
  }

  .banner-content {
    display: flex;
    align-items: flex-start;
    gap: 0.65rem;
    flex: 1;
    min-width: 240px;
  }

  /* Constrained Google Play badge with subtle diagonal "SOON" ribbon */
  .play-badge-wrap {
    position: relative;
    display: inline-block;
    height: 42px;
    border-radius: 7px;
    overflow: hidden;
    flex-shrink: 0;
    line-height: 0;
    border: 1px solid rgba(255, 255, 255, 0.14);
  }

  .play-badge-wrap img {
    display: block;
    height: 100%;
    width: auto;
    opacity: 0.82;
    filter: saturate(0.85);
  }

  .play-ribbon {
    position: absolute;
    top: 7px;
    right: -19px;
    width: 68px;
    padding: 2px 0;
    background: #E05B44;
    color: #FFFFFF;
    font-size: 0.52rem;
    font-weight: 700;
    letter-spacing: 0.09em;
    line-height: 1.25;
    text-align: center;
    text-transform: uppercase;
    transform: rotate(38deg);
    pointer-events: none;
  }

  /* Forms & Controls */
  .field {
    display: flex;
    flex-direction: column;
    gap: 0.35rem;
    margin-bottom: 1rem;
  }

  .field-grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(165px, 1fr));
    gap: 0.85rem;
    margin-bottom: 1rem;
  }

  .field-grid .field {
    margin-bottom: 0;
  }

  .dashboard-picker {
    border: 0;
    padding: 0;
    margin: 0;
    min-width: 0;
  }

  .dashboard-picker legend {
    font-size: 0.875rem;
    font-weight: 550;
    color: var(--ink-heading);
  }

  .dashboard-picker p {
    margin: 0.3rem 0 0.6rem;
  }

  .dashboard-option {
    display: flex;
    align-items: flex-start;
    gap: 0.65rem;
    padding: 0.75rem;
    border: 1px solid var(--hairline-strong);
    border-radius: 12px;
    cursor: pointer;
  }

  .dashboard-option:has(input:checked) {
    border-color: var(--focus);
    background: var(--surface-inset);
  }

  .dashboard-option input {
    width: 1rem;
    height: 1rem;
    min-height: 0;
    flex: none;
    margin: 0.2rem 0 0;
    padding: 0;
  }

  .dashboard-option-content {
    display: grid;
    gap: 0.3rem;
  }

  .dashboard-option svg {
    width: min(100%, 140px);
  }

  .dashboard-preview-cutout {
    stroke: var(--surface-inset);
  }

  label {
    font-size: 0.875rem;
    font-weight: 550;
    color: var(--ink-heading);
  }

  .hint {
    font-size: 0.8rem;
    color: var(--ink-muted);
  }

  input, select {
    width: 100%;
    min-height: 46px;
    padding: 0.6rem 0.85rem;
    border-radius: 12px;
    border: 1px solid var(--hairline-strong);
    background: var(--surface-inset);
    color: var(--ink-heading);
    font: inherit;
    font-size: max(1rem, 1em);
    font-variant-numeric: tabular-nums lining-nums;
    transition: border-color 150ms ease, background-color 150ms ease;
  }

  input:hover, select:hover {
    border-color: var(--ink-muted);
  }

  input:user-invalid, select:user-invalid {
    border-color: var(--rail-err);
  }

  select, select::picker(select) {
    appearance: base-select;
  }

  select::picker(select) {
    background: var(--surface);
    color: var(--ink-heading);
    border: 1px solid var(--hairline-strong);
    border-radius: 12px;
    padding: 0.35rem;
  }

  select option {
    padding: 0.5rem 0.65rem;
    border-radius: 8px;
    color: var(--ink-heading);
  }

  select option:hover {
    background: var(--surface-inset);
  }

  /* Focus ring */
  :focus-visible {
    outline: 2px solid var(--focus);
    outline-offset: 2px;
  }

  /* Pill Buttons */
  #preferences-feedback[hidden],
  #retry-preferences[hidden],
  #save-preferences[hidden],
  .copy-button[hidden] {
    display: none;
  }

  .btn {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 0.45rem;
    min-height: 44px;
    padding: 0.55rem 1.25rem;
    border-radius: 999px;
    border: 1px solid transparent;
    font: inherit;
    font-size: 0.925rem;
    font-weight: 550;
    letter-spacing: -0.005em;
    text-decoration: none;
    cursor: pointer;
    transition: background-color 150ms ease, border-color 150ms ease, transform 120ms ease;
    white-space: nowrap;
  }

  .btn:active {
    transform: scale(0.985);
  }

  .btn-primary {
    background: var(--primary);
    color: var(--on-primary);
  }

  .btn-primary:hover {
    background: var(--primary-hover);
  }

  .btn-ink {
    background: var(--secondary-btn);
    color: var(--on-secondary-btn);
  }

  .btn-ink:hover {
    opacity: 0.92;
  }

  .btn-outline {
    background: transparent;
    color: var(--ink-heading);
    border-color: var(--hairline-strong);
  }

  .btn-outline:hover {
    background: var(--surface-inset);
  }

  .btn-danger {
    background: var(--danger-bg);
    color: var(--danger-ink);
    border-color: var(--danger-border);
  }

  .btn-danger:hover {
    background: var(--danger-hover);
    border-color: var(--rail-err);
  }

  .btn-sm {
    min-height: 38px;
    padding: 0.35rem 0.95rem;
    font-size: 0.85rem;
  }

  .actions {
    display: flex;
    gap: 0.75rem;
    flex-wrap: wrap;
    margin-top: 1.15rem;
  }

  /* Pairing QR & Sage Code Plate */
  .qr-card {
    display: flex;
    gap: 1.25rem;
    align-items: center;
    flex-wrap: wrap;
    padding: 1rem;
    border-radius: 14px;
    background: var(--surface-inset);
    border: 1px solid var(--hairline);
  }

  .qr-svg {
    width: 172px;
    height: 172px;
    background: #FFFFFF;
    padding: 10px;
    border-radius: 12px;
    border: 1px solid rgba(72, 68, 62, 0.14);
    flex-shrink: 0;
  }

  .qr-svg svg {
    width: 100%;
    height: 100%;
    display: block;
  }

  .qr-details {
    flex: 1;
    min-width: 210px;
  }

  .code-row {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.6rem;
    margin: 0 0 0.65rem;
  }

  .code-plate {
    display: inline-block;
    background: var(--code-plate);
    color: var(--code-ink);
    padding: 0.45rem 0.9rem;
    border-radius: 10px;
    border: 1px solid var(--hairline);
    margin: 0;
  }

  .copy-wrap {
    display: inline-flex;
    align-items: center;
    gap: 0.45rem;
  }

  .copy-button {
    min-inline-size: 2.25rem;
    min-block-size: 2.25rem;
  }

  .copy-button .copy-icon-done {
    display: none;
  }

  .copy-button[data-copied] {
    background: var(--ok-bg);
    color: var(--ok-ink);
    border-color: transparent;
  }

  .copy-button[data-copied] .copy-icon-idle {
    display: none;
  }

  .copy-button[data-copied] .copy-icon-done {
    display: inline-flex;
  }

  .copy-button[data-failed] {
    background: var(--err-bg);
    color: var(--err-ink);
    border-color: transparent;
  }

  .copy-tip {
    font-size: 0.8rem;
    font-weight: 550;
    color: var(--ok-ink);
    opacity: 0;
    transition: opacity 0.15s ease;
  }

  .copy-button[data-copied] + .copy-tip,
  .copy-button[data-failed] + .copy-tip {
    opacity: 1;
  }

  .copy-button[data-failed] + .copy-tip {
    color: var(--err-ink);
  }

  .code-display {
    font-family: var(--font-mono);
    font-size: 1.45rem;
    font-weight: 700;
    letter-spacing: 0.14em;
    font-variant-numeric: tabular-nums lining-nums;
    margin: 0;
  }

  /* Device List */
  .device-list {
    list-style: none;
    padding: 0;
    margin: 0;
  }

  .device-item {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 1rem;
    padding: 0.85rem 0;
    border-bottom: 1px solid var(--hairline);
    flex-wrap: wrap;
  }

  .device-item:first-child {
    padding-top: 0.15rem;
  }

  .device-item:last-child {
    border-bottom: none;
    padding-bottom: 0.15rem;
  }

  .device-meta {
    display: flex;
    align-items: center;
    gap: 0.75rem;
  }

  .status-pill {
    display: inline-flex;
    align-items: center;
    gap: 0.35rem;
    font-size: 0.75rem;
    font-weight: 550;
    padding: 0.15rem 0.55rem;
    border-radius: 999px;
    background: var(--ok-bg);
    color: var(--ok-ink);
    margin-inline-start: 0.4rem;
    vertical-align: middle;
  }

  .status-pill-muted {
    background: var(--surface-inset);
    color: var(--ink-muted);
  }

  .dot {
    width: 6px;
    height: 6px;
    border-radius: 999px;
    background: currentColor;
  }

  .empty-state {
    padding: 0.85rem 1rem;
    border-radius: 12px;
    background: var(--surface-inset);
    border: 1px dashed var(--hairline-strong);
    color: var(--ink-muted);
    font-size: 0.9rem;
  }

  /* Footer */
  .site-footer {
    margin-top: 2rem;
    padding-top: 1.25rem;
    border-top: 1px solid var(--hairline);
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 0.75rem;
    flex-wrap: wrap;
    font-size: 0.825rem;
    color: var(--ink-muted);
  }

  /* Steps list for /docs */
  .steps {
    padding-inline-start: 1.25rem;
    margin: 0.5rem 0 0;
  }

  .steps li {
    margin-bottom: 0.55rem;
    padding-inline-start: 0.25rem;
  }

  .steps li:last-child {
    margin-bottom: 0;
  }

  .kv-list {
    list-style: none;
    padding: 0;
    margin: 0;
  }

  .kv-list li {
    padding: 0.65rem 0;
    border-bottom: 1px solid var(--hairline);
  }

  .kv-list li:first-child { padding-top: 0; }
  .kv-list li:last-child { border-bottom: none; padding-bottom: 0; }

  /* Wider container for /docs so the 5-step screenshot row breathes comfortably */
  @media (min-width: 820px) {
    .page-wide {
      max-width: 960px;
    }
  }

  /* App Setup Flow screenshots */
  .flow-grid {
    display: flex;
    gap: 0.9rem;
    overflow-x: auto;
    scroll-snap-type: x mandatory;
    padding-bottom: 0.5rem;
    -webkit-overflow-scrolling: touch;
  }

  .flow-step {
    flex: 0 0 185px;
    scroll-snap-align: start;
    margin: 0;
    display: flex;
    flex-direction: column;
    gap: 0.55rem;
  }

  @media (min-width: 560px) {
    .flow-grid {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      overflow-x: visible;
      padding-bottom: 0;
    }

    .flow-step {
      flex: none;
    }
  }

  @media (min-width: 820px) {
    .flow-grid {
      grid-template-columns: repeat(5, minmax(0, 1fr));
      gap: 0.85rem;
    }
  }

  .flow-shot-link {
    display: block;
    border-radius: 14px;
    overflow: hidden;
    border: 1px solid var(--hairline-strong);
    background: var(--surface-inset);
    transition: border-color 160ms ease, transform 200ms cubic-bezier(0.22, 1, 0.36, 1);
  }

  .flow-shot-link:hover {
    border-color: var(--primary);
  }

  .flow-shot-link picture,
  .flow-shot-link img {
    display: block;
    width: 100%;
    height: auto;
    aspect-ratio: 560 / 1250;
  }

  .flow-caption {
    display: flex;
    flex-direction: column;
    gap: 0.15rem;
  }

  .flow-caption strong {
    font-size: 0.875rem;
    font-weight: 550;
    color: var(--ink-heading);
    line-height: 1.25;
  }

  .flow-step-num {
    display: inline-block;
    font-size: 0.72rem;
    font-weight: 600;
    font-variant-numeric: tabular-nums lining-nums;
    color: var(--ink-muted);
    margin-inline-end: 0.3rem;
  }

  .flow-caption span {
    font-size: 0.78rem;
    line-height: 1.35;
    color: var(--ink-muted);
  }

  /* Pure-CSS :target lightbox (zero JS, strict CSP compatible) */
  .lightbox {
    position: fixed;
    inset: 0;
    z-index: 50;
    display: none;
    align-items: center;
    justify-content: center;
    padding: 1.5rem;
  }

  .lightbox:target {
    display: flex;
  }

  .lightbox-backdrop {
    position: absolute;
    inset: 0;
    background: rgba(15, 15, 14, 0.84);
  }

  .lightbox-frame {
    position: relative;
    z-index: 1;
    max-width: min(360px, 90vw);
    max-height: 88vh;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 0.75rem;
  }

  .lightbox-frame img {
    display: block;
    max-height: 76vh;
    width: auto;
    max-width: 100%;
    border-radius: 18px;
    border: 1px solid rgba(239, 235, 228, 0.25);
  }

  .lightbox-meta {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 1rem;
    width: 100%;
    color: #EFEBE4;
    font-size: 0.9rem;
  }

  .lightbox-close {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    min-height: 36px;
    padding: 0.25rem 0.9rem;
    border-radius: 999px;
    border: 1px solid rgba(239, 235, 228, 0.35);
    color: #EFEBE4;
    text-decoration: none;
    font-size: 0.85rem;
    font-weight: 550;
    background: rgba(30, 29, 28, 0.9);
  }

  .lightbox-close:hover {
    background: rgba(50, 45, 40, 0.95);
    text-decoration: none;
  }

  /* Landing page (GET /) */
  .hero {
    padding: 1.5rem 0 2rem;
    text-align: center;
  }

  .hero-badge {
    display: inline-flex;
    align-items: center;
    gap: 0.45rem;
    padding: 0.32rem 0.9rem;
    border-radius: 999px;
    background: var(--android-bg);
    color: var(--android-ink);
    border: 1px solid var(--android-border);
    font-size: 0.8rem;
    font-weight: 550;
    margin-bottom: 1.15rem;
  }

  .hero-badge svg {
    color: var(--android-icon);
    flex-shrink: 0;
  }

  .hero h1,
  .hero h2 {
    margin: 0 auto 0.85rem;
    max-width: 18ch;
    font-size: clamp(2rem, 5vw, 2.75rem);
    font-weight: 500;
    letter-spacing: -0.03em;
    line-height: 1.08;
    color: var(--ink-heading);
  }

  .hero-lead {
    margin: 0 auto;
    max-width: 52ch;
    font-size: 1.05rem;
    line-height: 1.55;
    color: var(--ink-muted);
  }

  .hero-actions {
    display: flex;
    justify-content: center;
    align-items: center;
    gap: 0.75rem;
    flex-wrap: wrap;
    margin-top: 1.5rem;
  }

  .feature-grid {
    display: grid;
    grid-template-columns: 1fr;
    gap: 1rem;
    margin-bottom: 1.25rem;
  }

  @media (min-width: 680px) {
    .feature-grid {
      grid-template-columns: repeat(3, minmax(0, 1fr));
    }
  }

  .feature-card {
    background: var(--surface);
    border: 1px solid var(--hairline);
    border-radius: 16px;
    padding: 1.25rem;
    display: flex;
    flex-direction: column;
    gap: 0.75rem;
  }

  .feature-card h3 {
    margin: 0;
    font-size: 1.025rem;
    font-weight: 550;
    letter-spacing: -0.015em;
    color: var(--ink-heading);
  }

  .feature-card p {
    margin: 0;
    font-size: 0.885rem;
    line-height: 1.5;
    color: var(--ink-muted);
  }

  .footer-links {
    display: flex;
    align-items: center;
    gap: 1rem;
    flex-wrap: wrap;
  }

  .works-with-badge {
    display: inline-flex;
    align-items: center;
    line-height: 0;
    border-radius: 6px;
    transition: opacity 160ms ease, transform 160ms ease;
  }

  .works-with-badge:hover {
    opacity: 0.88;
  }

  .works-with-badge img {
    display: block;
    height: 30px;
    width: auto;
  }

  /* Canonical visually-hidden utility (keeps inputs accessible to keyboard & screen readers) */
  .visually-hidden {
    position: absolute;
    clip-path: inset(50%);
    overflow: hidden;
    width: 1px;
    height: 1px;
    margin: -1px;
    padding: 0;
    border: 0;
    white-space: nowrap;
  }

  /* Pure-CSS checkbox toggle Coming Soon banner + smooth slide-down + sparkle/confetti burst */
  .soon-collapse {
    display: grid;
    grid-template-rows: 0fr;
    opacity: 0;
    margin: 0 auto;
    max-width: 580px;
    pointer-events: none;
    transition:
      grid-template-rows 340ms cubic-bezier(0.22, 1, 0.36, 1),
      opacity 260ms ease,
      margin-top 340ms cubic-bezier(0.22, 1, 0.36, 1);
  }

  .soon-collapse > .soon-inner {
    overflow: hidden;
  }

  .soon-banner {
    position: relative;
    overflow: hidden;
    padding: 0.95rem 1.1rem;
    border-radius: 14px;
    background: var(--code-plate);
    color: var(--code-ink);
    border: 1px solid var(--hairline-strong);
    border-inline-start: 3px solid var(--primary);
    text-align: left;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 0.85rem;
    flex-wrap: wrap;
  }

  #coming-soon-toggle:checked ~ .soon-collapse {
    grid-template-rows: 1fr;
    opacity: 1;
    margin-top: 1.35rem;
    pointer-events: auto;
  }

  #coming-soon-toggle:focus-visible ~ .hero-actions label[for="coming-soon-toggle"] {
    outline: 2px solid var(--focus);
    outline-offset: 2px;
  }

  .soon-body {
    position: relative;
    z-index: 2;
    display: flex;
    align-items: flex-start;
    gap: 0.65rem;
    flex: 1;
    min-width: 220px;
    font-size: 0.92rem;
    line-height: 1.45;
  }

  .soon-sparkle {
    flex-shrink: 0;
    color: var(--primary);
    margin-top: 0.1rem;
  }

  .soon-dismiss {
    position: relative;
    z-index: 2;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    min-height: 32px;
    padding: 0.2rem 0.75rem;
    border-radius: 999px;
    border: 1px solid var(--hairline-strong);
    color: var(--code-ink);
    text-decoration: none;
    font-size: 0.8rem;
    font-weight: 550;
    background: transparent;
    cursor: pointer;
  }

  .soon-dismiss:hover {
    background: var(--surface);
    text-decoration: none;
  }

  .confetti-burst {
    position: absolute;
    inset: 0;
    pointer-events: none;
    z-index: 1;
  }

  .confetti-burst i {
    position: absolute;
    top: 50%;
    left: 50%;
    width: 7px;
    height: 7px;
    border-radius: 2px;
    opacity: 0;
  }

  .confetti-burst i:nth-child(1) { background: #E05B44; --dx: -165px; --dy: -44px; --rot: 140deg; }
  .confetti-burst i:nth-child(2) { background: #D9C3A0; --dx: -120px; --dy: -56px; --rot: -180deg; border-radius: 999px; }
  .confetti-burst i:nth-child(3) { background: #CDC6DD; --dx: -78px; --dy: -48px; --rot: 220deg; }
  .confetti-burst i:nth-child(4) { background: #469633; --dx: -34px; --dy: -62px; --rot: -150deg; border-radius: 999px; }
  .confetti-burst i:nth-child(5) { background: #3674FF; --dx: 18px; --dy: -58px; --rot: 195deg; }
  .confetti-burst i:nth-child(6) { background: #FF8A75; --dx: 64px; --dy: -50px; --rot: -210deg; border-radius: 999px; }
  .confetti-burst i:nth-child(7) { background: #D4B5A8; --dx: 112px; --dy: -54px; --rot: 165deg; }
  .confetti-burst i:nth-child(8) { background: #E05B44; --dx: 162px; --dy: -42px; --rot: -175deg; }
  .confetti-burst i:nth-child(9) { background: #D9C3A0; --dx: -145px; --dy: 36px; --rot: 120deg; border-radius: 999px; }
  .confetti-burst i:nth-child(10) { background: #3674FF; --dx: -88px; --dy: 42px; --rot: -135deg; }
  .confetti-burst i:nth-child(11) { background: #469633; --dx: 84px; --dy: 40px; --rot: 155deg; border-radius: 999px; }
  .confetti-burst i:nth-child(12) { background: #CDC6DD; --dx: 148px; --dy: 34px; --rot: -160deg; }

  @keyframes tc-confetti-pop {
    0% {
      opacity: 0;
      transform: translate(-50%, -50%) scale(0.4) rotate(0deg);
    }
    20% {
      opacity: 1;
    }
    100% {
      opacity: 0;
      transform: translate(calc(-50% + var(--dx)), calc(-50% + var(--dy))) scale(1.1) rotate(var(--rot));
    }
  }

  @keyframes tc-sparkle-twinkle {
    0%, 100% { transform: scale(1) rotate(0deg); }
    35% { transform: scale(1.22) rotate(14deg); }
    70% { transform: scale(0.95) rotate(-8deg); }
  }

  /* Subtle arrow nudge on header nav buttons */
  .btn svg.icon-arrow-right,
  .btn svg.icon-arrow-left {
    transition: translate 160ms cubic-bezier(0.22, 1, 0.36, 1);
  }

  /* Declarative zero-JS destructive action confirmation */
  .confirm-details {
    margin-top: 1.15rem;
  }

  .confirm-details summary {
    list-style: none;
  }

  .confirm-details summary::-webkit-details-marker {
    display: none;
  }

  .confirm-details[open] summary {
    background: var(--danger-hover);
    border-color: var(--rail-err);
  }

  .confirm-panel {
    margin-top: 0.85rem;
    padding: 1rem;
    border-radius: 12px;
    background: var(--err-bg);
    color: var(--err-ink);
    border: 1px solid var(--danger-border);
    border-inline-start: 3px solid var(--rail-err);
    font-size: 0.9rem;
    line-height: 1.45;
  }

  .confirm-panel .actions {
    margin-top: 0.85rem;
  }

  .btn-danger-solid {
    background: #B23A26;
    color: #FFFFFF;
    border-color: #B23A26;
  }

  .btn-danger-solid:hover {
    background: #962F1E;
    border-color: #962F1E;
  }

  /* Keyframes (used strictly inside prefers-reduced-motion: no-preference) */
  @keyframes tc-card-enter {
    from {
      opacity: 0;
      translate: 0 10px;
    }
    to {
      opacity: 1;
      translate: 0 0;
    }
  }

  @keyframes tc-banner-enter {
    from {
      opacity: 0;
      translate: 0 -6px;
    }
    to {
      opacity: 1;
      translate: 0 0;
    }
  }

  @keyframes tc-qr-reveal {
    from {
      opacity: 0;
      scale: 0.97;
    }
    to {
      opacity: 1;
      scale: 1;
    }
  }

  @keyframes tc-dot-breathe {
    0%, 100% { opacity: 1; }
    50% { opacity: 0.45; }
  }

  /* Opt-in motion & cross-document view transitions (respects reduced motion) */
  @media (prefers-reduced-motion: no-preference) {
    @view-transition {
      navigation: auto;
    }

    .card {
      animation: tc-card-enter 340ms cubic-bezier(0.22, 1, 0.36, 1) backwards;
    }

    main > .card:nth-of-type(1) { animation-delay: 20ms; }
    main > .card:nth-of-type(2) { animation-delay: 65ms; }
    main > .card:nth-of-type(3) { animation-delay: 110ms; }
    main > .card:nth-of-type(4) { animation-delay: 155ms; }

    .banner {
      animation: tc-banner-enter 260ms cubic-bezier(0.22, 1, 0.36, 1) backwards;
    }

    .qr-card {
      animation: tc-qr-reveal 280ms cubic-bezier(0.22, 1, 0.36, 1) backwards;
    }

    .confirm-details[open] .confirm-panel {
      animation: tc-banner-enter 220ms cubic-bezier(0.22, 1, 0.36, 1) backwards;
    }

    .status-pill:not(.status-pill-muted) .dot {
      animation: tc-dot-breathe 3s ease-in-out infinite;
    }

    .btn:hover {
      translate: 0 -1px;
    }

    .btn:active {
      translate: 0 0;
      scale: 0.98;
    }

    .btn:hover svg.icon-arrow-right {
      translate: 3px 0;
    }

    .btn:hover svg.icon-arrow-left {
      translate: -3px 0;
    }

    .brand-mark {
      transition: transform 200ms cubic-bezier(0.22, 1, 0.36, 1), border-color 160ms ease;
    }

    .brand:hover .brand-mark {
      transform: scale(1.04);
      border-color: var(--hairline-strong);
    }

    .qr-svg {
      transition: transform 220ms cubic-bezier(0.22, 1, 0.36, 1);
    }

    .qr-svg:hover {
      transform: scale(1.025);
    }

    .flow-shot-link:hover {
      transform: translateY(-2px);
    }

    .lightbox:target .lightbox-frame {
      animation: tc-qr-reveal 220ms cubic-bezier(0.22, 1, 0.36, 1) backwards;
    }

    #coming-soon-toggle:checked ~ .soon-collapse .soon-sparkle {
      animation: tc-sparkle-twinkle 900ms ease-in-out 180ms 1;
    }

    #coming-soon-toggle:checked ~ .soon-collapse .confetti-burst i {
      animation: tc-confetti-pop 950ms cubic-bezier(0.16, 1, 0.3, 1) 140ms both;
    }

    #coming-soon-toggle:checked ~ .soon-collapse .confetti-burst i:nth-child(2n) {
      animation-delay: 200ms;
    }

    #coming-soon-toggle:checked ~ .soon-collapse .confetti-burst i:nth-child(3n) {
      animation-delay: 250ms;
    }
  }
`;

/**
 * Official TRMNL Companion heart + TRMNL glyph mark (synced from Android app
 * `project-resources/app-icon/companion_heart_trimmed_*.svg`).
 * Uses `currentColor` for the painted strokes/fills so it adapts to light/dark themes.
 */
export const COMPANION_LOGO_SVG = `<svg width="30" height="30" viewBox="91 89 335 335" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
  <defs>
    <mask id="tc-cutout">
      <rect x="0" y="0" width="512" height="512" fill="#FFFFFF"/>
      <circle cx="338" cy="336" r="108" fill="#000000"/>
      <circle cx="338" cy="336" r="88" fill="#FFFFFF"/>
      <g transform="translate(275.6, 272.82) scale(0.78)" fill="#000000">
        <path fill-rule="evenodd" clip-rule="evenodd" d="M43.2322 11.3438L85.6168 27.238L77.7459 48.227L35.3613 32.3328L43.2322 11.3438Z"/>
        <path fill-rule="evenodd" clip-rule="evenodd" d="M111.192 6.1543L125.192 49.2018L103.875 56.1345L89.875 13.0871L111.192 6.1543Z"/>
        <path fill-rule="evenodd" clip-rule="evenodd" d="M157.61 56.0687L132.682 93.8538L113.971 81.5097L138.898 43.7246L157.61 56.0687Z"/>
        <path fill-rule="evenodd" clip-rule="evenodd" d="M147.533 123.467L102.449 127.537L100.434 105.211L145.517 101.141L147.533 123.467Z"/>
        <path fill-rule="evenodd" clip-rule="evenodd" d="M88.5488 157.611L57.2578 124.901L73.4561 109.406L104.747 142.116L88.5488 157.611Z"/>
        <path fill-rule="evenodd" clip-rule="evenodd" d="M25.0723 132.802L31.1366 87.9434L53.3508 90.9465L47.2866 135.805L25.0723 132.802Z"/>
        <path fill-rule="evenodd" clip-rule="evenodd" d="M4.9082 67.6828L43.7612 44.4551L55.2637 63.6953L16.4107 86.923L4.9082 67.6828Z"/>
      </g>
    </mask>
  </defs>
  <g mask="url(#tc-cutout)">
    <path d="M 256 392 C 256 392 108 300 108 196 C 108 142 150 106 196 106 C 224 106 244 122 256 144 C 268 122 288 106 316 106 C 362 106 404 142 404 196 C 404 300 256 392 256 392 Z" fill="none" stroke="currentColor" stroke-width="34" stroke-linecap="round" stroke-linejoin="round"/>
    <circle cx="338" cy="336" r="88" fill="currentColor"/>
  </g>
</svg>`;

/** Standalone favicon SVG with automatic light/dark adaptation. */
export const COMPANION_FAVICON_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512">
  <style>
    rect.bg { fill: #E05B44; }
    path.ink, circle.ink { stroke: #FFFFFF; fill: #FFFFFF; }
    path.ink { fill: none; }
    circle.ink { stroke: none; }
  </style>
  <rect class="bg" width="512" height="512" rx="112"/>
  <defs>
    <mask id="tc-fav-cutout">
      <rect x="0" y="0" width="512" height="512" fill="#FFFFFF"/>
      <circle cx="338" cy="336" r="108" fill="#000000"/>
      <circle cx="338" cy="336" r="88" fill="#FFFFFF"/>
      <g transform="translate(275.6, 272.82) scale(0.78)" fill="#000000">
        <path fill-rule="evenodd" clip-rule="evenodd" d="M43.2322 11.3438L85.6168 27.238L77.7459 48.227L35.3613 32.3328L43.2322 11.3438Z"/>
        <path fill-rule="evenodd" clip-rule="evenodd" d="M111.192 6.1543L125.192 49.2018L103.875 56.1345L89.875 13.0871L111.192 6.1543Z"/>
        <path fill-rule="evenodd" clip-rule="evenodd" d="M157.61 56.0687L132.682 93.8538L113.971 81.5097L138.898 43.7246L157.61 56.0687Z"/>
        <path fill-rule="evenodd" clip-rule="evenodd" d="M147.533 123.467L102.449 127.537L100.434 105.211L145.517 101.141L147.533 123.467Z"/>
        <path fill-rule="evenodd" clip-rule="evenodd" d="M88.5488 157.611L57.2578 124.901L73.4561 109.406L104.747 142.116L88.5488 157.611Z"/>
        <path fill-rule="evenodd" clip-rule="evenodd" d="M25.0723 132.802L31.1366 87.9434L53.3508 90.9465L47.2866 135.805L25.0723 132.802Z"/>
        <path fill-rule="evenodd" clip-rule="evenodd" d="M4.9082 67.6828L43.7612 44.4551L55.2637 63.6953L16.4107 86.923L4.9082 67.6828Z"/>
      </g>
    </mask>
  </defs>
  <g mask="url(#tc-fav-cutout)">
    <path class="ink" d="M 256 392 C 256 392 108 300 108 196 C 108 142 150 106 196 106 C 224 106 244 122 256 144 C 268 122 288 106 316 106 C 362 106 404 142 404 196 C 404 300 256 392 256 392 Z" stroke-width="34" stroke-linecap="round" stroke-linejoin="round"/>
    <circle class="ink" cx="338" cy="336" r="88"/>
  </g>
</svg>`;

export const WORKS_WITH_TRMNL_BADGE_HTML = `<a class="works-with-badge" href="https://trmnl.com" rel="noopener" aria-label="Works with TRMNL">
  <picture>
    <source srcset="/assets/trmnl-badge-works-with-light.svg" media="(prefers-color-scheme: dark)">
    <img src="/assets/trmnl-badge-works-with-dark.svg" alt="Works with TRMNL" height="30" decoding="async">
  </picture>
</a>`;

export const ICONS = {
  /** Official TRMNL Companion heart + glyph mark */
  display: COMPANION_LOGO_SVG,
  sliders: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="4" y1="6" x2="20" y2="6"/><line x1="4" y1="12" x2="20" y2="12"/><line x1="4" y1="18" x2="20" y2="18"/><circle cx="9" cy="6" r="2" fill="currentColor"/><circle cx="15" cy="12" r="2" fill="currentColor"/><circle cx="11" cy="18" r="2" fill="currentColor"/></svg>`,
  qr: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="7" height="7" rx="1.2"/><rect x="14" y="3" width="7" height="7" rx="1.2"/><rect x="3" y="14" width="7" height="7" rx="1.2"/><path d="M14 14h3v3h-3zM18 18h3v3M14 20h2"/></svg>`,
  phone: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="6" y="2.5" width="12" height="19" rx="2.5"/><line x1="10.5" y1="18" x2="13.5" y2="18"/></svg>`,
  android: `<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M1,18q0.25-2.63 1.6-4.78t3.48-3.5L4.15,6.5Q3.93,6.15 4.04,5.75T4.5,5.15Q4.85,4.93 5.25,5.02q0.4,0.1 0.6,0.45l2,3.33Q8.8,8.4 9.84,8.2T12,8t2.16,0.2t1.99,0.6l2-3.33q0.2-0.35 0.6-0.45q0.4-0.1 0.75,0.13q0.35,0.2 0.45,0.6T19.85,6.5L17.93,9.73q2.13,1.35 3.48,3.5T23,18H1Zm17.01-3.79q0.04-0.44-0.24-0.86T17.1,12.8t-0.73,0.1Q16.05,13.13 16,13.55q-0.05,0.43 0.23,0.85q0.27,0.43 0.69,0.56t0.74-0.09t0.36-0.66ZM7.1,14.95q0.4-0.13 0.67-0.55q0.28-0.42 0.24-0.86T7.65,12.88T6.91,12.79T6.23,13.35Q5.95,13.77 6,14.2t0.38,0.65t0.73,0.1Z"/></svg>`,
  heart: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20s-7-4.5-7-10a4.2 4.2 0 0 1 7-3.1A4.2 4.2 0 0 1 19 10c0 5.5-7 10-7 10z"/></svg>`,
  sparkles: `<svg class="soon-sparkle" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3l1.9 5.3L19 10.2l-5.1 1.9L12 17.4l-1.9-5.3L5 10.2l5.1-1.9L12 3z"/><path d="M19 17l.9 2.1L22 20l-2.1.9L19 23l-.9-2.1L16 20l2.1-.9L19 17z"/><path d="M5 16l.7 1.6L7.3 18l-1.6.7L5 20.3l-.7-1.6L2.7 18l1.6-.7L5 16z"/></svg>`,
  shield: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3l7 3v5c0 4.5-3 8.2-7 10-4-1.8-7-5.5-7-10V6l7-3z"/><path d="M9 12l2 2 4-4"/></svg>`,
  helpCircle: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.6 2.6 0 0 1 5 .9c0 1.6-2.5 2-2.5 3.4"/><circle cx="12" cy="17.2" r="0.6" fill="currentColor"/></svg>`,
  messageCircle: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 11.5a8.5 8.5 0 0 1-8.5 8.5 8.4 8.4 0 0 1-3.8-.9L3 20.5l1.4-5.2a8.5 8.5 0 1 1 16.6-3.8z"/></svg>`,
  checkCircle: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M8.5 12.5l2.3 2.3 4.7-5"/></svg>`,
  copy: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>`,
  sync: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 10a8 8 0 0 0-13.7-4.4L4 8m0-4v4h4m-4 6a8 8 0 0 0 13.7 4.4L20 16m0 4v-4h-4"/></svg>`,
  alertCircle: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><line x1="12" y1="8" x2="12" y2="12.5"/><circle cx="12" cy="16" r="0.6" fill="currentColor"/></svg>`,
  arrowRight: `<svg class="icon-arrow-right" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>`,
  arrowLeft: `<svg class="icon-arrow-left" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 12H5M11 18l-6-6 6-6"/></svg>`,
} as const;
