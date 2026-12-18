import { useEffect, useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { BModal } from '@/components/shared/BModal';
import { customChartsApi } from '@/lib/customCharts/api';
import { CUSTOM_CHART_TYPE, type CustomChartDetail } from '@/lib/customCharts/models';
import { notice } from '@/lib/message';
import { isOk } from '@/lib/models';

const DIFF_SLOT_LABELS = ['BASIC', 'ADVANCED', 'EXPERT', 'MASTER', 'Re:MASTER'] as const;

export function ReviewerEditChartModal({
  open,
  chart,
  onClose,
  onSaved,
}: {
  open: boolean;
  chart: CustomChartDetail;
  onClose: () => void;
  onSaved: (updated: CustomChartDetail) => void;
}) {
  const { t } = useTranslation();
  const [title, setTitle] = useState('');
  const [artist, setArtist] = useState('');
  const [designer, setDesigner] = useState('');
  const [chartType, setChartType] = useState<number>(CUSTOM_CHART_TYPE.DX);
  const [levels, setLevels] = useState<string[]>(['', '', '', '', '']);
  const [durationSeconds, setDurationSeconds] = useState('');
  const [hasVideo, setHasVideo] = useState(false);
  const [majdataUrl, setMajdataUrl] = useState('');
  const [submitterNote, setSubmitterNote] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return;
    setTitle(chart.title ?? '');
    setArtist(chart.artist ?? '');
    setDesigner(chart.designer ?? '');
    setChartType(chart.chartType);
    setLevels(DIFF_SLOT_LABELS.map((_, idx) => chart.levels[idx] ?? ''));
    setDurationSeconds(chart.durationSeconds != null ? String(chart.durationSeconds) : '');
    setHasVideo(Boolean(chart.hasVideo));
    setMajdataUrl(chart.majdataUrl ?? '');
    setSubmitterNote(chart.submitterNote ?? '');
  }, [open, chart]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (submitting) return;

    const trimmedDur = durationSeconds.trim();
    const parsedDur = trimmedDur ? Number(trimmedDur) : 0;
    if (trimmedDur && (!Number.isFinite(parsedDur) || parsedDur < 0)) {
      notice('Invalid duration');
      return;
    }

    setSubmitting(true);
    try {
      const resp = await customChartsApi.reviewerUpdateChart(chart.id, {
        title: title.trim(),
        artist: artist.trim(),
        designer: designer.trim(),
        chartType,
        levels: levels.map((lv) => lv.trim()),
        durationSeconds: Math.round(parsedDur),
        hasVideo,
        majdataUrl: majdataUrl.trim() || undefined,
        submitterNote: submitterNote.trim(),
      });

      if (!isOk(resp) || !resp.data) {
        notice(resp?.status?.message ?? t('customCharts:Common.LoadFailed'));
        return;
      }

      notice(t('customCharts:ReviewerEditModal.SuccessToast'));
      onSaved(resp.data);
      onClose();
    } catch (err) {
      notice(typeof err === 'string' ? err : t('customCharts:Common.LoadFailed'));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <BModal open={open} onClose={onClose} title={t('customCharts:ReviewerEditModal.Title')}>
      <form onSubmit={handleSubmit} className="d-flex flex-column gap-3">
        <div className="small text-muted">{t('customCharts:ReviewerEditModal.Hint')}</div>

        <div className="row g-2">
          <div className="col-md-6">
            <label className="form-label fw-semibold small">{t('customCharts:ReviewerEditModal.TitleLabel')}</label>
            <input
              type="text"
              className="form-control form-control-sm"
              maxLength={256}
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
          </div>
          <div className="col-md-6">
            <label className="form-label fw-semibold small">{t('customCharts:ReviewerEditModal.ArtistLabel')}</label>
            <input
              type="text"
              className="form-control form-control-sm"
              maxLength={256}
              value={artist}
              onChange={(e) => setArtist(e.target.value)}
            />
          </div>
          <div className="col-md-6">
            <label className="form-label fw-semibold small">{t('customCharts:ReviewerEditModal.DesignerLabel')}</label>
            <input
              type="text"
              className="form-control form-control-sm"
              maxLength={256}
              value={designer}
              onChange={(e) => setDesigner(e.target.value)}
            />
          </div>
          <div className="col-md-3">
            <label className="form-label fw-semibold small">{t('customCharts:ReviewerEditModal.ChartTypeLabel')}</label>
            <select
              className="form-select form-select-sm"
              value={chartType}
              onChange={(e) => setChartType(Number(e.target.value))}
            >
              <option value={CUSTOM_CHART_TYPE.DX}>{t('customCharts:ChartType.1')}</option>
              <option value={CUSTOM_CHART_TYPE.Standard}>{t('customCharts:ChartType.0')}</option>
            </select>
          </div>
          <div className="col-md-3">
            <label className="form-label fw-semibold small">{t('customCharts:ReviewerEditModal.DurationLabel')}</label>
            <input
              type="number"
              className="form-control form-control-sm"
              min={0}
              value={durationSeconds}
              onChange={(e) => setDurationSeconds(e.target.value)}
            />
          </div>
        </div>

        <div>
          <label className="form-label fw-semibold small mb-1">{t('customCharts:ReviewerEditModal.LevelsLabel')}</label>
          <div className="row g-2">
            {DIFF_SLOT_LABELS.map((slot, idx) => (
              <div className="col" key={slot}>
                <div className="text-muted mb-1" style={{ fontSize: '0.72rem' }}>{slot}</div>
                <input
                  type="text"
                  className="form-control form-control-sm"
                  maxLength={12}
                  value={levels[idx] ?? ''}
                  onChange={(e) =>
                    setLevels((prev) => prev.map((v, i) => (i === idx ? e.target.value : v)))
                  }
                />
              </div>
            ))}
          </div>
        </div>

        <div>
          <label className="form-label fw-semibold small">{t('customCharts:ReviewerEditModal.MajdataUrlLabel')}</label>
          <input
            type="url"
            className="form-control form-control-sm"
            value={majdataUrl}
            onChange={(e) => setMajdataUrl(e.target.value)}
          />
        </div>

        <div className="form-check">
          <input
            id="reviewerEditHasVideo"
            type="checkbox"
            className="form-check-input"
            checked={hasVideo}
            onChange={(e) => setHasVideo(e.target.checked)}
          />
          <label className="form-check-label small" htmlFor="reviewerEditHasVideo">
            {t('customCharts:ReviewerEditModal.HasVideoLabel')}
          </label>
        </div>

        <div>
          <label className="form-label fw-semibold small">{t('customCharts:ReviewerEditModal.NoteLabel')}</label>
          <textarea
            className="form-control form-control-sm"
            rows={2}
            maxLength={2000}
            value={submitterNote}
            onChange={(e) => setSubmitterNote(e.target.value)}
          />
        </div>

        <div className="d-flex justify-content-end gap-2">
          <button type="button" className="btn btn-outline-secondary btn-sm" onClick={onClose} disabled={submitting}>
            {t('customCharts:ReviewerEditModal.Cancel')}
          </button>
          <button type="submit" className="btn btn-primary btn-sm" disabled={submitting}>
            {t('customCharts:ReviewerEditModal.Save')}
          </button>
        </div>
      </form>
    </BModal>
  );
}
