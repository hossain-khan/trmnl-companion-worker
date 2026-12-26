const SHARED_STYLESHEETS = ["/assets/css/theme.css", "/assets/css/components.css"] as const;

export function webStylesheetPaths(page?: "site" | "portal"): readonly string[] {
  return page ? [...SHARED_STYLESHEETS, `/assets/css/${page}.css`] : SHARED_STYLESHEETS;
}

export function webStylesheetLinks(page?: "site" | "portal"): string {
  return webStylesheetPaths(page)
    .map((href) => `<link rel="stylesheet" href="${href}">`)
    .join("\n");
}
