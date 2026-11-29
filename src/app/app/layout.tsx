import { LogOut, Mic } from "lucide-react";
import Link from "next/link";
import { AppNav } from "@/components/AppNav";
import { SubmitButton } from "@/components/pending";
import { Logo, ghostButton } from "@/components/ui";
import { signOut } from "../login/actions";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-dvh">
      <header className="sticky top-0 z-30 border-b border-slate-200/70 bg-white/85 backdrop-blur print:hidden">
        <div className="mx-auto flex max-w-6xl items-center gap-4 px-4 py-2.5 sm:px-6 lg:px-8">
          <Logo href="/app" />
          <AppNav className="ml-4 hidden items-center gap-1 md:flex" />
          <div className="ml-auto flex items-center gap-1 sm:gap-2">
            <Link
              href="/app/new"
              className="hidden items-center gap-1.5 rounded-xl bg-accent px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-accent-strong md:inline-flex"
            >
              <Mic className="size-4" aria-hidden /> New debrief
            </Link>
            <form action={signOut} data-nav="true">
              <SubmitButton className={ghostButton} aria-label="Sign out" icon={<span className="hidden lg:inline">Sign out</span>}>
                <LogOut className="size-4" aria-hidden />
              </SubmitButton>
            </form>
          </div>
        </div>
        <AppNav className="flex gap-1 overflow-x-auto border-t border-slate-100 px-3 py-1.5 md:hidden" />
      </header>
      {children}
    </div>
  );
}
