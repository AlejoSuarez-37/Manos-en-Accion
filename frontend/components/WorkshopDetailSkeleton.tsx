export default function WorkshopDetailSkeleton() {
  return (
    <div className="animate-pulse">
      <div className="mx-auto w-full max-w-[1240px] px-5 py-14 lg:px-8 lg:py-20">
        <div className="h-4 w-48 rounded bg-foreground/10" />

        <div className="mt-6 grid gap-8 lg:grid-cols-[minmax(0,440px)_1fr] lg:gap-12">
          <div className="aspect-square rounded-3xl bg-foreground/10" />

          <div className="space-y-3">
            <div className="h-6 w-28 rounded-full bg-foreground/10" />
            <div className="h-12 w-4/5 rounded bg-foreground/10 sm:h-14" />
            <div className="mt-5 h-4 w-full rounded bg-foreground/10" />
            <div className="h-4 w-5/6 rounded bg-foreground/10" />
            <div className="mt-8 h-10 w-36 rounded-full bg-foreground/10" />
          </div>
        </div>
      </div>

      <div className="bg-tint">
        <div className="mx-auto w-full max-w-[1240px] px-5 py-14 lg:px-8 lg:py-20">
          <div className="h-10 w-64 rounded bg-foreground/10" />

          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {[0, 1, 2].map((index) => (
              <div
                key={index}
                className="overflow-hidden rounded-2xl border border-line/60 bg-background"
              >
                <div className="aspect-[4/3] bg-foreground/10" />
                <div className="space-y-3 p-5 sm:p-6">
                  <div className="h-8 w-4/5 rounded bg-foreground/10" />
                  <div className="h-4 w-full rounded bg-foreground/10" />
                  <div className="h-4 w-3/4 rounded bg-foreground/10" />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
