import { RotateCcw, SlidersHorizontal, X } from 'lucide-react';
import { useState } from 'react';

import { cn } from '@/lib/tv';
import { Button } from '@/ui/primitives/button';
import { DateInput } from '@/ui/primitives/date-input';
import { FieldLabel, SearchField, TextField } from '@/ui/primitives/field';
import { Popover } from '@/ui/primitives/popover';
import { Badge } from '@/ui/primitives/surface';

export interface CommentFilterDraft {
  authorId: string;
  endDate: string;
  path: string;
  search: string;
  startDate: string;
}

export const EMPTY_FILTER: CommentFilterDraft = {
  authorId: '',
  endDate: '',
  path: '',
  search: '',
  startDate: '',
};

const AUTHOR_ID_RE = /^\d+$/;

/** 筛选草稿 → URL search 补丁：authorId 收敛规则与 search.ts 的 zod schema 同语义，提交筛选即重置页码 */
export const commentsFilterToSearch = (draft: CommentFilterDraft) => {
  const authorId = draft.authorId.trim();
  return {
    authorId: AUTHOR_ID_RE.test(authorId) ? Number(authorId) : undefined,
    endDate: draft.endDate || undefined,
    page: undefined,
    path: draft.path.trim() || undefined,
    search: draft.search.trim() || undefined,
    startDate: draft.startDate || undefined,
  };
};

interface ActiveChip {
  key: string;
  label: string;
  onClear: () => void;
}

/** 胶囊搜索 + 筛选条件 Popover + 已激活条件芯片 */
export const FilterControls = ({
  onChange,
  value,
}: {
  onChange: (next: CommentFilterDraft) => void;
  value: CommentFilterDraft;
}) => {
  const [popoverOpen, setPopoverOpen] = useState(false);

  const set = (field: keyof CommentFilterDraft) => (fieldValue: string) =>
    onChange({ ...value, [field]: fieldValue });

  const advancedChips: Array<ActiveChip> = [];
  if (value.path.trim()) {
    advancedChips.push({
      key: 'path',
      label: `路径：${value.path.trim()}`,
      onClear: () => set('path')(''),
    });
  }
  if (value.authorId.trim()) {
    advancedChips.push({
      key: 'authorId',
      label: `作者 #${value.authorId.trim()}`,
      onClear: () => set('authorId')(''),
    });
  }
  if (value.startDate || value.endDate) {
    advancedChips.push({
      key: 'date',
      label: `日期：${value.startDate || '不限'} ~ ${value.endDate || '不限'}`,
      onClear: () => onChange({ ...value, endDate: '', startDate: '' }),
    });
  }

  const advancedCount = advancedChips.length;
  const hasAnyFilter = value.search.trim() !== '' || advancedCount > 0;

  return (
    <section aria-label="筛选评论" className="grid gap-2.5">
      <div className="flex flex-wrap items-center gap-2">
        <SearchField
          className="
            min-w-0 flex-1
            sm:max-w-sm
          "
          label="搜索评论内容"
          onChange={set('search')}
          placeholder="搜索评论内容…"
          value={value.search}
        />

        <Popover.Root onOpenChange={setPopoverOpen} open={popoverOpen}>
          <Popover.Trigger
            render={
              <Button
                className={cn(
                  advancedCount > 0 && 'border-accent-line bg-accent-wash text-accent-solid',
                )}
                icon={<SlidersHorizontal aria-hidden />}
                size="md"
                tone="outline"
              >
                <span>筛选条件</span>
                {advancedCount > 0 ? (
                  <Badge pill tone="accent">
                    {advancedCount}
                  </Badge>
                ) : null}
              </Button>
            }
          />
          <Popover.Content align="start" className="grid w-84 gap-4 p-4">
            <TextField
              inputClassName="font-mono text-caption"
              label="页面路径"
              onChange={set('path')}
              placeholder="/recently?id=12"
              value={value.path}
            />
            <TextField
              inputClassName="font-mono text-caption"
              label="作者 ID"
              onChange={set('authorId')}
              placeholder="输入数字 ID"
              value={value.authorId}
            />
            <div className="grid gap-1.5">
              <FieldLabel>发表日期区间</FieldLabel>
              <div className="grid gap-2">
                <DateInput
                  hideLabel
                  label="开始日期"
                  onChange={(next) => set('startDate')(next ?? '')}
                  placeholder="开始日期"
                  value={value.startDate || undefined}
                />
                <DateInput
                  hideLabel
                  label="结束日期"
                  onChange={(next) => set('endDate')(next ?? '')}
                  placeholder="结束日期"
                  value={value.endDate || undefined}
                />
              </div>
            </div>
            <div className="flex items-center justify-between border-t border-line-subtle pt-3">
              <Button
                disabled={advancedCount === 0}
                icon={<RotateCcw aria-hidden />}
                onClick={() =>
                  onChange({
                    ...value,
                    authorId: '',
                    endDate: '',
                    path: '',
                    startDate: '',
                  })
                }
                size="sm"
                tone="ghost"
              >
                清空条件
              </Button>
              <Button onClick={() => setPopoverOpen(false)} size="sm" tone="primary">
                完成
              </Button>
            </div>
          </Popover.Content>
        </Popover.Root>

        {hasAnyFilter ? (
          <Button
            icon={<RotateCcw aria-hidden />}
            onClick={() => onChange(EMPTY_FILTER)}
            size="md"
            tone="ghost"
          >
            重置全部
          </Button>
        ) : null}
      </div>

      {advancedChips.length > 0 ? (
        <div className="flex flex-wrap items-center gap-1.5">
          {advancedChips.map((chip) => (
            <span
              className="
                inline-flex items-center gap-1 rounded-pill border border-accent-line bg-accent-wash
                py-1 pr-1.5 pl-3 font-mono text-caption text-accent-solid
              "
              key={chip.key}
            >
              <span className="max-w-60 truncate">{chip.label}</span>
              <button
                aria-label={`移除筛选 ${chip.label}`}
                className="
                  grid size-5 press place-items-center rounded-pill text-accent-solid
                  transition-colors duration-feedback ease-out-soft
                  mouse:hover:bg-accent-selected
                "
                onClick={chip.onClear}
                type="button"
              >
                <X aria-hidden className="size-3" />
              </button>
            </span>
          ))}
        </div>
      ) : null}
    </section>
  );
};
