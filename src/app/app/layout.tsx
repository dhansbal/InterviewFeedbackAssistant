import { LogOut } from "lucide-react";
import { SubmitButton } from "@/components/pending";
import { Logo, ghostButton } from "@/components/ui";
import { getUser } from "@/lib/supabase/server";
import { signOut } from "../login/actions";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const { user } = await getUser();
  const isDemo = Boolean(process.env.DEMO_EMAIL && user?.email === process.env.DEMO_EMAIL);

  return (
    <div className="min-h-dvh">
      <header className="sticky top-0 z-30 border-b border-slate-200/70 bg-white/80 backdrop-blur print:hidden">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:px-8">
          <Logo href="/app" />
          <div className="flex items-center gap-1 sm:gap-3">
            {isDemo ? (
              <span className="hidden rounded-full bg-indigo-50 px-3 py-1 text-xs font-medium text-indigo-700 ring-1 ring-inset ring-indigo-200 sm:inline">
                Demo account
              </span>
            ) : (
              user?.email && <span className="hidden max-w-56 truncate text-sm text-slate-500 md:inline">{user.email}</span>
            )}
            <form action={signOut} data-nav="true">
              <SubmitButton className={ghostButton} aria-label="Sign out" icon={<span className="hidden sm:inline">Sign out</span>}>
                <LogOut className="size-4" aria-hidden />
              </SubmitButton>
            </form>
          </div>
        </div>
      </header>
      {children}
    </div>
  );
}
