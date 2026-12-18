import { useEffect, useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { setBotUserRoleProfile, useBotPermission } from '@/lib/botPermission';
import { customChartsApi } from '@/lib/customCharts/api';
import { notice } from '@/lib/message';
import { isOk } from '@/lib/models';

export function LcdxCommunityNameCard() {
  const { t } = useTranslation();
  const permission = useBotPermission();
  const [nameInput, setNameInput] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (permission.loaded) {
      setNameInput(permission.displayName ?? '');
    }
  }, [permission.loaded, permission.displayName]);

  async function handleSave(e: FormEvent) {
    e.preventDefault();
    if (saving) return;
    const trimmed = nameInput.trim();
    if (!trimmed || trimmed.length > 32 || trimmed.toLowerCase() === 'lcdx user') {
      notice(t('customCharts:RoleRegisterModal.InvalidName'));
      return;
    }

    setSaving(true);
    try {
      const resp = await customChartsApi.updateDisplayName(trimmed);
      if (!isOk(resp) || !resp.data) {
        notice(resp?.status?.message ?? t('customCharts:Common.LoadFailed'));
        return;
      }

      setBotUserRoleProfile(resp.data);
      setNameInput(resp.data.displayName ?? trimmed);
      notice(t('customCharts:SettingCard.Success'));
    } catch (err) {
      notice(typeof err === 'string' ? err : t('customCharts:Common.LoadFailed'));
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="card mb-3">
      <div className="card-header">{t('customCharts:SettingCard.Header')}</div>
      <div className="card-body">
        <h5 className="card-title">{t('customCharts:SettingCard.Title')}</h5>
        <div className="text-muted small mb-3">{t('customCharts:SettingCard.Subtitle')}</div>

        <div className="small mb-2">
          <strong>{t('customCharts:SettingCard.RoleLabel')}: </strong>
          <span className={`badge ${permission.isFumenTeam ? 'bg-primary' : 'bg-secondary'}`}>
            {t(`customCharts:SettingCard.RoleName${permission.userRole}`)}
          </span>
        </div>

        {permission.loaded && permission.needsRegistration && (
          <div className="alert alert-warning py-2 small mb-3">
            {t('customCharts:SettingCard.UnregisteredHint')}
          </div>
        )}

        <form onSubmit={handleSave} className="d-flex flex-column flex-sm-row gap-2 align-items-sm-end">
          <div className="flex-grow-1">
            <label className="form-label small fw-semibold mb-1">
              {t('customCharts:SettingCard.Label')}
            </label>
            <input
              type="text"
              className="form-control"
              maxLength={32}
              placeholder={t('customCharts:SettingCard.Placeholder')}
              value={nameInput}
              onChange={(e) => setNameInput(e.target.value)}
            />
          </div>
          <button type="submit" className="btn btn-primary flex-shrink-0" disabled={saving}>
            {t('customCharts:SettingCard.Save')}
          </button>
        </form>
      </div>
    </div>
  );
}
