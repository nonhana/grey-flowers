import { Gauge } from 'lucide-react';
import { useState } from 'react';

import { readApiDelayMs, writeApiDelayMs } from '@/app/api/delay';
import { Button, IconButton } from '@/ui/primitives/button';
import { controlClass } from '@/ui/primitives/field';
import { Popover } from '@/ui/primitives/popover';
import { Hint } from '@/ui/primitives/tooltip';

const PRESETS = [0, 300, 1000, 3000] as const;

export const ApiDelayControl = () => {
  const [value, setValue] = useState(() => readApiDelayMs());
  const [draft, setDraft] = useState('');
  const [open, setOpen] = useState(false);

  const apply = (ms: number) => {
    writeApiDelayMs(ms);
    setValue(ms);
    setDraft('');
    setOpen(false);
  };

  const applyDraft = () => {
    const ms = Number(draft);
    if (Number.isFinite(ms) && ms >= 0) apply(ms);
  };

  const label = value > 0 ? `接口延迟 ${value} ms` : '接口延迟（调试）';

  return (
    <Popover.Root onOpenChange={setOpen} open={open}>
      <Hint label={label} side="bottom">
        <Popover.Trigger
          render={
            <IconButton label={label} size="sm" tone={value > 0 ? 'local' : 'ghost'}>
              <Gauge aria-hidden />
            </IconButton>
          }
        />
      </Hint>
      <Popover.Content align="end" className="grid w-64 gap-3 p-3.5">
        <div className="flex items-baseline justify-between gap-3">
          <span className="text-caption font-medium text-ink">接口延迟</span>
          <span className="font-mono text-caption text-ink-subtle">
            {value > 0 ? `${value} ms` : '关闭'}
          </span>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {PRESETS.map((ms) => (
            <Button
              key={ms}
              onClick={() => apply(ms)}
              size="sm"
              tone={value === ms ? 'local' : 'outline'}
            >
              {ms === 0 ? '关闭' : `${ms}ms`}
            </Button>
          ))}
        </div>

        <div className="flex items-center gap-1.5">
          <input
            aria-label="自定义延迟毫秒数"
            className={controlClass}
            inputMode="numeric"
            min={0}
            onChange={(event) => setDraft(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter') applyDraft();
            }}
            placeholder="自定义 ms"
            type="number"
            value={draft}
          />
          <Button
            disabled={!draft.trim() || !Number.isFinite(Number(draft)) || Number(draft) < 0}
            onClick={applyDraft}
            size="sm"
            tone="outline"
          >
            应用
          </Button>
        </div>

        <p className="text-micro text-ink-subtle">
          仅开发模式生效，localStorage 持久化，可用 ?apiDelay=3000 临时覆盖
        </p>
      </Popover.Content>
    </Popover.Root>
  );
};
