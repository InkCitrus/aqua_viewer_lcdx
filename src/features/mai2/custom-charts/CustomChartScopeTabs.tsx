import { useTranslation } from 'react-i18next';
import type { SongListScope } from '@/lib/customCharts/customMusic';

const SCOPES: Array<{ value: SongListScope; labelKey: string }> = [
  { value: 'all', labelKey: 'customCharts:Scope.All' },
  { value: 'official', labelKey: 'customCharts:Scope.Official' },
  { value: 'custom', labelKey: 'customCharts:Scope.Custom' },
];

export function CustomChartScopeTabs({
  value,
  onChange,
}: {
  value: SongListScope;
  onChange: (scope: SongListScope) => void;
}) {
  const { t } = useTranslation();

  return (
    <div className="btn-group btn-group-sm mb-2" role="group" aria-label="Song scope">
      {SCOPES.map((item) => (
        <button
          key={item.value}
          type="button"
          className={`btn ${value === item.value ? 'btn-primary' : 'btn-outline-secondary'}`}
          onClick={() => onChange(item.value)}
        >
          {t(item.labelKey)}
        </button>
      ))}
    </div>
  );
}
