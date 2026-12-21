import { Skeleton } from "@/components/ui/skeleton";

export default function Loading() {
  return (
    <div className="page-content" aria-busy="true" aria-label="Loading page">
      <Skeleton className="h-7 w-52" />
      <Skeleton className="mt-2 h-3.5 w-72" />
      <div className="mt-6 grid grid-cols-2 gap-3 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <Skeleton key={index} className="h-[104px] rounded-[12px]" />
        ))}
      </div>
      <div className="mt-7 grid gap-5 lg:grid-cols-[minmax(0,1.55fr)_minmax(260px,0.85fr)]">
        <Skeleton className="h-72 rounded-[12px]" />
        <Skeleton className="h-72 rounded-[12px]" />
      </div>
    </div>
  );
}
