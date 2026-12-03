import { Suspense } from "react";
import FocusAreaDetail from "@/components/FocusAreaDetail";
import FocusAreaDetailSkeleton from "@/components/FocusAreaDetailSkeleton";

export default function FocusAreaPage(props: PageProps<"/ejes/[id]">) {
  return (
    <main className="flex flex-1 flex-col bg-background">
      <div className="mx-auto w-full max-w-[1240px] px-5 py-14 lg:px-8 lg:py-20">
        <Suspense fallback={<FocusAreaDetailSkeleton />}>
          <FocusAreaPageContent params={props.params} />
        </Suspense>
      </div>
    </main>
  );
}

async function FocusAreaPageContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  return <FocusAreaDetail key={id} focusAreaId={id} />;
}
