import type { AssetListData, AssetListQuery, AssetMediaType } from '@grey-flowers/contracts';
import { useQuery } from '@tanstack/react-query';
import { Link, useSearch } from '@tanstack/react-router';
import { CloudOff, FolderOpen, Music2, Upload, X } from 'lucide-react';
import { useRef, useState } from 'react';

import { assetsListOptions } from '@/app/server-state/modules/assets';
import { usePageClamp } from '@/hooks/use-page-clamp';
import { useScrollReset } from '@/hooks/use-scroll-reset';
import { useSearchNavigation } from '@/hooks/use-search-navigation';
import { formatBytes, formatDateTime } from '@/lib/format';
import { cn } from '@/lib/tv';
import { AssetImage } from '@/ui/image';
import { Button } from '@/ui/primitives/button';
import { SelectField } from '@/ui/primitives/select';
import {
  Badge,
  Bone,
  MetaLine,
  PageHeader,
  PageShell,
  Paginator,
  StateBlock,
} from '@/ui/primitives/surface';

import { mediaTypeLabels, statusBadgeTone, statusLabels } from './display';
import { UploadDialog } from './upload-dialog';

const PAGE_SIZE = 12;
type AssetFilterStatus = 'AVAILABLE' | 'PENDING_CLEANUP';
const STATUS_OPTIONS: Array<AssetFilterStatus> = ['AVAILABLE', 'PENDING_CLEANUP'];
const MEDIA_OPTIONS: Array<AssetMediaType> = ['IMAGE', 'AUDIO'];

const AssetCard = ({ asset }: { asset: AssetListData['items'][number] }) => (
  <Link
    className="
      group flex h-full flex-col overflow-hidden rounded-panel bg-surface shadow-ambient
      transition-shadow duration-feedback ease-out-soft
      mouse:hover:shadow-float
    "
    params={{ assetId: String(asset.id) }}
    to="/assets/$assetId"
  >
    <div
      className="
        relative grid aspect-4/3 w-full place-items-center overflow-hidden bg-surface-subtle
      "
    >
      {asset.mediaType === 'AUDIO' ? (
        <Music2 aria-hidden className="size-8 text-ink-subtle" />
      ) : (
        <AssetImage
          alt=""
          className="absolute inset-0 size-full object-cover"
          src={asset.deliveryUrl}
        />
      )}
    </div>
    <div className="grid gap-1.5 p-3.5">
      <div className="flex items-center justify-between gap-2">
        <span
          className="
            truncate text-body font-medium text-ink transition-colors duration-feedback
            ease-out-soft
            mouse:group-hover:text-accent-solid
          "
        >
          {mediaTypeLabels[asset.mediaType]}
        </span>
        <Badge pill tone={statusBadgeTone(asset.status)}>
          {statusLabels[asset.status]}
        </Badge>
      </div>
      <MetaLine>
        <span>{formatBytes(asset.byteSize)}</span>
        <span className="ml-auto">{formatDateTime(asset.createdAt)}</span>
      </MetaLine>
    </div>
  </Link>
);

const GRID_CLASS =
  'grid grid-cols-[repeat(auto-fill,minmax(14rem,1fr))] auto-rows-[minmax(min-content,1fr)] gap-4';

const AssetCardSkeleton = () => (
  <div
    aria-hidden
    className="flex h-full flex-col overflow-hidden rounded-panel bg-surface shadow-ambient"
  >
    <Bone className="aspect-4/3 w-full rounded-none" />
    <div className="grid gap-2 p-3.5">
      <div className="flex items-center justify-between gap-2">
        <Bone className="h-4.5 w-16" />
        <Bone className="h-5 w-14 rounded-pill" />
      </div>
      <div className="flex items-center justify-between gap-2">
        <Bone className="h-3.5 w-16" />
        <Bone className="h-3.5 w-24" />
      </div>
    </div>
  </div>
);

