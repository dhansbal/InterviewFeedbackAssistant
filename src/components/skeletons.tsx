import type { ReactNode } from "react";

/** A soft shimmering placeholder block. */
export function Bone({ className = "" }: { className?: string }) {
  return <div className={`animate-pulse rounded-lg bg-slate-200/70 ${className}`} />;
}

function Shell({ children }: { children: ReactNode }) {
  return (
    <main className="mx-auto w-full max-w-6xl px-4 pb-32 pt-6 sm:px-6 md:pb-16 md:pt-10 lg:px-8" aria-busy="true" aria-label="Loading">
      {children}
    </main>
  );
}

function CardBone({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm md:p-6 ${className}`}>{children}</div>;
}

function Header({ back = true }: { back?: boolean }) {
  return (
    <>
      {back && <Bone className="mb-5 h-4 w-28" />}
      <Bone className="h-8 w-64 max-w-full md:h-9" />
      <Bone className="mt-3 h-4 w-96 max-w-full" />
    </>
  );
}

export function RolesSkeleton() {
  return (
    <Shell>
      <Header back={false} />
      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <CardBone key={i}>
            <Bone className="size-11 rounded-xl" />
            <Bone className="mt-4 h-5 w-40" />
            <Bone className="mt-5 h-3.5 w-36" />
            <Bone className="mt-2 h-3.5 w-28" />
          </CardBone>
        ))}
      </div>
    </Shell>
  );
}

export function TwoColumnSkeleton({ variant }: { variant: "record" | "form" | "sheet" }) {
  return (
    <Shell>
      <Header />
      <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_340px] lg:gap-8">
        <div className="space-y-5">
          {variant === "record" ? (
            <CardBone className="flex flex-col items-center md:p-8">
              <Bone className="h-12 w-full" />
              <Bone className="mt-10 size-44 rounded-full" />
              <Bone className="mt-8 h-8 w-32" />
              <Bone className="mt-3 h-4 w-64 max-w-full" />
            </CardBone>
          ) : variant === "sheet" ? (
            <>
              <CardBone>
                <div className="flex gap-4">
                  <Bone className="size-14 rounded-full" />
                  <div className="flex-1">
                    <Bone className="h-7 w-40" />
                    <Bone className="mt-2 h-4 w-32" />
                  </div>
                </div>
                <Bone className="mt-6 h-2 w-full rounded-full" />
              </CardBone>
              {[0, 1].map((i) => (
                <CardBone key={i}>
                  <Bone className="h-3 w-24" />
                  {[0, 1, 2].map((j) => (
                    <div key={j} className="mt-6">
                      <Bone className="h-4 w-36" />
                      <div className="mt-3 flex gap-2">
                        {[0, 1, 2, 3, 4].map((k) => (
                          <Bone key={k} className="size-10 rounded-xl" />
                        ))}
                      </div>
                      <Bone className="mt-3 h-9 w-full" />
                    </div>
                  ))}
                </CardBone>
              ))}
            </>
          ) : (
            [0, 1].map((i) => (
              <CardBone key={i}>
                <Bone className="h-5 w-32" />
                <Bone className="mt-5 h-12 w-full" />
                <Bone className="mt-5 h-28 w-full" />
              </CardBone>
            ))
          )}
        </div>
        <div className="space-y-4">
          <CardBone>
            <Bone className="h-5 w-40" />
            {[0, 1, 2, 3].map((i) => (
              <Bone key={i} className="mt-4 h-4 w-full" />
            ))}
          </CardBone>
          <CardBone>
            <Bone className="h-5 w-32" />
            <Bone className="mt-4 h-10 w-full" />
          </CardBone>
        </div>
      </div>
    </Shell>
  );
}
