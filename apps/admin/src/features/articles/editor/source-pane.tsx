/** Markdown / MDC 原文编辑模式：采用原生 field-sizing: content 文本框 */
export const SourcePane = ({
  onChange,
  onRequestSave,
  value,
}: {
  onChange: (next: string) => void;
  onRequestSave: () => void;
  value: string;
}) => (
  <textarea
    aria-label="Markdown / MDC 源码"
    className="
      field-auto min-h-120 w-full resize-none bg-transparent font-mono text-label/relaxed text-ink
      outline-none
      placeholder:text-ink-subtle
    "
    onChange={(event) => onChange(event.target.value)}
    onKeyDown={(event) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 's') {
        event.preventDefault();
        onRequestSave();
      }
    }}
    placeholder="直接编辑 Markdown / MDC 原文…"
    rows={20}
    spellCheck={false}
    value={value}
  />
);
