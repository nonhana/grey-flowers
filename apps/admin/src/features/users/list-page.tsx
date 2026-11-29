import type { UserAdminSummary, UserListQuery, UserRole } from '@grey-flowers/contracts';
import { useMutation, useQuery } from '@tanstack/react-query';
import { useSearch } from '@tanstack/react-router';
import { CloudOff, RotateCcw, Users } from 'lucide-react';
import { useRef, useState } from 'react';

import { apiClient } from '@/app/api/index';
import { invalidateUsersAfterMutation, usersListOptions } from '@/app/server-state/modules/users';
import { useDebouncedCommit } from '@/hooks/use-debounced-commit';
import { useDialog } from '@/hooks/use-dialog';
import { usePageClamp } from '@/hooks/use-page-clamp';
import { useScrollReset } from '@/hooks/use-scroll-reset';
import { useSearchNavigation } from '@/hooks/use-search-navigation';
import { toast, toastError } from '@/lib/toast';
import { cn } from '@/lib/tv';
import { Button } from '@/ui/primitives/button';
import { SearchField } from '@/ui/primitives/field';
import { SelectField } from '@/ui/primitives/select';
import { PageHeader, PageShell, Paginator, StateBlock } from '@/ui/primitives/surface';

import { UserDeleteConfirm } from './delete-confirm';
import { UserDetailDialog } from './detail-dialog';
import { ROLE_LABELS, ROLE_OPTIONS } from './display';
import { EditUserDialog } from './edit-dialog';
import { UserCard, UserCardSkeleton } from './user-card';

const PAGE_SIZE = 20;

interface UserFilterDraft {
  role: UserRole | '';
  search: string;
}

const EMPTY_FILTER: UserFilterDraft = { role: '', search: '' };

