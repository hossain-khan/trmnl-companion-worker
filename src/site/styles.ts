export const SITE_CSS = `
  .download-badges { display:flex; flex-wrap:wrap; align-items:center; gap:.6rem; }
  .github-release-badge {
    display:inline-flex;
    align-items:center;
    box-sizing:border-box;
    gap:.45rem;
    min-height:42px;
    padding:.25rem .65rem;
    border:1px solid #808080;
    border-radius:7px;
    background:#171717;
    color:#fff;
    text-decoration:none;
    line-height:1.15;
  }
  .github-release-badge:hover { background:#333; color:#fff; text-decoration:none; }
  .github-release-badge:focus-visible { outline:2px solid var(--ink-heading); outline-offset:3px; }
  .github-release-badge img { display:block; filter:invert(1); }
  .github-release-badge span { display:grid; }
  .github-release-badge small { font-size:.66rem; }
  .github-release-badge strong { font-size:.9rem; }
  .site-brand { display:flex; align-items:center; gap:.7rem; color:var(--ink-heading); text-decoration:none; }
  .site-brand:hover { text-decoration:none; }
  .site-brand svg { width:2rem; height:2rem; flex-shrink:0; }
  .site-brand span { display:grid; gap:.1rem; }
  .site-brand strong { font-size:1.15rem; font-weight:500; letter-spacing:-.025em; line-height:1.15; color:var(--ink-heading); }
  .site-brand small { color:var(--ink-muted); font-size:.82rem; }
  .top-nav { display:flex; align-items:center; gap:1rem; font-size:.9rem; }
  .eyebrow { margin:0; font-size:.8rem; font-weight:550; letter-spacing:.02em; color:var(--ink-muted); }
  .docs-intro { padding:1rem 0 1.75rem; }
  .docs-intro h1 { margin:.5rem 0 .85rem; font-size:clamp(1.9rem,4.5vw,2.5rem); font-weight:500; line-height:1.1; letter-spacing:-.03em; color:var(--ink-heading); }
  .docs-intro>p:not(.eyebrow) { max-width:56ch; margin:0; color:var(--ink-muted); font-size:1.05rem; line-height:1.55; }
  .source-actions { display:flex; flex-wrap:wrap; align-items:center; gap:.75rem; font-size:.9rem; }
  .dashboard-section,.open-source { margin:1.75rem 0 2.25rem; }
  .section-heading { margin-bottom:1rem; }
  .section-heading h2,.open-source h2 { margin:.3rem 0; font-size:clamp(1.35rem,3vw,1.65rem); font-weight:500; letter-spacing:-.025em; line-height:1.2; color:var(--ink-heading); }
  .section-heading>p:last-child,.open-source p { margin:.25rem 0 0; color:var(--ink-muted); font-size:.925rem; line-height:1.5; }
  .dashboard-grid { display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); gap:1rem; }
  .dashboard-card { min-width:0; overflow:hidden; border:1px solid var(--hairline); border-radius:16px; background:var(--surface); padding:.65rem; }
  .dashboard-card img { display:block; width:100%; aspect-ratio:5/3; object-fit:cover; border-radius:.55rem; }
  .dashboard-card h3 { margin:.65rem .25rem .2rem; font-size:1rem; font-weight:550; letter-spacing:-.015em; color:var(--ink-heading); }
  .dashboard-card p { margin:.15rem .25rem .2rem; color:var(--ink-muted); font-size:.85rem; line-height:1.45; }
  .preview-expand { display:inline-block; margin:.4rem .25rem .2rem; font-size:.85rem; }
  .feature-card a { font-size:.875rem; }
  .open-source { display:flex; align-items:center; justify-content:space-between; gap:2rem; border:1px solid var(--hairline); border-radius:16px; background:var(--surface); padding:1.25rem 1.5rem; }
  .nowrap { white-space:nowrap; }
  .footer-grid { display:grid; grid-template-columns:minmax(220px,1.7fr) repeat(3,minmax(0,1fr)); gap:1.5rem; width:100%; padding-bottom:1.25rem; text-align:left; }
  .footer-grid>div { display:flex; flex-direction:column; gap:.45rem; font-size:.85rem; }
  .footer-grid strong { font-weight:550; color:var(--ink-heading); }
  .footer-grid p { margin:.15rem 0 0; max-width:28ch; color:var(--ink-muted); line-height:1.5; }
  .footer-bottom { display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:.75rem 1.25rem; width:100%; padding-top:1rem; border-top:1px solid var(--hairline); }
  .footer-meta { font-size:.8rem; color:var(--ink-muted); }
  .docs-nav { display:flex; flex-wrap:wrap; gap:.55rem; margin-top:1.15rem; }
  .docs-nav a { border:1px solid var(--hairline); border-radius:999px; padding:.38rem .75rem; font-size:.85rem; text-decoration:none; }
  .card { scroll-margin-top:1rem; }
  .data-list { margin:0; } .data-list>div { display:grid; grid-template-columns:10rem 1fr; gap:1rem; padding:.85rem 0; border-top:1px solid var(--hairline); font-size:.9rem; }
  .data-list dt { font-weight:550; color:var(--ink-heading); } .data-list dd { margin:0; color:var(--ink-muted); line-height:1.5; }
  details { border-top:1px solid var(--hairline); padding:.8rem 0; font-size:.9rem; }
  details summary { list-style:none; display:flex; align-items:center; gap:.55rem; cursor:pointer; font-weight:550; color:var(--ink-heading); }
  details summary::-webkit-details-marker { display:none; }
  details summary::before { content:""; inline-size:1em; block-size:1em; flex-shrink:0; background-color:var(--ink-muted); mask:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%23000' stroke-width='2.2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M6 9l6 6 6-6'/%3E%3C/svg%3E") no-repeat center/contain; rotate:-90deg; }
  details[open]>summary::before { rotate:0deg; background-color:var(--primary); }
  details::details-content { interpolate-size:allow-keywords; overflow:clip; contain:layout; }
  details:not([open])::details-content { block-size:0; }
  details p { margin:.55rem 0 .15rem 1.55rem; color:var(--ink-muted); line-height:1.5; }
  @media (prefers-reduced-motion: no-preference) { details summary::before { transition:rotate .2s ease, background-color .2s ease; } details::details-content { transition:block-size .26s ease-in-out, content-visibility .26s ease-in-out; transition-behavior:allow-discrete; } }
  .compact { margin-top:1rem; } .compact .dashboard-card img { aspect-ratio:5/3; }
  @media(max-width:760px) { .dashboard-grid { grid-template-columns:1fr; } .footer-grid { grid-template-columns:repeat(2,minmax(0,1fr)); } .footer-brand { grid-column:1/-1; } .open-source { display:block; } .open-source .source-actions { margin-top:1rem; } }
  @media(max-width:520px) { .top-nav { gap:.5rem; font-size:.82rem; } .top-nav>a:nth-child(2) { display:none; } .data-list>div { grid-template-columns:1fr; gap:.3rem; } }
`;
