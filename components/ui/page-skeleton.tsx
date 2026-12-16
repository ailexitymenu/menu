export function PageSkeleton({ width }: { width: string }) {
  return (
    <div role="status" className={`mx-auto ${width} animate-pulse space-y-4 px-4 py-6`}>
      <span className="sr-only">Loading</span>
      <div className="h-11 w-48 bg-mist" />
      <div className="h-14 bg-mist" />
      {[0, 1, 2].map((i) => <div key={i} className="h-32 bg-mist" />)}
    </div>
  );
}