export const UsersPage = () => {
  const search = useSearch({ from: '/users' });
  const role = search.role;
  const searchValue = search.search;
  const page = search.page ?? 1;
  const listRef = useRef<HTMLElement>(null);
  useScrollReset(listRef, [page, role, searchValue]);

  const detailDialog = useDialog<UserAdminSummary>();
  const editDialog = useDialog<UserAdminSummary>();
  const deleteDialog = useDialog<UserAdminSummary>();

  const navigateSearch = useSearchNavigation('/users', search);

  const [draft, setDraft] = useState<UserFilterDraft>(() => ({
    role: role ?? '',
    search: searchValue ?? '',
  }));

  const commitFilters = useDebouncedCommit((value: UserFilterDraft) => {
    navigateSearch(
      {
        page: undefined,
        role: value.role === '' ? undefined : value.role,
        search: value.search.trim() || undefined,
      },
      true,
    );
  }, 300);

  const listQuery: UserListQuery = {
    page,
    pageSize: PAGE_SIZE,
    ...(searchValue ? { search: searchValue } : {}),
    ...(role ? { role } : {}),
  };
  const usersQuery = useQuery(usersListOptions(listQuery));
  const data = usersQuery.data;
  const loading = usersQuery.isPending;
  const busy = usersQuery.isFetching;
  const placeholder = usersQuery.isPlaceholderData;
  const error = usersQuery.error ? '无法加载用户，请稍后再试' : '';

  const { clamping, totalPages } = usePageClamp({
    emptyPage: data?.items.length === 0,
    page,
    pageSize: PAGE_SIZE,
    setPage: (next) => navigateSearch({ page: next }, true),
    total: data?.total ?? 0,
  });
  const hasFilter = searchValue !== undefined || role !== undefined;

  const removeMutation = useMutation({
    mutationFn: (target: UserAdminSummary) => apiClient.users.remove(target.id),
    onError: (cause) => {
      toastError(cause);
    },
    onSuccess: async (result, target) => {
      const cascadeNote = result.cascade > 0 ? `（含 ${result.cascade} 条其他用户的回复）` : '';
      toast.success(`已删除用户「${target.username}」及 ${result.deleted} 条评论${cascadeNote}`);
      await invalidateUsersAfterMutation();
    },
  });

  const removeUser = () => {
    const target = deleteDialog.data;
    if (!target) return;
    deleteDialog.dismiss();
    if (detailDialog.data?.id === target.id) detailDialog.dismiss();
    if (editDialog.data?.id === target.id) editDialog.dismiss();
    removeMutation.mutate(target);
  };

  return (
    <PageShell scroll="child" width="default">
      <PageHeader
        count={data ? data.total : undefined}
        description="检索与维护注册用户，编辑或删除前请确认角色与会话影响"
        title="用户"
      />

      <section aria-label="筛选用户" className="mt-5 flex flex-wrap items-center gap-2.5">
        <SearchField
          className="
            min-w-0 flex-1
            sm:max-w-sm
          "
          label="搜索用户名或邮箱"
          onChange={(value) => {
            const next = { ...draft, search: value };
            setDraft(next);
            commitFilters(next);
          }}
          placeholder="搜索用户名或邮箱…"
          value={draft.search}
        />
        <SelectField
          className="w-36"
          hideLabel
          label="角色"
          onChange={(value) => {
            const next: UserFilterDraft = { ...draft, role: value ?? '' };
            setDraft(next);
            commitFilters(next);
          }}
          optionLabels={ROLE_LABELS}
          options={ROLE_OPTIONS}
          placeholderLabel="全部角色"
          value={draft.role === '' ? undefined : draft.role}
        />
        {hasFilter ? (
          <Button
            icon={<RotateCcw aria-hidden />}
            onClick={() => {
              setDraft(EMPTY_FILTER);
              commitFilters.cancel();
              navigateSearch({ page: undefined, role: undefined, search: undefined }, true);
            }}
            size="md"
            tone="ghost"
          >
            重置
          </Button>
        ) : null}
      </section>

      <section
        aria-busy={busy}
        className={cn(
          'mt-5 min-h-0 flex-1 overflow-y-auto overscroll-contain transition-opacity duration-state',
          placeholder && 'opacity-60',
        )}
        inert={placeholder}
        ref={listRef}
      >
        {loading || clamping ? (
          <div className="grid revealing gap-3" key="skeleton">
            {Array.from({ length: 8 }, (_, index) => (
              <UserCardSkeleton key={index} />
            ))}
          </div>
        ) : error ? (
          <StateBlock
            action={
              <Button onClick={() => void usersQuery.refetch()} tone="outline">
                重试
              </Button>
            }
            description={error}
            icon={<CloudOff aria-hidden />}
            title="没能连上用户"
            tone="error"
          />
        ) : data && data.items.length === 0 ? (
          <StateBlock
            action={
              hasFilter ? (
                <Button
                  onClick={() => {
                    setDraft(EMPTY_FILTER);
                    commitFilters.cancel();
                    navigateSearch({ page: undefined, role: undefined, search: undefined }, true);
                  }}
                  tone="outline"
                >
                  清除筛选
                </Button>
              ) : undefined
            }
            description={hasFilter ? '换一组条件，或者清除筛选查看全部' : '注册用户会在这里显示'}
            icon={<Users aria-hidden />}
            title={hasFilter ? '没有符合筛选条件的用户' : '还没有注册用户'}
          />
        ) : (
          <div className="grid revealing gap-3" key="content">
            {data?.items.map((user) => (
              <UserCard
                actions={{
                  onDelete: () => deleteDialog.open(user),
                  onDetail: () => detailDialog.open(user),
                  onEdit: () => editDialog.open(user),
                }}
                key={user.id}
                user={user}
              />
            ))}
          </div>
        )}
      </section>

      {data && !clamping ? (
        <Paginator
          className="mt-5"
          isBusy={placeholder}
          onChange={(next) => navigateSearch({ page: next > 1 ? next : undefined })}
          page={page}
          total={data.total}
          totalPages={totalPages}
          unit="位"
        />
      ) : null}

      <UserDetailDialog
        onClose={detailDialog.dismiss}
        onExited={detailDialog.clear}
        open={detailDialog.isOpen}
        session={detailDialog.session}
        user={detailDialog.data}
      />

      <EditUserDialog
        onClose={editDialog.dismiss}
        onExited={editDialog.clear}
        open={editDialog.isOpen}
        session={editDialog.session}
        user={editDialog.data}
      />

      <UserDeleteConfirm
        busy={removeMutation.isPending}
        isOpen={deleteDialog.isOpen}
        onCancel={deleteDialog.dismiss}
        onConfirm={removeUser}
        onExited={deleteDialog.clear}
        user={deleteDialog.data}
      />
    </PageShell>
  );
};
