export const SITE_CSS = `
  .site-header { display:flex; align-items:center; justify-content:space-between; gap:1rem; padding:1rem 0 1.5rem; }
  .site-brand { display:flex; align-items:center; gap:.65rem; color:var(--ink-heading); text-decoration:none; }
  .site-brand svg { width:2rem; height:2rem; }
  .site-brand span { display:grid; gap:.1rem; }
  .site-brand small { color:var(--ink-muted); font-size:.75rem; }
  .top-nav { display:flex; align-items:center; gap:1rem; }
  .hero { padding:clamp(2.5rem,7vw,5rem) 0 3rem; max-width:800px; }
  .hero h1,.docs-intro h1 { max-width:15ch; margin:.7rem 0 1rem; font-size:clamp(2.3rem,6vw,4rem); line-height:1.05; letter-spacing:-.045em; }
  .hero-lead,.docs-intro>p:not(.eyebrow) { max-width:62ch; color:var(--ink-muted); font-size:1.12rem; line-height:1.6; }
  .hero-badges,.hero-actions,.source-actions { display:flex; flex-wrap:wrap; align-items:center; gap:.7rem; }
  .hero-badges span { border:1px solid var(--hairline); border-radius:999px; padding:.35rem .7rem; font-size:.8rem; color:var(--ink-muted); }
  .hero-actions { margin-top:1.5rem; }
  .hero-note { color:var(--ink-muted); font-size:.85rem; }
  .dashboard-section,.open-source { margin:2rem 0 3rem; }
  .section-heading { margin-bottom:1rem; }
  .section-heading h2,.open-source h2 { margin:.35rem 0; font-size:clamp(1.65rem,4vw,2.25rem); }
  .section-heading>p:last-child,.open-source p { color:var(--ink-muted); }
  .dashboard-grid { display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); gap:1rem; }
  .dashboard-card { min-width:0; overflow:hidden; border:1px solid var(--hairline); border-radius:1rem; background:var(--surface); padding:.65rem; }
  .dashboard-card img { display:block; width:100%; aspect-ratio:5/3; object-fit:cover; border-radius:.55rem; }
  .dashboard-card h3,.dashboard-card p { margin:.65rem .25rem .2rem; }
  .dashboard-card p { color:var(--ink-muted); font-size:.85rem; }
  .preview-expand { display:inline-block; margin:.45rem .25rem; font-size:.85rem; }
  .layout-strip { margin-top:1rem; padding:1rem; border:1px solid var(--hairline); border-radius:1rem; }
  .layout-strip>div { display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); gap:.75rem; margin-top:.7rem; }
  .layout-strip figure { margin:0; } .layout-strip img { width:100%; border-radius:.5rem; } .layout-strip figcaption { color:var(--ink-muted); font-size:.78rem; }
  .feature-grid { display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); gap:1rem; margin:2rem 0; }
  .feature-card,.open-source,.card { border:1px solid var(--hairline); border-radius:1rem; background:var(--surface); padding:1.25rem; }
  .feature-card h2 { font-size:1.1rem; margin:0 0 .5rem; } .feature-card p { color:var(--ink-muted); }
  .open-source { display:flex; align-items:center; justify-content:space-between; gap:2rem; margin-bottom:3rem; }
  .site-footer { border-top:1px solid var(--hairline); padding:1.5rem 0 2rem; }
  .footer-grid { display:grid; grid-template-columns:repeat(4,minmax(0,1fr)); gap:1.2rem; margin-bottom:1.5rem; }
  .footer-grid>div { display:flex; flex-direction:column; gap:.45rem; font-size:.85rem; } .footer-grid p { margin:.1rem 0; color:var(--ink-muted); }
  .docs-intro { padding:1.5rem 0 2rem; }
  .docs-nav { display:flex; flex-wrap:wrap; gap:.55rem; margin-top:1.25rem; }
  .docs-nav a { border:1px solid var(--hairline); border-radius:999px; padding:.4rem .7rem; text-decoration:none; }
  .card { margin:1rem 0; scroll-margin-top:1rem; }
  .card-head { margin-bottom:.75rem; } .card-head h2 { margin:.2rem 0; } .card-head p { color:var(--ink-muted); margin:.25rem 0; }
  .steps { display:grid; gap:.6rem; padding-left:1.4rem; }
  .flow-grid { display:grid; grid-template-columns:repeat(5,minmax(0,1fr)); gap:.8rem; }
  .flow-step { min-width:0; margin:0; } .flow-shot-link { display:block; overflow:hidden; border:1px solid var(--hairline); border-radius:.7rem; }
  .flow-shot-link img { display:block; width:100%; aspect-ratio:560/1138; object-fit:cover; }
  .flow-step figcaption { display:grid; gap:.2rem; padding-top:.45rem; font-size:.82rem; } .flow-step figcaption span { color:var(--ink-muted); }
  .data-list { margin:0; } .data-list>div { display:grid; grid-template-columns:10rem 1fr; gap:1rem; padding:.85rem 0; border-top:1px solid var(--hairline); }
  .data-list dt { font-weight:600; } .data-list dd { margin:0; color:var(--ink-muted); }
  details { border-top:1px solid var(--hairline); padding:.8rem 0; } details summary { cursor:pointer; font-weight:600; } details p { color:var(--ink-muted); }
  .compact { margin-top:1rem; } .compact .dashboard-card img { aspect-ratio:5/3; }
  .lightbox { display:none; position:fixed; z-index:20; inset:0; align-items:center; justify-content:center; padding:1rem; }
  .lightbox:target { display:flex; } .lightbox-backdrop { position:absolute; inset:0; background:rgba(10,15,22,.86); }
  .lightbox-frame { position:relative; z-index:1; width:min(100%,900px); padding:.75rem; border-radius:1rem; background:var(--surface); }
  .lightbox-frame img { display:block; width:100%; max-height:78vh; object-fit:contain; } .lightbox-close { display:block; text-align:right; padding:.5rem; }
  @media(max-width:760px) { .dashboard-grid,.feature-grid { grid-template-columns:1fr; } .dashboard-card img { aspect-ratio:5/3; } .flow-grid { grid-template-columns:repeat(2,minmax(0,1fr)); } .footer-grid { grid-template-columns:repeat(2,minmax(0,1fr)); } .open-source { display:block; } }
  @media(max-width:520px) { .site-header { align-items:flex-start; } .top-nav { gap:.5rem; font-size:.82rem; } .top-nav>a:nth-child(2) { display:none; } .data-list>div { grid-template-columns:1fr; gap:.3rem; } }
`;
