import { useTranslation } from 'react-i18next';
import { customMusicStore } from '@/lib/customCharts/customMusic';
import { useStore } from '@/lib/store';

export function CustomChartVersionFilter({
  selectedIds,
  onToggle,
}: {
  selectedIds: number[];
  onToggle: (versionId: number) => void;
}) {
  const { t } = useTranslation();
  const customState = useStore(customMusicStore);
  const versions = customState.versions;

  if (versions.length === 0) return null;

  return (
    <div className="col-12 mt-3 pt-2 border-top">
      <div className="small fw-semibold text-muted mb-2">{t('customCharts:SongList.CustomVersionsTitle')}</div>
      <div className="row justify-content-start g-2">
        {versions.map((ver) => (
          <div className="col-auto" key={`custom-ver-${ver.id}`}>
            <input
              type="checkbox"
              className="form-check-input checkbox-btn"
              id={`customVersion${ver.id}`}
              checked={selectedIds.includes(ver.id)}
              onChange={() => onToggle(ver.id)}
            />
            <label className="checkbox-label" htmlFor={`customVersion${ver.id}`}>
              {ver.name}
            </label>
          </div>
        ))}
      </div>
    </div>
  );
}