export const AssetsListPage = () => {
  const search = useSearch({ from: '/assets/' });
  const page = search.page ?? 1;
  const listRef = useRef<HTMLElement>(null);
  useScrollReset(listRef, [page, search.status, search.mediaType]);

  const navigateSearch = useSearchNavigation('/assets', search);

  const [uploadOpen, setUploadOpen] = useState(false);

  const listQuery: AssetListQuery = {
    page,
    pageSize: PAGE_SIZE,
    ...(search.status ? { status: search.status } : {}),
    ...(search.mediaType ? { mediaType: search.mediaType } : {}),
  };
  const assetsQuery = useQuery(assetsListOptions(listQuery));
  const data = assetsQuery.data;
  const loading = assetsQuery.isPending;
  const busy = assetsQuery.isFetching;
  const placeholder = assetsQuery.isPlaceholderData;
  const error = assetsQuery.error;

  const { totalPages } = usePageClamp({
    emptyPage: data?.items.length === 0,
    page,
    pageSize: PAGE_SIZE,
    setPage: (next) => navigateSearch({ page: next }, true),
    total: data?.total ?? 0,
  });
  const hasFilter = search.status !== undefined || search.mediaType !== undefined;
  const isPendingCleanup = search.status === 'PENDING_CLEANUP';

  const clearFilters = () =>
    navigateSearch(
      {
        mediaType: undefined,
        page: undefined,
        status: undefined,
      },
      true,
    );

  return (
    <PageShell scroll="child" width="wide">
      <PageHeader
        actions={
          <Button icon={<Upload aria-hidden />} onClick={() => setUploadOpen(true)} tone="primary">
            上传资产
          </Button>
        }
        count={data ? data.total : undefined}
        description="文章封面、正文插图与音源都在这里，删除前必须零引用"
        title="资产库"
      />

      <div className="mt-5 flex flex-wrap items-center gap-2.5">
        <button
          aria-pressed={isPendingCleanup}
          className={cn(
            `
              inline-flex h-11 press items-center gap-1.5 rounded-pill border px-4 text-label
              font-medium transition-colors duration-feedback ease-out-soft
            `,
            isPendingCleanup
              ? 'border-local-line bg-local-surface text-local-ink'
              : `
                border-line bg-surface text-ink-muted shadow-ambient
                mouse:hover:border-local-line mouse:hover:bg-local-surface
                mouse:hover:text-local-ink
              `,
          )}
          onClick={() => {
            navigateSearch({
              page: undefined,
              status: isPendingCleanup ? undefined : 'PENDING_CLEANUP',
            });
          }}
          type="button"
        >
          待清理
        </button>

        <SelectField<AssetMediaType>
          className="w-36"
          hideLabel
          label="类型"
          onChange={(value) => navigateSearch({ mediaType: value, page: undefined })}
          optionLabels={mediaTypeLabels}
          options={MEDIA_OPTIONS}
          placeholderLabel="全部类型"
          value={search.mediaType}
        />
        <SelectField<AssetFilterStatus>
          className="w-40"
          hideLabel
          label="状态"
          onChange={(value) => navigateSearch({ page: undefined, status: value })}
          optionLabels={statusLabels}
          options={STATUS_OPTIONS}
          placeholderLabel="全部状态"
          value={search.status}
        />
        {hasFilter ? (
          <Button icon={<X aria-hidden />} onClick={clearFilters} size="md" tone="ghost">
            清除
          </Button>
        ) : null}
      </div>

      <section
        aria-busy={busy}
        className={cn(
          'mt-5 min-h-0 flex-1 overflow-y-auto overscroll-contain transition-opacity duration-state',
          placeholder && 'opacity-60',
        )}
        inert={placeholder}
        ref={listRef}
      >
        {loading ? (
          <div className={cn(GRID_CLASS, 'revealing')} key="skeleton">
            {Array.from({ length: PAGE_SIZE }, (_, index) => (
              <AssetCardSkeleton key={index} />
            ))}
          </div>
        ) : error ? (
          <StateBlock
            action={
              <Button onClick={() => void assetsQuery.refetch()} tone="outline">
                重试
              </Button>
            }
            description="无法加载资产库，请稍后再试"
            icon={<CloudOff aria-hidden />}
            title="没能连上资产库"
            tone="error"
          />
        ) : data && data.items.length === 0 ? (
          <StateBlock
            action={
              hasFilter ? (
                <Button onClick={clearFilters} tone="outline">
                  清除筛选
                </Button>
              ) : (
                <Button
                  icon={<Upload aria-hidden />}
                  onClick={() => setUploadOpen(true)}
                  tone="primary"
                >
                  上传第一个资产
                </Button>
              )
            }
            description={
              hasFilter
                ? '换一组条件，或者清除筛选查看全部'
                : '在写作台或随手记中拖入、粘贴图片也会自动上传到这里'
            }
            icon={<FolderOpen aria-hidden />}
            title={hasFilter ? '没有符合筛选条件的资产' : '资产库是空的'}
          />
        ) : (
          <div className={cn(GRID_CLASS, 'revealing')} key="content">
            {data?.items.map((asset) => (
              <AssetCard asset={asset} key={asset.id} />
            ))}
          </div>
        )}
      </section>

      {data ? (
        <Paginator
          className="mt-5"
          isBusy={placeholder}
          onChange={(next) => navigateSearch({ page: next > 1 ? next : undefined })}
          page={page}
          total={data.total}
          totalPages={totalPages}
          unit="项"
        />
      ) : null}

      <UploadDialog
        onUploaded={() => {
          clearFilters();
        }}
        open={uploadOpen}
        setOpen={setUploadOpen}
      />
    </PageShell>
  );
};
