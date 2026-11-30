"use client";

import { ChevronDown } from "lucide-react";
import { useState, type ReactNode } from "react";

/** Long content shown as a short preview on phones, with a toggle. Always open from desktop width up. */
export function PhoneCollapse({ children, label = "Show more" }: { children: ReactNode; label?: string }) {
  const [open, setOpen] = useState(false);
  return (
    <div>
      <div className={`relative ${open ? "" : "max-h-40 overflow-hidden lg:max-h-none lg:overflow-visible"}`}>
        {children}
        {!open && <div className="pointer-events-none absolute inset-x-0 bottom-0 h-12 bg-gradient-to-t from-white lg:hidden" aria-hidden />}
      </div>
      <button
        type="button"
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        className="mt-2 inline-flex items-center gap-1 text-sm font-medium text-accent hover:underline lg:hidden"
      >
        {open ? "Show less" : label}
        <ChevronDown className={`size-4 transition ${open ? "rotate-180" : ""}`} aria-hidden />
      </button>
    </div>
  );
}
