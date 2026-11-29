import type { WorkAdmin, WorkCreateInput } from '@grey-flowers/contracts';
import { workCreateInputSchema } from '@grey-flowers/contracts';
import { useMutation } from '@tanstack/react-query';
import { ClipboardPaste, ImagePlus, TriangleAlert, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

import { apiClient, isApiRequestError } from '@/app/api/index';
import { invalidateWorksAfterMutation } from '@/app/server-state/modules/works';
import { useOpenSession } from '@/hooks/use-open-session';
import { parseLinkJson } from '@/lib/link-json';
import { toast } from '@/lib/toast';
import { FileDrop } from '@/ui/file-drop';
import { AssetImage } from '@/ui/image';
import { Button, IconButton } from '@/ui/primitives/button';
import { AppDialog, ConfirmDialog } from '@/ui/primitives/dialog';
import { FieldLabel, TextAreaField, TextField } from '@/ui/primitives/field';
import { AlertBanner } from '@/ui/primitives/surface';

const LOGO_ACCEPT_MAP: Record<string, ReadonlyArray<string>> = {
  'image/*': ['.avif', '.gif', '.jpeg', '.jpg', '.png', '.svg', '.webp'],
};

const SAFE_LOGO_CHAR_RE = /[^\p{L}\p{N}._-]/gu;

const WORK_JSON_PLACEHOLDER =
  '{"site": "Picals", "owner": "non_hana", "url": "https://picals.caelum.moe", "description": "…", "image": "https://…"}';

interface WorkForm {
  color: string;
  description: string;
  image: string;
  owner: string;
  site: string;
  url: string;
}

const EMPTY_FORM: WorkForm = {
  color: '',
  description: '',
  image: '',
  owner: '',
  site: '',
  url: '',
};

const WorkFormBody = ({ onClose, work }: { onClose: () => void; work: WorkAdmin | null }) => {
  const [form, setForm] = useState<WorkForm>(() =>
    work
      ? {
          color: work.color ?? '',
          description: work.description,
          image: work.image,
          owner: work.owner,
          site: work.site,
          url: work.url,
        }
      : EMPTY_FORM,
  );
  const [pasteOpen, setPasteOpen] = useState(false);
  const [pasteText, setPasteText] = useState('');
  const [pasteError, setPasteError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [logoFilename, setLogoFilename] = useState('');
  const [originalImage] = useState(work?.image ?? '');
  const [logoConfirm, setLogoConfirm] = useState<'remove' | 'replace' | null>(null);
  const pendingInputRef = useRef<WorkCreateInput | null>(null);
  const uploadedUrlRef = useRef<string | null>(null);

  // 外部系统同步：换图或卸载时回收本地 blob 预览对象 URL
  useEffect(
    () => () => {
      if (form.image.startsWith('blob:')) URL.revokeObjectURL(form.image);
    },
    [form.image],
  );

  const saveMutation = useMutation({
    mutationFn: async (input: WorkCreateInput) => {
      let image = input.image;
      if (work && originalImage !== '') {
        if (image === '' || logoFile !== null) {
          await apiClient.works.removeLogo(work.id);
        }
      }
      if (logoFile !== null) {
        let uploadedUrl = uploadedUrlRef.current;
        if (uploadedUrl === null) {
          const uploaded = await apiClient.works.uploadLogo({
            file: logoFile,
            filename: logoFilename.trim(),
          });
          uploadedUrl = uploaded.deliveryUrl;
          uploadedUrlRef.current = uploadedUrl;
        }
        image = uploadedUrl;
      }
      const finalInput = { ...input, image };
      return work
        ? apiClient.works.update(work.id, finalInput)
        : apiClient.works.create(finalInput);
    },
    onError: (saveError, input) => {
      setError(
        isApiRequestError(saveError, 'CONFLICT')
          ? `URL「${input.url}」已被其他作品使用`
          : isApiRequestError(saveError)
            ? saveError.message
            : '保存失败，请重试',
      );
    },
    onSuccess: async () => {
      if (form.image.startsWith('blob:')) URL.revokeObjectURL(form.image);
      onClose();
      await invalidateWorksAfterMutation();
      toast.success(work ? '已保存修改' : '作品已创建');
    },
  });

  const applyPaste = () => {
    const result = parseLinkJson(pasteText, workCreateInputSchema);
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
    if (logoFile !== null && logoFilename.trim() === '') {
      setError('请填写上传文件名');
      return;
    }
    const parsed = workCreateInputSchema.safeParse({
      color: form.color === '' ? undefined : form.color,
      description: form.description,
      image: form.image.startsWith('blob:') ? '' : form.image,
      owner: form.owner,
      site: form.site,
      url: form.url,
    });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? '保存失败');
      return;
    }
    setError(null);
    if (work && originalImage !== '' && (parsed.data.image === '' || logoFile !== null)) {
      setLogoConfirm(logoFile !== null ? 'replace' : 'remove');
      pendingInputRef.current = parsed.data;
      return;
    }
    saveMutation.mutate(parsed.data);
  };

  const confirmLogoAction = () => {
    const input = pendingInputRef.current;
    setLogoConfirm(null);
    pendingInputRef.current = null;
    if (!input) return;
    saveMutation.mutate(input);
  };

  const onLogoFile = (file: File) => {
    setLogoFile(file);
    setLogoFilename(file.name.replace(SAFE_LOGO_CHAR_RE, '-'));
    setForm((current) => ({ ...current, image: URL.createObjectURL(file) }));
  };

  const clearLogoSelection = () => {
    if (form.image.startsWith('blob:')) URL.revokeObjectURL(form.image);
    setLogoFile(null);
    setLogoFilename('');
    uploadedUrlRef.current = null;
    setForm((current) => ({ ...current, image: '' }));
  };

  return (
    <>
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
              label="作品信息 JSON"
              onChange={setPasteText}
              placeholder={WORK_JSON_PLACEHOLDER}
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
          label="作品名"
          onChange={(value) => setForm((current) => ({ ...current, site: value }))}
          required
          value={form.site}
        />

        <TextField
          label="作者"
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

        <div className="grid gap-2">
          <FieldLabel>Logo</FieldLabel>
          {form.image === '' && logoFile === null ? (
            <FileDrop accept={LOGO_ACCEPT_MAP} onFile={onLogoFile}>
              <ImagePlus aria-hidden className="size-4 shrink-0 text-accent-solid" />
              <span>点击选择或拖入图片（png / jpg / webp / svg / gif / avif）</span>
            </FileDrop>
          ) : (
            <div className="flex items-center gap-3">
              <div
                className="
                  grid size-16 shrink-0 place-items-center overflow-hidden rounded-thumb
                  bg-surface-subtle shadow-ambient
                "
              >
                <AssetImage alt="Logo 预览" className="size-full object-contain" src={form.image} />
              </div>
              {logoFile !== null ? (
                <TextField
                  className="flex-1"
                  description="同名文件已存在时需要换一个名字"
                  inputClassName="font-mono text-caption"
                  label="上传文件名"
                  onChange={setLogoFilename}
                  value={logoFilename}
                />
              ) : (
                <p
                  className="min-w-0 flex-1 truncate font-mono text-caption text-ink-subtle"
                  title={form.image}
                >
                  {form.image}
                </p>
              )}
              <IconButton
                className="
                  text-ink-subtle
                  mouse:hover:bg-danger-wash mouse:hover:text-danger-ink
                "
                label={logoFile !== null ? '取消已选文件' : '移除 Logo'}
                onClick={clearLogoSelection}
                size="sm"
                tone="ghost"
              >
                <X aria-hidden />
              </IconButton>
            </div>
          )}
        </div>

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
            {work ? '保存修改' : '创建'}
          </Button>
        </div>
      </div>

      <ConfirmDialog
        busy={saveMutation.isPending}
        confirmLabel={logoConfirm === 'replace' ? '更换 Logo' : '移除 Logo'}
        description={
          logoConfirm === 'replace'
            ? '确认后将删除原 Logo 并上传新图片，此操作无法撤销'
            : '确认后将删除当前 Logo 文件，此操作无法恢复'
        }
        onConfirm={confirmLogoAction}
        onOpenChange={(open) => {
          if (!open) {
            setLogoConfirm(null);
            pendingInputRef.current = null;
          }
        }}
        open={logoConfirm !== null}
        title={logoConfirm === 'replace' ? '是否确认更换 Logo？' : '是否确认移除 Logo？'}
        tone="destructive"
      />
    </>
  );
};

export const WorkEditDialog = ({
  onClose,
  onExited,
  open,
  work,
}: {
  onClose: () => void;
  onExited?: () => void;
  open: boolean;
  work: WorkAdmin | null;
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
      title={work ? `编辑「${work.site}」` : '新建作品'}
    >
      <WorkFormBody key={session} onClose={onClose} work={work} />
    </AppDialog>
  );
};
