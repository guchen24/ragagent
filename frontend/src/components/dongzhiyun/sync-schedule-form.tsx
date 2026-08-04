import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';

export type SyncScheduleValue = {
  enabled: boolean;
  cron: string;
  incremental: boolean;
  refreshFreq: number;
  pruneFreq: number;
};

type SyncScheduleFormProps = {
  value: SyncScheduleValue;
  lastResult?: React.ReactNode;
  onChange: (value: SyncScheduleValue) => void;
};

export function SyncScheduleForm({
  value,
  lastResult,
  onChange,
}: SyncScheduleFormProps) {
  const patch = (next: Partial<SyncScheduleValue>) =>
    onChange({ ...value, ...next });

  return (
    <section className="rounded-lg border border-border-button bg-[#F7F8FA] p-4">
      <div className="mb-4 flex items-start justify-between gap-4">
        <div>
          <h3 className="text-base font-medium text-text-primary">同步计划</h3>
          <p className="mt-1 text-sm text-text-secondary">
            配置后保存数据源即可生效，任务仍走现有同步队列和日志。
          </p>
        </div>
        <Switch
          checked={value.enabled}
          onCheckedChange={(enabled) => patch({ enabled })}
          aria-label="启用同步计划"
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="space-y-2">
          <Label>cron 表达式</Label>
          <Input
            value={value.cron}
            placeholder="0 */2 * * *"
            onChange={(event) => patch({ cron: event.target.value })}
            disabled={!value.enabled}
          />
          <p className="text-xs text-text-secondary">
            留空时按刷新频率执行；当前版本保存配置，不新增独立调度表。
          </p>
        </div>
        <div className="space-y-2">
          <Label>刷新频率</Label>
          <Input
            type="number"
            min={1}
            value={value.refreshFreq}
            onChange={(event) =>
              patch({ refreshFreq: Number(event.target.value) || 1 })
            }
            disabled={!value.enabled}
            suffix={<span className="px-2 text-text-secondary">分钟</span>}
          />
        </div>
        <div className="space-y-2">
          <Label>删除检测频率</Label>
          <Input
            type="number"
            min={1}
            value={value.pruneFreq}
            onChange={(event) =>
              patch({ pruneFreq: Number(event.target.value) || 1 })
            }
            disabled={!value.enabled}
            suffix={<span className="px-2 text-text-secondary">分钟</span>}
          />
        </div>
        <div className="space-y-2">
          <Label>增量策略</Label>
          <div className="flex h-10 items-center justify-between rounded-lg border border-border-button bg-bg-component px-3">
            <span className="text-sm text-text-primary">按 hash / 更新时间跳过未变化内容</span>
            <Switch
              checked={value.incremental}
              onCheckedChange={(incremental) => patch({ incremental })}
              disabled={!value.enabled}
            />
          </div>
        </div>
      </div>

      <div className="mt-3 text-xs text-text-secondary">
        最近执行：{lastResult || '暂无同步日志'}
      </div>
    </section>
  );
}
