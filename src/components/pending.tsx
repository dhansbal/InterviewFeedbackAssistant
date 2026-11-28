"use client";

import { LoaderCircle } from "lucide-react";
import { useLinkStatus } from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useRef, useState, type ReactNode } from "react";
import { useFormStatus } from "react-dom";

/**
 * Put inside a <Link>: shows a spinner in place of `icon` while that link's
 * page is loading, so the click visibly registered.
 */
export function LinkIcon({ icon, className = "size-4" }: { icon?: ReactNode; className?: string }) {
  const { pending } = useLinkStatus();
  if (pending) return <LoaderCircle className={`${className} animate-spin`} aria-label="Loading" />;
  return <>{icon}</>;
}

/** Dims a link's label while its page loads (pairs with LinkIcon). */
export function LinkLabel({ children }: { children: ReactNode }) {
  const { pending } = useLinkStatus();
  return <span className={pending ? "opacity-70" : undefined}>{children}</span>;
}

/** Submit button for server-action forms: spinner and disabled while the action runs. */
export function SubmitButton({
  children,
  pendingLabel,
  icon,
  className,
  ...rest
}: {
  children: ReactNode;
  pendingLabel?: ReactNode;
  icon?: ReactNode;
  className?: string;
  "aria-label"?: string;
}) {
  const { pending } = useFormStatus();
  return (
    <button className={className} disabled={pending} aria-busy={pending} {...rest}>
      {pending ? <LoaderCircle className="size-4 animate-spin" aria-hidden /> : null}
      {pending && pendingLabel ? pendingLabel : children}
      {!pending && icon}
    </button>
  );
}

/** Lets non-link code (router.push after a form) start the top bar too. */
export function startNavProgress() {
  window.dispatchEvent(new Event("debrief:navstart"));
}

function ProgressBar() {
  const pathname = usePathname();
  const search = useSearchParams();
  const [state, setState] = useState<"idle" | "loading" | "done">("idle");
  const hideTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Start on any internal link click that goes to a different page.
  useEffect(() => {
    const start = () => {
      if (hideTimer.current) clearTimeout(hideTimer.current);
      setState("loading");
    };
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as Element | null)?.closest?.("a");
      if (!a || a.target === "_blank" || a.hasAttribute("download")) return;
      const url = new URL(a.href, window.location.href);
      if (url.origin !== window.location.origin) return;
      if (url.pathname === window.location.pathname && url.search === window.location.search) return;
      start();
    };
    const onSubmit = (e: SubmitEvent) => {
      // Server-action forms (sign in, sign up, sign out) navigate when they finish.
      if ((e.target as HTMLFormElement | null)?.dataset.nav === "true") start();
    };
    document.addEventListener("click", onClick, true);
    document.addEventListener("submit", onSubmit, true);
    window.addEventListener("debrief:navstart", start);
    return () => {
      document.removeEventListener("click", onClick, true);
      document.removeEventListener("submit", onSubmit, true);
      window.removeEventListener("debrief:navstart", start);
    };
  }, []);

  // Finish when the new page is on screen.
  useEffect(() => {
    setState((s) => (s === "loading" ? "done" : s));
    hideTimer.current = setTimeout(() => setState("idle"), 400);
    return () => {
      if (hideTimer.current) clearTimeout(hideTimer.current);
    };
  }, [pathname, search]);

  return (
    <div className="pointer-events-none fixed inset-x-0 top-0 z-50 h-[3px] print:hidden" aria-hidden>
      <div
        className="h-full bg-gradient-to-r from-indigo-500 via-violet-500 to-fuchsia-500 shadow-[0_0_8px_rgba(124,58,237,0.6)]"
        style={{
          width: state === "idle" ? "0%" : state === "loading" ? "80%" : "100%",
          opacity: state === "done" ? 0 : state === "idle" ? 0 : 1,
          transition:
            state === "loading"
              ? "width 8s cubic-bezier(0.1, 0.7, 0.2, 1), opacity 0.1s"
              : state === "done"
                ? "width 0.2s ease-out, opacity 0.3s 0.15s"
                : "none",
        }}
      />
    </div>
  );
}

/** Thin progress bar across the top during page changes. */
export function NavProgress() {
  return (
    <Suspense>
      <ProgressBar />
    </Suspense>
  );
}
