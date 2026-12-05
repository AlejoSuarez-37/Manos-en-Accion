export default function NewsDetailSkeleton() {
  return (
    <div className="animate-pulse">
      <div className="mx-auto w-full max-w-[1240px] px-5 py-14 lg:px-8 lg:py-20">
        <div className="h-4 w-32 rounded bg-foreground/10" />

        <div className="mt-6 flex gap-2">
          <div className="h-6 w-24 rounded-full bg-foreground/10" />
          <div className="h-6 w-32 rounded-full bg-foreground/10" />
        </div>

        <div className="mt-5 h-12 w-full max-w-3xl rounded bg-foreground/10 sm:h-14" />
        <div className="mt-3 h-12 w-4/5 max-w-2xl rounded bg-foreground/10 sm:h-14" />
        <div className="mt-5 h-5 w-full max-w-xl rounded bg-foreground/10" />

        <div className="mt-10 aspect-[16/9] rounded-3xl bg-foreground/10" />

        <div className="mx-auto mt-10 max-w-3xl space-y-4 lg:mt-12">
          {[0, 1, 2, 3, 4].map((index) => (
            <div
              key={index}
              className={`h-4 rounded bg-foreground/10 ${
                index === 2 ? "w-2/3" : "w-full"
              }`}
            />
          ))}
          <div className="h-8 w-1/2 rounded bg-foreground/10" />
          <div className="h-4 w-full rounded bg-foreground/10" />
          <div className="h-4 w-5/6 rounded bg-foreground/10" />
        </div>
      </div>

      <div className="bg-tint">
        <div className="mx-auto w-full max-w-[1240px] px-5 py-14 lg:px-8 lg:py-20">
          <div className="h-10 w-52 rounded bg-foreground/10" />

          <div className="mt-8 grid gap-6 sm:grid-cols-2">
            {[0, 1].map((index) => (
              <div
                key={index}
                className="overflow-hidden rounded-2xl border border-line/60 bg-background"
              >
                <div className="aspect-[16/9] bg-foreground/10" />
                <div className="space-y-3 p-6">
                  <div className="h-6 w-24 rounded-full bg-foreground/10" />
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
