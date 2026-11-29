import type { FriendAdmin, FriendCreateInput } from '@grey-flowers/contracts';
import { friendCreateInputSchema } from '@grey-flowers/contracts';
import { useMutation } from '@tanstack/react-query';
import { ClipboardPaste, TriangleAlert } from 'lucide-react';
import { useState } from 'react';

import { apiClient, isApiRequestError } from '@/app/api/index';
import { invalidateFriendsAfterMutation } from '@/app/server-state/modules/friends';
import { useOpenSession } from '@/hooks/use-open-session';
import { parseLinkJson } from '@/lib/link-json';
import { toast } from '@/lib/toast';
import { Button } from '@/ui/primitives/button';
import { AppDialog } from '@/ui/primitives/dialog';
import { TextAreaField, TextField } from '@/ui/primitives/field';
import { AlertBanner } from '@/ui/primitives/surface';

interface FriendForm {
  color: string;
  description: string;
  image: string;
  owner: string;
  site: string;
  url: string;
}

const EMPTY_FORM: FriendForm = {
  color: '',
  description: '',
  image: '',
  owner: '',
  site: '',
  url: '',
};

const JSON_PLACEHOLDER = `{
  "site": "Greyflowers",
  "owner": "non_hana",
  "url": "https://caelum.moe",
  "description": "…",
  "image": "https://…"
}
`;

const FriendFormBody = ({
  friend,
  onClose,
}: {
  friend: FriendAdmin | null;
  onClose: () => void;
}) => {
  const [form, setForm] = useState<FriendForm>(() =>
    friend
      ? {
          color: friend.color ?? '',
          description: friend.description,
          image: friend.image,
          owner: friend.owner,
          site: friend.site,
          url: friend.url,
        }
      : EMPTY_FORM,
  );
  const [pasteOpen, setPasteOpen] = useState(false);
  const [pasteText, setPasteText] = useState('');
  const [pasteError, setPasteError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const saveMutation = useMutation({
    mutationFn: (input: FriendCreateInput) =>
      friend ? apiClient.friends.update(friend.id, input) : apiClient.friends.create(input),
    onError: (saveError, input) => {
      setError(
        isApiRequestError(saveError, 'CONFLICT')
          ? `URL「${input.url}」已被其他友链使用`
          : isApiRequestError(saveError)
            ? saveError.message
            : '保存失败，请重试',
      );
    },
    onSuccess: async () => {
      onClose();
      await invalidateFriendsAfterMutation();
      toast.success(friend ? '已保存修改' : '友链已创建');
    },
  });

  const applyPaste = () => {
    const result = parseLinkJson(pasteText, friendCreateInputSchema);
    if (!result.ok) {
      setPasteError(result.error);
      return;
    }
    setForm(result.form);
    setError(null);
    setPasteError(null);
    setPasteText('');
    setPasteOpen(false);
    toast.success('已解析并填充，检查无误后保存');
  };

  const save = () => {
    const parsed = friendCreateInputSchema.safeParse({
      color: form.color === '' ? undefined : form.color,
      description: form.description,
      image: form.image,
      owner: form.owner,
      site: form.site,
      url: form.url,
    });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? '保存失败');
      return;
    }
    setError(null);
    saveMutation.mutate(parsed.data);
  };

  return (
    <div className="grid gap-4">
      <div>
        <Button
          icon={<ClipboardPaste aria-hidden />}
          onClick={() => setPasteOpen((open) => !open)}
          size="sm"
          tone="outline"
        >
          {pasteOpen ? '收起 JSON 粘贴' : '粘贴 JSON 快速填充'}
        </Button>
      </div>

      {pasteOpen ? (
        <div className="grid gap-2.5 rounded-control bg-surface-subtle p-3.5">
          <TextAreaField
            description="粘贴后自动填入下方表单，兼容旧模板的 desc 字段"
            inputClassName="font-mono text-caption"
            label="站点信息 JSON"
            onChange={setPasteText}
            placeholder={JSON_PLACEHOLDER}
            rows={6}
            value={pasteText}
          />
          {pasteError ? (
            <p className="flex items-start gap-1.5 text-caption text-danger-ink">
              <TriangleAlert aria-hidden className="mt-0.5 size-3.5 shrink-0" />
              {pasteError}
            </p>
          ) : null}
          <div className="flex justify-end">
            <Button onClick={applyPaste} size="sm" tone="primary">
              解析并填充
            </Button>
          </div>
        </div>
      ) : null}

      <TextField
        label="站点名"
        onChange={(value) => setForm((current) => ({ ...current, site: value }))}
        required
        value={form.site}
      />

      <TextField
        label="站长"
        onChange={(value) => setForm((current) => ({ ...current, owner: value }))}
        required
        value={form.owner}
      />

      <TextField
        inputClassName="font-mono text-caption"
        label="链接 URL"
        onChange={(value) => setForm((current) => ({ ...current, url: value }))}
        placeholder="https://"
        required
        value={form.url}
      />

      <TextField
        inputClassName="font-mono text-caption"
        label="头像 URL"
        onChange={(value) => setForm((current) => ({ ...current, image: value }))}
        placeholder="https://"
        required
        value={form.image}
      />

      <TextAreaField
        label="描述"
        onChange={(value) => setForm((current) => ({ ...current, description: value }))}
        required
        value={form.description}
      />

      <TextField
        inputClassName="font-mono text-caption"
        label="主题色（可选）"
        onChange={(value) => setForm((current) => ({ ...current, color: value }))}
        placeholder="如十六进制色值，留空使用默认色"
        value={form.color}
      />

      {error ? <AlertBanner tone="danger">{error}</AlertBanner> : null}

      <div className="flex justify-end gap-2 pt-1">
        <Button onClick={onClose} tone="outline">
          取消
        </Button>
        <Button busy={saveMutation.isPending} onClick={save} tone="primary">
          {friend ? '保存修改' : '创建'}
        </Button>
      </div>
    </div>
  );
};

export const FriendEditDialog = ({
  friend,
  onClose,
  onExited,
  open,
}: {
  friend: FriendAdmin | null;
  onClose: () => void;
  onExited?: () => void;
  open: boolean;
}) => {
  const session = useOpenSession(open);

  return (
    <AppDialog
      onExited={onExited}
      onOpenChange={(isOpen) => {
        if (!isOpen) onClose();
      }}
      open={open}
      size="form"
      title={friend ? `编辑「${friend.site}」` : '新建友链'}
    >
      <FriendFormBody friend={friend} key={session} onClose={onClose} />
    </AppDialog>
  );
};
