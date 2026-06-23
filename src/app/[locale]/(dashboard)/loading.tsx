import { Skeleton, SkeletonStats, SkeletonTable } from '@/components/ui/skeleton'

export default function DashboardLoading() {
  return (
    <div className="p-4 lg:p-6 space-y-5 max-w-6xl mx-auto">
      <div className="flex items-center justify-between">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-9 w-28" />
      </div>
      <SkeletonStats count={4} />
      <div className="grid lg:grid-cols-2 gap-5">
        <Skeleton className="h-64 rounded-xl" />
        <Skeleton className="h-64 rounded-xl" />
      </div>
      <SkeletonTable rows={5} />
    </div>
  )
}
