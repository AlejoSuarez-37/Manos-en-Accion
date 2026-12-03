import type { ReactNode } from "react";
import SiteHeader from "@/components/SiteHeader";

export default function NoticiasLayout({
    children,
}: {
    children: ReactNode;
}) {
    return (
        <div className="flex min-h-full flex-col bg-background">
            <SiteHeader />
            <main className="flex-1">{children}</main>
        </div>
    );
}