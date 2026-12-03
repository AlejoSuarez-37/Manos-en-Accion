export default function FocusAreaDetailSkeleton() {
  return (
    <div className="animate-pulse">
      <div className="h-10 w-2/3 max-w-md rounded bg-foreground/10 sm:h-12" />
      <div className="mt-4 h-4 w-full max-w-2xl rounded bg-foreground/10" />
      <div className="mt-2 h-4 w-4/5 max-w-xl rounded bg-foreground/10" />

      <div className="mt-8 border-t border-dotted border-line" />

      <div className="mt-10 flex flex-col gap-10">
        {[0, 1, 2].map((index) => (
          <div
            key={index}
            className="grid gap-5 sm:grid-cols-[auto_1fr] lg:grid-cols-[auto_1fr_auto]"
          >
            <div className="aspect-square w-28 rounded-2xl bg-tint sm:w-32 lg:w-36" />
            <div className="space-y-3">
              <div className="h-7 w-2/3 rounded bg-foreground/10" />
              <div className="h-4 w-full rounded bg-foreground/10" />
              <div className="h-4 w-5/6 rounded bg-foreground/10" />
            </div>
            <div className="h-10 w-32 rounded-full bg-foreground/10 sm:col-span-2 lg:col-span-1" />
          </div>
        ))}
      </div>
    </div>
  );
}
