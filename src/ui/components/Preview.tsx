import type { PropsWithChildren } from "hono/jsx";

// The preview link targets this ID. The close links clear the CSS :target state.
export function Preview({
  id,
  label,
  closeHref,
  children,
}: PropsWithChildren<{
  id: string;
  label: string;
  closeHref: string;
}>) {
  return (
    <div
      class="lightbox"
      id={id}
      role="dialog"
      aria-modal="true"
      aria-label={label}
    >
      <a
        class="lightbox-backdrop"
        href={closeHref}
        aria-label="Close preview"
      />
      <div class="lightbox-frame">
        {children}
        <a class="lightbox-close" href={closeHref}>
          Close preview
        </a>
      </div>
    </div>
  );
}
