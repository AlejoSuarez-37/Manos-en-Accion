import type { Metadata } from "next";
import { Suspense } from "react";
import WorkshopDetail from "@/components/WorkshopDetail";
import WorkshopDetailSkeleton from "@/components/WorkshopDetailSkeleton";
import {
  getFocusArea,
  getWorkshop,
  resolveWorkshopId,
} from "@/lib/focus-areas";

const fallbackDescription =
  "Conocé los talleres y programas de Manos en Acción.";

export async function generateMetadata({
  params,
}: PageProps<"/talleres/[id]">): Promise<Metadata> {
  const { id } = await params;

  try {
    const resolvedId = await resolveWorkshopId(id);
    const workshop = await getWorkshop(resolvedId);

    let areaName: string | null = null;

    try {
      const area = await getFocusArea(workshop.focusAreaId);
      areaName = area.name;
    } catch {
      areaName = null;
    }

    return {
      title: areaName
        ? `${workshop.title} | ${areaName} | Manos en Acción`
        : `${workshop.title} | Manos en Acción`,
      description: workshop.description,
      openGraph: {
        title: workshop.title,
        description: workshop.description,
        type: "article",
        images: [{ url: workshop.imageUrl, alt: workshop.title }],
      },
    };
  } catch {
    return {
      title: "Taller | Manos en Acción",
      description: fallbackDescription,
    };
  }
}

export default function WorkshopPage(props: PageProps<"/talleres/[id]">) {
  return (
    <main className="flex flex-1 flex-col bg-background">
      <Suspense fallback={<WorkshopDetailSkeleton />}>
        <WorkshopPageContent params={props.params} />
      </Suspense>
    </main>
  );
}

async function WorkshopPageContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  return <WorkshopDetail key={id} workshopId={id} />;
}
