import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { resolveLcdxAssetUrl } from '@/lib/customCharts/api';
import {
  formatDuration,
  packageStatusBadgeClass,
  reviewStatusBadgeClass,
  type CustomChartSummary,
} from '@/lib/customCharts/models';
import { maiAssetsHost } from '@/lib/utils';

const FALLBACK_COVER = `${maiAssetsHost}assets/mai2/jacket/UI_Jacket_000000.webp`;

export function CustomChartCard({
  chart,
  extraActions,
  showLatestAdvice = false,
}: {
  chart: CustomChartSummary;
  extraActions?: ReactNode;
  showLatestAdvice?: boolean;
}) {
  const { t } = useTranslation();

  return (
    <div className="card">
      <div className="card-body d-flex flex-column flex-md-row gap-3 align-items-start align-items-md-center">
        <img
          src={resolveLcdxAssetUrl(chart.coverUrl) || FALLBACK_COVER}
          onError={(e) => {
            if (e.currentTarget.src !== FALLBACK_COVER) e.currentTarget.src = FALLBACK_COVER;
          }}
          className="custom-chart-cover"
          alt={chart.title}
        />

        <div className="flex-grow-1 min-w-0">
          <div className="d-flex flex-wrap align-items-center gap-2 mb-1">
            <Link
              to={`/mai2/custom-charts/${chart.id}`}
              className="fw-bold text-decoration-none fs-6 text-truncate"
            >
              {chart.title || chart.majdataId}
            </Link>
            <span className={`badge ${reviewStatusBadgeClass(chart.reviewStatus)}`}>
              {t(`customCharts:ReviewStatus.${chart.reviewStatus}`)}
            </span>
            <span className={`badge ${packageStatusBadgeClass(chart.packageStatus)}`}>
              {t(`customCharts:PackageStatus.${chart.packageStatus}`)}
            </span>
            <span className="badge bg-dark-subtle text-body border">
              {t(`customCharts:ChartType.${chart.chartType}`)}
            </span>
            {chart.musicId != null && (
              <span className="badge bg-primary">ID {chart.musicId}</span>
            )}
          </div>

          <div className="small text-muted text-truncate">
            {chart.artist} · {t('customCharts:ListPage.Designer')}: {chart.designer || '-'} ·{' '}
            {t('customCharts:ListPage.Submitter')}: {chart.submitterUserName} ·{' '}
            {t('customCharts:ListPage.Duration')}: {formatDuration(chart.durationSeconds)}
          </div>

          {chart.levels.some((lv) => Boolean(lv)) && (
            <div className="d-flex flex-wrap gap-1 mt-1">
              {chart.levels.map((lv, idx) =>
                lv ? (
                  <span key={`${idx}-${lv}`} className="badge bg-secondary-subtle text-body custom-chart-level-pill">
                    {lv}
                  </span>
                ) : null,
              )}
            </div>
          )}

          {showLatestAdvice && chart.latestReview?.comment && (
            <div className="mt-2 small text-body-secondary bg-body-tertiary rounded px-2 py-1">
              <strong>{t('customCharts:MinePage.LatestAdvice')}: </strong>
              {chart.latestReview.comment}
            </div>
          )}
        </div>

        <div className="d-flex flex-wrap gap-2 flex-shrink-0">
          {extraActions}
          <Link to={`/mai2/custom-charts/${chart.id}`} className="btn btn-sm btn-outline-primary">
            {t('customCharts:ListPage.ViewDetail')}
          </Link>
        </div>
      </div>
    </div>
  );
}
