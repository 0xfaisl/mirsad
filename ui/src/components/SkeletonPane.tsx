/**
 * SkeletonPane — loading state placeholder for each pane.
 * Not a spinner; uses pulsing rectangular blocks to suggest content shape.
 */

function SkeletonBlock({
  width = '100%',
  height = 12,
  className = '',
}: {
  width?: string | number;
  height?: number;
  className?: string;
}) {
  return (
    <div
      className={`animate-skeleton rounded-sm ${className}`}
      style={{
        width,
        height,
        background: 'var(--bg-2)',
      }}
    />
  );
}

export function CandidateSkeleton() {
  return (
    <div className="flex flex-col gap-0">
      {[1, 2, 3, 4, 5].map(i => (
        <div
          key={i}
          className="flex items-start gap-2 px-3 py-3"
          style={{
            borderBottom: '1px solid var(--line)',
            opacity: 1 - i * 0.12,
          }}
        >
          <SkeletonBlock width={12} height={12} />
          <div className="flex flex-col gap-1.5 flex-1">
            <div className="flex gap-1.5 items-center">
              <SkeletonBlock width={32} height={4} />
              <SkeletonBlock width={24} height={10} />
            </div>
            <SkeletonBlock width={`${60 + i * 8}%`} height={12} />
            <SkeletonBlock width={40} height={10} />
          </div>
        </div>
      ))}
    </div>
  );
}

export function DossierSkeleton() {
  return (
    <div className="flex flex-col gap-4 p-5">
      <div className="flex justify-between">
        <SkeletonBlock width={120} height={12} />
        <SkeletonBlock width={40}  height={18} />
      </div>
      <div
        className="p-4 rounded-sm"
        style={{ background: 'var(--bg-2)', border: '1px solid var(--line)' }}
      >
        <div className="flex items-center justify-between gap-4">
          <SkeletonBlock width="45%" height={28} />
          <SkeletonBlock width={2}  height={40} />
          <SkeletonBlock width="45%" height={22} />
        </div>
      </div>
      <div className="flex items-start gap-4">
        <SkeletonBlock width={120} height={120} className="rounded-full" />
        <div className="flex flex-col gap-2 flex-1">
          <SkeletonBlock width={80}  height={24} />
          <SkeletonBlock width={60}  height={12} />
        </div>
      </div>
      <div className="flex flex-col gap-1.5">
        <SkeletonBlock width={60} height={10} />
        <div className="flex gap-1.5 flex-wrap">
          {[1, 2, 3, 4].map(i => (
            <SkeletonBlock key={i} width={80} height={24} />
          ))}
        </div>
      </div>
    </div>
  );
}

export function ReasonSkeleton() {
  return (
    <div className="flex flex-col gap-2 p-5">
      <SkeletonBlock width={100} height={10} className="mb-2" />
      {[0.9, 0.7, 0.55, 0.4, 0.3].map((w, i) => (
        <div key={i} className="flex items-center gap-2">
          <SkeletonBlock width={80}  height={10} />
          <SkeletonBlock width={`${w * 100}%`} height={6} />
          <SkeletonBlock width={36}  height={10} />
        </div>
      ))}
    </div>
  );
}
