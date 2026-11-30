import { CircleAlert, LogOut } from "lucide-react";
import { AppNav, AppTabs, NewDebriefLink } from "@/components/AppNav";
import { SubmitButton } from "@/components/pending";
import { Logo, ghostButton } from "@/components/ui";
import { budgetStatus } from "@/lib/budget";
import { getUser } from "@/lib/supabase/server";
import { signOut } from "../login/actions";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const { supabase, user } = await getUser();
  const budget = user ? await budgetStatus(supabase) : null;
  return (
    <div className="min-h-dvh">
      <header className="sticky top-0 z-30 border-b border-slate-200/70 bg-white/85 backdrop-blur print:hidden">
        <div className="mx-auto flex max-w-6xl items-center gap-4 px-4 py-2 sm:px-6 md:py-2.5 lg:px-8">
          <Logo href="/app" />
          <AppNav className="ml-4 hidden items-center gap-1 md:flex" />
          <div className="ml-auto flex items-center gap-1 sm:gap-2">
            <NewDebriefLink className="items-center gap-1.5 rounded-lg bg-accent px-3 py-1.5 text-sm font-semibold text-white shadow-sm transition hover:bg-accent-strong md:rounded-xl md:px-4 md:py-2" />
            <form action={signOut} data-nav="true">
              <SubmitButton className={`${ghostButton} !px-2.5 md:!px-3`} aria-label="Sign out" icon={<span className="hidden lg:inline">Sign out</span>}>
                <LogOut className="size-4" aria-hidden />
              </SubmitButton>
            </form>
          </div>
        </div>
        <AppTabs />
      </header>
      {budget?.exhausted && (
        <div role="status" className="border-b border-amber-200 bg-amber-50 print:hidden">
          <p className="mx-auto flex max-w-6xl items-start gap-2 px-4 py-2.5 text-sm text-amber-900 sm:px-6 lg:px-8">
            <CircleAlert className="mt-0.5 size-4 shrink-0 text-amber-600" aria-hidden />
            <span>
              <span className="font-semibold">Daily AI limit reached.</span> {budget.message}
            </span>
          </p>
        </div>
      )}
      {children}
    </div>
  );
}
