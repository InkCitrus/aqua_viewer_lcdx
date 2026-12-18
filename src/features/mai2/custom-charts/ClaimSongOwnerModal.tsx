import { useEffect, useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { BModal } from '@/components/shared/BModal';
import { customChartsApi } from '@/lib/customCharts/api';
import type { CustomSongDetail } from '@/lib/customCharts/models';
import { notice } from '@/lib/message';
import { isOk } from '@/lib/models';

export function ClaimSongOwnerModal({
  open,
  song,
  onClose,
  onSaved,
}: {
  open: boolean;
  song: CustomSongDetail | null;
  onClose: () => void;
  onSaved: (updated: CustomSongDetail) => void;
}) {
  const { t } = useTranslation();
  const [qqInput, setQqInput] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open || !song) return;
    setQqInput(song.ownerQQ != null ? String(song.ownerQQ) : '');
  }, [open, song]);

  if (!song) return null;

  async function submitOwner(ownerQQ: number | null) {
    if (!song || submitting) return;
    setSubmitting(true);
    try {
      const resp = await customChartsApi.claimSongOwner(song.musicId, ownerQQ);
      if (!isOk(resp) || !resp.data) {
        notice(resp?.status?.message ?? t('customCharts:Common.LoadFailed'));
        return;
      }
      notice(t(ownerQQ != null ? 'customCharts:ClaimOwnerModal.ClaimSuccess' : 'customCharts:ClaimOwnerModal.UnclaimSuccess'));
      onSaved(resp.data);
      onClose();
    } catch (err) {
      notice(typeof err === 'string' ? err : t('customCharts:Common.LoadFailed'));
    } finally {
      setSubmitting(false);
    }
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const parsed = Number(qqInput.trim());
    if (!Number.isInteger(parsed) || parsed <= 0) {
      notice(t('customCharts:ClaimOwnerModal.InvalidQq'));
      return;
    }
    void submitOwner(parsed);
  }

  return (
    <BModal open={open} onClose={onClose} title={`${t('customCharts:ClaimOwnerModal.Title')} #${song.musicId}`}>
      <form onSubmit={handleSubmit} className="d-flex flex-column gap-3">
        <div className="small text-muted">{t('customCharts:ClaimOwnerModal.Description')}</div>

        <div>
          <label className="form-label fw-semibold small">{t('customCharts:ClaimOwnerModal.QqLabel')}</label>
          <input
            type="number"
            className="form-control"
            min={1}
            required
            placeholder={t('customCharts:ClaimOwnerModal.QqPlaceholder')}
            value={qqInput}
            onChange={(e) => setQqInput(e.target.value)}
          />
        </div>

        <div className="d-flex justify-content-between gap-2">
          <div>
            {song.ownerQQ != null && (
              <button
                type="button"
                className="btn btn-outline-danger btn-sm"
                disabled={submitting}
                onClick={() => void submitOwner(null)}
              >
                {t('customCharts:ClaimOwnerModal.Unclaim')}
              </button>
            )}
          </div>
          <div className="d-flex gap-2">
            <button type="button" className="btn btn-outline-secondary btn-sm" onClick={onClose} disabled={submitting}>
              {t('customCharts:ClaimOwnerModal.Cancel')}
            </button>
            <button type="submit" className="btn btn-primary btn-sm" disabled={submitting}>
              {t('customCharts:ClaimOwnerModal.Save')}
            </button>
          </div>
        </div>
      </form>
    </BModal>
  );
}
