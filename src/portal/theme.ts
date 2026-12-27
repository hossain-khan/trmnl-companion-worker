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
  qr: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="5" height="5" rx="1"/><rect x="16" y="3" width="5" height="5" rx="1"/><rect x="3" y="16" width="5" height="5" rx="1"/><path d="M21 16h-3a2 2 0 0 0-2 2v3"/><path d="M21 21v.01"/><path d="M12 7v3a2 2 0 0 1-2 2H7"/><path d="M3 12h.01"/><path d="M12 3h.01"/><path d="M12 16v.01"/><path d="M16 12h1"/><path d="M21 12v.01"/><path d="M12 21v-1"/></svg>`,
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
