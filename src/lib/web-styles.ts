const THEME_LINKS = `<link rel="stylesheet" href="/assets/css/theme.css">
<link rel="stylesheet" href="/assets/css/components.css">`;

export function webStylesheetLinks(page?: "site" | "portal"): string {
  return page
    ? `${THEME_LINKS}
<link rel="stylesheet" href="/assets/css/${page}.css">`
    : THEME_LINKS;
}
