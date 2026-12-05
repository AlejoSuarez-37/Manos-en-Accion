export default function NoticiasLoading() {
    return (
        <div className="mx-auto w-full max-w-[1240px] animate-pulse px-5 py-14 lg:px-8 lg:py-20">
            <div className="h-3 w-32 rounded bg-foreground/10" />
            <div className="mt-6 h-12 w-64 rounded bg-foreground/10" />
            <div className="mt-4 h-4 w-full max-w-xl rounded bg-foreground/10" />

            <div className="mt-8 flex flex-col gap-4 lg:flex-row lg:justify-between">
                <div className="h-12 w-full rounded-xl bg-foreground/10 lg:max-w-xl" />
                <div className="h-12 w-48 rounded-xl bg-foreground/10" />
            </div>

            <div className="mt-10 space-y-10">
                {Array.from({ length: 3 }).map((_, index) => (
                    <div
                        key={index}
                        className="grid gap-6 lg:grid-cols-2 lg:items-center lg:gap-12"
                    >
                        <div
                            className={`aspect-[4/3] rounded-3xl bg-foreground/10 ${index % 2 === 1 ? "lg:order-last" : ""
                                }`}
                        />
                        <div className="space-y-3">
                            <div className="h-6 w-24 rounded-full bg-foreground/10" />
                            <div className="h-8 w-4/5 rounded bg-foreground/10" />
                            <div className="h-4 w-full rounded bg-foreground/10" />
                            <div className="h-4 w-3/4 rounded bg-foreground/10" />
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
}