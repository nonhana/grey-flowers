import { Bone, PageShell, RowStack } from '@/ui/primitives/surface';

export const RoutePending = () => (
  <PageShell>
    <div className="grid gap-6">
      <div className="grid gap-2">
        <Bone className="h-8 w-40" />
        <Bone className="h-4 w-64" />
      </div>
      <RowStack>
        {Array.from({ length: 5 }, (_, index) => (
          <div className="grid gap-2 px-5 py-4" key={index}>
            <Bone className="h-5 w-1/3" />
            <Bone className="h-4 w-2/3" />
            <Bone className="h-3.5 w-1/4" />
          </div>
        ))}
      </RowStack>
    </div>
  </PageShell>
);
