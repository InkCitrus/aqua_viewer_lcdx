import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { BoxArrowUpRight, Clipboard } from 'react-bootstrap-icons';
import { customChartsApi, resolveLcdxAssetUrl } from '@/lib/customCharts/api';
import { handleMai2JacketError, resolveMai2Jacket } from '@/lib/customCharts/customMusic';
import {
  CHART_REVIEW_STATUS,
  formatDuration,
  packageStatusBadgeClass,
  reviewStatusBadgeClass,
  type CustomChartDetail,
  type CustomChartReview,
  type CustomSongDetail,
} from '@/lib/customCharts/models';
import { notice } from '@/lib/message';
import { isOk } from '@/lib/models';
import { maiAssetsHost } from '@/lib/utils';
import { ClaimSongOwnerModal } from './ClaimSongOwnerModal';
import { CommentSection } from './CommentSection';
import { EditCustomSongModal } from './EditCustomSongModal';
import { PackageChartModal } from './PackageChartModal';
import { ReviewerEditChartModal } from './ReviewerEditChartModal';
import { SubmitChartModal } from './SubmitChartModal';
import './custom-charts.css';

export function CustomChartDetailPage() {
  const { t } = useTranslation();
  const { id, musicId: musicIdParam } = useParams();
  const isMusicRoute = musicIdParam != null;
  const chartId = id != null ? Number(id) : NaN;
  const songMusicId = musicIdParam != null ? Number(musicIdParam) : NaN;

  const [songDetail, setSongDetail] = useState<CustomSongDetail | null>(null);
  const [detail, setDetail] = useState<CustomChartDetail | null>(null);
  const [reviews, setReviews] = useState<CustomChartReview[]>([]);
  const [loading, setLoading] = useState(true);

  const [editOpen, setEditOpen] = useState(false);
  const [reviewerEditOpen, setReviewerEditOpen] = useState(false);
  const [editSongOpen, setEditSongOpen] = useState(false);
  const [claimOwnerOpen, setClaimOwnerOpen] = useState(false);
  const [editingSong, setEditingSong] = useState<CustomSongDetail | null>(null);
  const [loadingSongForEdit, setLoadingSongForEdit] = useState(false);
  const [packageOpen, setPackageOpen] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const [targetStatus, setTargetStatus] = useState<string>('');
  const [reviewComment, setReviewComment] = useState('');
  const [reviewSubmitting, setReviewSubmitting] = useState(false);

  const loadAll = useCallback(async () => {
    if (isMusicRoute) {
      if (!Number.isFinite(songMusicId) || songMusicId <= 0) {
        setSongDetail(null);
        setDetail(null);
        setReviews([]);
        setLoading(false);
        return;
      }

      setLoading(true);
      try {
        const songResp = await customChartsApi.getSongDetail(songMusicId);
        if (isOk(songResp) && songResp.data) {
          setSongDetail(songResp.data);
          if (songResp.data.hasSubmission && songResp.data.submission) {
            setDetail(songResp.data.submission);
            const reviewsResp = await customChartsApi.getReviews(songResp.data.submission.id);
            setReviews(isOk(reviewsResp) && reviewsResp.data ? reviewsResp.data : []);
          } else {
            setDetail(null);
            setReviews([]);
          }
        } else {
          setSongDetail(null);
          setDetail(null);
          notice(songResp?.status?.message ?? t('customCharts:Common.LoadFailed'));
        }
      } catch {
        notice(t('customCharts:Common.LoadFailed'));
      } finally {
        setLoading(false);
      }
      return;
    }

    if (!Number.isFinite(chartId) || chartId <= 0) {
      setSongDetail(null);
      setDetail(null);
      setLoading(false);
      return;
    }

    setLoading(true);
    setSongDetail(null);
    try {
      const [detailResp, reviewsResp] = await Promise.all([
        customChartsApi.getDetail(chartId),
        customChartsApi.getReviews(chartId),
      ]);
      if (isOk(detailResp) && detailResp.data) {
        setDetail(detailResp.data);
      } else {
        setDetail(null);
        notice(detailResp?.status?.message ?? t('customCharts:Common.LoadFailed'));
      }
      if (isOk(reviewsResp) && reviewsResp.data) {
        setReviews(reviewsResp.data);
      }
    } catch {
      notice(t('customCharts:Common.LoadFailed'));
    } finally {
      setLoading(false);
    }
  }, [chartId, isMusicRoute, songMusicId, t]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  async function handleCopyUrl() {
    if (!detail) return;
    try {
      await navigator.clipboard.writeText(detail.majdataUrl);
      notice(t('customCharts:DetailPage.CopiedUrl'));
    } catch {
      notice(t('customCharts:Common.LoadFailed'));
    }
  }

  async function handleRefreshMetadata() {
    if (!detail || refreshing) return;
    setRefreshing(true);
    try {
      const resp = await customChartsApi.refreshMetadata(detail.id);
      if (isOk(resp) && resp.data) {
        setDetail(resp.data);
        notice(t('customCharts:DetailPage.MetadataRefreshed'));
      } else {
        notice(resp?.status?.message ?? t('customCharts:Common.LoadFailed'));
      }
    } catch {
      notice(t('customCharts:Common.LoadFailed'));
    } finally {
      setRefreshing(false);
    }
  }

  async function handleSubmitReview(e: FormEvent) {
    e.preventDefault();
    if (!detail || reviewSubmitting) return;
    if (targetStatus === '' && !reviewComment.trim()) return;

    setReviewSubmitting(true);
    try {
      const resp = await customChartsApi.addReview(detail.id, {
        toStatus: targetStatus === '' ? null : Number(targetStatus),
        comment: reviewComment.trim() || undefined,
      });
      if (!isOk(resp) || !resp.data) {
        notice(resp?.status?.message ?? t('customCharts:Common.LoadFailed'));
        return;
      }
      setDetail(resp.data);
      setTargetStatus('');
      setReviewComment('');
      notice(t('customCharts:DetailPage.ReviewSubmitted'));

      const reviewsResp = await customChartsApi.getReviews(detail.id);
      if (isOk(reviewsResp) && reviewsResp.data) {
        setReviews(reviewsResp.data);
      }
    } catch (err) {
      notice(typeof err === 'string' ? err : t('customCharts:Common.LoadFailed'));
    } finally {
      setReviewSubmitting(false);
    }
  }

  async function handleQueuePackage() {
    if (!detail) return;
    try {
      const resp = await customChartsApi.queuePackage(detail.id);
      if (isOk(resp) && resp.data) {
        setDetail(resp.data);
        notice(t('customCharts:DetailPage.QueuedSuccess'));
      } else {
        notice(resp?.status?.message ?? t('customCharts:Common.LoadFailed'));
      }
    } catch (err) {
      notice(typeof err === 'string' ? err : t('customCharts:Common.LoadFailed'));
    }
  }

  async function openSongEditor(musicId: number) {
    if (songDetail && songDetail.musicId === musicId) {
      setEditingSong(songDetail);
      setEditSongOpen(true);
      return;
    }
    if (loadingSongForEdit) return;
    setLoadingSongForEdit(true);
    try {
      const resp = await customChartsApi.getSongDetail(musicId);
      if (isOk(resp) && resp.data) {
        setSongDetail(resp.data);
        setEditingSong(resp.data);
        setEditSongOpen(true);
      } else {
        notice(resp?.status?.message ?? t('customCharts:Common.LoadFailed'));
      }
    } catch (err) {
      notice(typeof err === 'string' ? err : t('customCharts:Common.LoadFailed'));
    } finally {
      setLoadingSongForEdit(false);
    }
  }

  if (loading) {
    return <div className="py-5 text-center text-muted">Loading...</div>;
  }

  if (!detail && songDetail) {
    return (
      <div className="container-fluid px-0">
        <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
          <h1 className="page-heading mb-0">
            {t('customCharts:DetailPage.SongDetailTitle')} #{songDetail.musicId}
          </h1>
          <div className="d-flex gap-2">
            <Link to="/mai2/songlist" className="btn btn-outline-secondary btn-sm">
              {t('customCharts:DetailPage.BackToSongList')}
            </Link>
            <Link to="/mai2/custom-charts" className="btn btn-outline-secondary btn-sm">
              {t('customCharts:DetailPage.BackToList')}
            </Link>
          </div>
        </div>

        <div className="card mb-3">
          <div className="card-body d-flex flex-column flex-md-row gap-4">
            <img
              src={resolveMai2Jacket(songDetail.musicId)}
              onError={(e) =>
                handleMai2JacketError(e, songDetail.musicId, resolveLcdxAssetUrl(songDetail.coverUrl) || null)
              }
              className="custom-chart-cover-lg"
              alt={songDetail.name}
            />

            <div className="flex-grow-1 min-w-0">
              <div className="d-flex flex-wrap align-items-center gap-2 mb-2">
                <h3 className="mb-0 fw-bold">{songDetail.name || `Music #${songDetail.musicId}`}</h3>
                <span className="badge bg-secondary">
                  {t('customCharts:DetailPage.LegacyArchiveBadge')}
                </span>
                <span className="badge bg-info text-dark">
                  {songDetail.versionName}
                </span>
                <span className="badge bg-dark-subtle text-body border">
                  {t(`customCharts:ChartType.${songDetail.chartType}`)}
                </span>
              </div>

              <div className="row g-2 small mb-3">
                <div className="col-sm-6 col-lg-4">
                  <strong>Artist: </strong>{songDetail.artistName || '-'}
                </div>
                <div className="col-sm-6 col-lg-4">
                  <strong>{t('customCharts:ListPage.Designer')}: </strong>{songDetail.designer || '-'}
                </div>
                <div className="col-sm-6 col-lg-4">
                  <strong>{t('customCharts:DetailPage.MusicIdLabel')}: </strong>
                  <span className="badge bg-primary">{songDetail.musicId}</span>
                </div>
                <div className="col-sm-6 col-lg-4">
                  <strong>{t('customCharts:DetailPage.AddVersionLabel')}: </strong>
                  <span className="badge bg-info text-dark">
                    {songDetail.addVersion}: {songDetail.versionName}
                  </span>
                </div>
                {songDetail.bpm > 0 && (
                  <div className="col-sm-6 col-lg-4">
                    <strong>BPM: </strong>{songDetail.bpm}
                  </div>
                )}
                <div className="col-sm-12 col-lg-8">
                  <strong>{t('customCharts:DetailPage.OwnerLabel')}: </strong>
                  {songDetail.ownerQQ != null ? (
                    <>
                      <span className="badge bg-success-subtle text-success-emphasis border">
                        {songDetail.ownerUserName || songDetail.ownerQQ} ({songDetail.ownerQQ})
                      </span>
                      {!songDetail.ownerHasEmail && (
                        <span className="text-warning-emphasis ms-2">
                          {t('customCharts:DetailPage.OwnerNoEmailHint')}
                        </span>
                      )}
                    </>
                  ) : (
                    <span className="badge bg-secondary-subtle text-secondary-emphasis">
                      {t('customCharts:DetailPage.Unclaimed')}
                    </span>
                  )}
                </div>
              </div>

              {songDetail.levels.some((lv) => Boolean(lv) && lv !== '-') && (
                <div className="d-flex flex-wrap align-items-center gap-1 mb-3">
                  <strong className="small me-1">{t('customCharts:DetailPage.Levels')}:</strong>
                  {songDetail.levels.map((lv, idx) =>
                    lv && lv !== '-' ? (
                      <span key={`${idx}-${lv}`} className="badge bg-secondary-subtle text-body custom-chart-level-pill">
                        {lv}
                      </span>
                    ) : null,
                  )}
                </div>
              )}

              <div className="small p-2 rounded bg-body-tertiary text-muted">
                {t('customCharts:DetailPage.SourceLegacy')}
              </div>

              {songDetail.canEdit && (
                <div className="mt-3 d-flex flex-wrap gap-2">
                  <button
                    type="button"
                    className="btn btn-outline-primary btn-sm"
                    onClick={() => void openSongEditor(songDetail.musicId)}
                  >
                    {t('customCharts:DetailPage.EditCustomSong')}
                  </button>
                  <button
                    type="button"
                    className="btn btn-outline-success btn-sm"
                    onClick={() => setClaimOwnerOpen(true)}
                  >
                    {t('customCharts:DetailPage.ClaimSongOwner')}
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        <CommentSection musicId={songDetail.musicId} />

        <EditCustomSongModal
          open={editSongOpen}
          song={editingSong}
          onClose={() => setEditSongOpen(false)}
          onSaved={(updated) => setSongDetail(updated)}
        />

        <ClaimSongOwnerModal
          open={claimOwnerOpen}
          song={songDetail}
          onClose={() => setClaimOwnerOpen(false)}
          onSaved={(updated) => setSongDetail(updated)}
        />
      </div>
    );
  }

  if (!detail) {
    return (
      <div className="py-5 text-center">
        <p className="text-muted">{t('customCharts:Common.LoadFailed')}</p>
        <Link to="/mai2/custom-charts" className="btn btn-outline-primary btn-sm">
          {t('customCharts:DetailPage.BackToList')}
        </Link>
      </div>
    );
  }

  const resolvedVersionName = detail.versionName ?? songDetail?.versionName;
  const resolvedAddVersion = detail.addVersion ?? songDetail?.addVersion;

  return (
    <div className="container-fluid px-0">
      <div className="d-flex justify-content-between align-items-center mb-3">
        <h1 className="page-heading mb-0">{t('customCharts:DetailPage.Title')} #{detail.id}</h1>
        <Link to="/mai2/custom-charts" className="btn btn-outline-secondary btn-sm">
          {t('customCharts:DetailPage.BackToList')}
        </Link>
      </div>

      {/* 顶部主信息卡片 */}
      <div className="card mb-3">
        <div className="card-body d-flex flex-column flex-md-row gap-4">
          <img
            src={
              detail.musicId != null
                ? resolveMai2Jacket(detail.musicId)
                : resolveLcdxAssetUrl(detail.coverUrl) || `${maiAssetsHost}assets/mai2/jacket/UI_Jacket_000000.webp`
            }
            onError={(e) =>
              handleMai2JacketError(
                e,
                detail.musicId ?? detail.id,
                resolveLcdxAssetUrl(detail.coverUrl) || null,
              )
            }
            className="custom-chart-cover-lg"
            alt={detail.title}
          />

          <div className="flex-grow-1 min-w-0">
            <div className="d-flex flex-wrap align-items-center gap-2 mb-2">
              <h3 className="mb-0 fw-bold">{detail.title || detail.majdataId}</h3>
              <span className={`badge ${reviewStatusBadgeClass(detail.reviewStatus)}`}>
                {t(`customCharts:ReviewStatus.${detail.reviewStatus}`)}
              </span>
              <span className={`badge ${packageStatusBadgeClass(detail.packageStatus)}`}>
                {t(`customCharts:PackageStatus.${detail.packageStatus}`)}
              </span>
              {resolvedVersionName && (
                <span className="badge bg-info text-dark">
                  {resolvedVersionName}
                </span>
              )}
              <span className="badge bg-dark-subtle text-body border">
                {t(`customCharts:ChartType.${detail.chartType}`)}
              </span>
            </div>

            <div className="row g-2 small mb-3">
              <div className="col-sm-6 col-lg-4">
                <strong>Artist: </strong>{detail.artist || '-'}
              </div>
              <div className="col-sm-6 col-lg-4">
                <strong>{t('customCharts:ListPage.Designer')}: </strong>{detail.designer || '-'}
              </div>
              <div className="col-sm-6 col-lg-4">
                <strong>{t('customCharts:ListPage.Submitter')}: </strong>{detail.submitterUserName}
              </div>
              <div className="col-sm-6 col-lg-4">
                <strong>{t('customCharts:ListPage.Duration')}: </strong>{formatDuration(detail.durationSeconds)}
              </div>
              <div className="col-sm-6 col-lg-4">
                <strong>BGA/MV: </strong>
                {t(detail.hasVideo ? 'customCharts:DetailPage.HasVideo' : 'customCharts:DetailPage.NoVideo')}
              </div>
              {detail.musicId != null && (
                <div className="col-sm-6 col-lg-4">
                  <strong>{t('customCharts:DetailPage.MusicIdLabel')}: </strong>
                  <span className="badge bg-primary">{detail.musicId}</span>
                </div>
              )}
              {resolvedAddVersion != null && resolvedVersionName && (
                <div className="col-sm-6 col-lg-4">
                  <strong>{t('customCharts:DetailPage.AddVersionLabel')}: </strong>
                  <span className="badge bg-info text-dark">
                    {resolvedAddVersion}: {resolvedVersionName}
                  </span>
                </div>
              )}
              {detail.chartHash && (
                <div className="col-12 text-muted text-truncate">
                  <strong>{t('customCharts:DetailPage.HashLabel')}: </strong>
                  <code>{detail.chartHash}</code>
                </div>
              )}
            </div>

            {detail.levels.some((lv) => Boolean(lv)) && (
              <div className="d-flex flex-wrap align-items-center gap-1 mb-3">
                <strong className="small me-1">{t('customCharts:DetailPage.Levels')}:</strong>
                {detail.levels.map((lv, idx) =>
                  lv ? (
                    <span key={`${idx}-${lv}`} className="badge bg-secondary-subtle text-body custom-chart-level-pill">
                      {lv}
                    </span>
                  ) : null,
                )}
              </div>
            )}

            <div className="small mb-3 p-2 rounded bg-body-tertiary">
              <strong>{t('customCharts:DetailPage.SubmitterNote')}: </strong>
              <span style={{ whiteSpace: 'pre-wrap' }}>
                {detail.submitterNote || t('customCharts:DetailPage.NoNote')}
              </span>
            </div>

            {detail.packageError && (
              <div className="alert alert-danger py-2 small mb-3">
                <strong>{t('customCharts:DetailPage.PackageError')}: </strong>
                {detail.packageError}
              </div>
            )}

            <div className="d-flex flex-wrap gap-2">
              <a
                href={detail.majdataUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-primary btn-sm d-inline-flex align-items-center gap-1"
              >
                <BoxArrowUpRight size={13} />
                <span>{t('customCharts:DetailPage.OpenMajdata')}</span>
              </a>
              <button
                type="button"
                className="btn btn-outline-secondary btn-sm d-inline-flex align-items-center gap-1"
                onClick={() => void handleCopyUrl()}
              >
                <Clipboard size={13} />
                <span>{t('customCharts:DetailPage.CopyMajdataUrl')}</span>
              </button>
              {detail.canEdit && (
                <button
                  type="button"
                  className="btn btn-warning btn-sm"
                  onClick={() => setEditOpen(true)}
                >
                  {t('customCharts:DetailPage.EditChart')}
                </button>
              )}
              {(detail.canEdit || detail.canReview) && (
                <button
                  type="button"
                  className="btn btn-outline-info btn-sm"
                  disabled={refreshing}
                  onClick={() => void handleRefreshMetadata()}
                >
                  {t('customCharts:DetailPage.RefreshMetadata')}
                </button>
              )}
              {detail.canReview && (
                <button
                  type="button"
                  className="btn btn-outline-warning btn-sm"
                  onClick={() => setReviewerEditOpen(true)}
                >
                  {t('customCharts:DetailPage.ReviewerEditChart')}
                </button>
              )}
              {detail.canReview && detail.musicId != null && (
                <button
                  type="button"
                  className="btn btn-outline-primary btn-sm"
                  disabled={loadingSongForEdit}
                  onClick={() => void openSongEditor(detail.musicId!)}
                >
                  {t('customCharts:DetailPage.EditCustomSong')}
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* 审核员工作区 */}
      {detail.canReview && (
        <div className="card mb-3 border-info">
          <div className="card-header fw-semibold">
            {t('customCharts:DetailPage.ReviewSectionTitle')}
          </div>
          <div className="card-body">
            <form onSubmit={handleSubmitReview} className="row g-3">
              <div className="col-md-4">
                <label className="form-label small fw-semibold">
                  {t('customCharts:DetailPage.ReviewStatusSelect')}
                </label>
                <select
                  className="form-select form-select-sm"
                  value={targetStatus}
                  onChange={(e) => setTargetStatus(e.target.value)}
                >
                  <option value="">{t('customCharts:DetailPage.KeepStatus')}</option>
                  {Object.values(CHART_REVIEW_STATUS).map((v) => (
                    <option key={v} value={v}>
                      {t(`customCharts:ReviewStatus.${v}`)}
                    </option>
                  ))}
                </select>
              </div>
              <div className="col-md-8">
                <label className="form-label small fw-semibold">
                  {t('customCharts:MinePage.LatestAdvice')}
                </label>
                <textarea
                  className="form-control form-control-sm"
                  rows={2}
                  maxLength={2000}
                  placeholder={t('customCharts:DetailPage.ReviewCommentPlaceholder')}
                  value={reviewComment}
                  onChange={(e) => setReviewComment(e.target.value)}
                />
              </div>
              <div className="col-12 d-flex flex-wrap gap-2 justify-content-between">
                <div className="d-flex flex-wrap gap-2">
                  {detail.canQueuePackage && (
                    <button
                      type="button"
                      className="btn btn-success btn-sm"
                      onClick={() => void handleQueuePackage()}
                    >
                      {t('customCharts:DetailPage.QueuePackage')}
                    </button>
                  )}
                  {detail.canPackage && (
                    <button
                      type="button"
                      className="btn btn-outline-success btn-sm"
                      onClick={() => setPackageOpen(true)}
                    >
                      {t('customCharts:DetailPage.MarkPackaged')}
                    </button>
                  )}
                </div>
                <button
                  type="submit"
                  className="btn btn-primary btn-sm"
                  disabled={reviewSubmitting || (targetStatus === '' && !reviewComment.trim())}
                >
                  {t('customCharts:DetailPage.SubmitReview')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 审核历史时间线 */}
      <div className="card mb-3">
        <div className="card-header fw-semibold">{t('customCharts:DetailPage.HistoryTitle')}</div>
        <div className="card-body">
          {reviews.length === 0 ? (
            <div className="text-muted small">{t('customCharts:DetailPage.NoHistory')}</div>
          ) : (
            <div className="custom-chart-timeline d-flex flex-column gap-3">
              {reviews.map((rev) => (
                <div key={rev.id} className="small">
                  <div className="d-flex flex-wrap align-items-center gap-2">
                    <strong>{rev.actorUserName || t('customCharts:DetailPage.UnknownUser')}</strong>
                    <span className={`badge ${reviewStatusBadgeClass(rev.fromStatus)}`}>
                      {t(`customCharts:ReviewStatus.${rev.fromStatus}`)}
                    </span>
                    <span>→</span>
                    <span className={`badge ${reviewStatusBadgeClass(rev.toStatus)}`}>
                      {t(`customCharts:ReviewStatus.${rev.toStatus}`)}
                    </span>
                    <span className="text-muted ms-auto">
                      {new Date(rev.createdAt).toLocaleString()}
                    </span>
                  </div>
                  {rev.comment && (
                    <div className="mt-1 text-body-secondary" style={{ whiteSpace: 'pre-wrap' }}>
                      {rev.comment}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* 玩家评论区 */}
      <CommentSection
        chartId={detail.id}
        musicId={detail.musicId ?? songDetail?.musicId ?? undefined}
      />

      <SubmitChartModal
        open={editOpen}
        editingChart={detail}
        onClose={() => setEditOpen(false)}
        onSaved={(updated) => {
          setDetail(updated);
          void loadAll();
        }}
      />

      <PackageChartModal
        open={packageOpen}
        chart={detail}
        onClose={() => setPackageOpen(false)}
        onSaved={(updated) => setDetail(updated)}
      />

      <ReviewerEditChartModal
        open={reviewerEditOpen}
        chart={detail}
        onClose={() => setReviewerEditOpen(false)}
        onSaved={(updated) => setDetail(updated)}
      />

      <EditCustomSongModal
        open={editSongOpen}
        song={editingSong}
        onClose={() => setEditSongOpen(false)}
        onSaved={(updated) => {
          setSongDetail(updated);
          setDetail((prev) =>
            prev
              ? {
                  ...prev,
                  addVersion: updated.addVersion,
                  versionName: updated.versionName,
                  musicData: updated.musicData,
                }
              : prev,
          );
        }}
      />
    </div>
  );
}
