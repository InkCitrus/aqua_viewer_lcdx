import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { confirm } from '@/components/shell/ConfirmDialog';
import { Maimai2Pagination } from '@/features/mai2/Maimai2Pagination';
import { useBotPermission } from '@/lib/botPermission';
import { customChartsApi } from '@/lib/customCharts/api';
import type { ChartScoreSnapshot, CustomChartComment } from '@/lib/customCharts/models';
import { notice } from '@/lib/message';
import { isOk } from '@/lib/models';
import { getCurrentUser } from '@/lib/user';
import { LcdxUserRoleRegisterModal } from './LcdxUserRoleRegisterModal';

const DIFF_LABELS: Record<number, { label: string; className: string }> = {
  0: { label: 'BASIC', className: 'bg-success' },
  1: { label: 'ADVANCED', className: 'bg-warning text-dark' },
  2: { label: 'EXPERT', className: 'bg-danger' },
  3: { label: 'MASTER', className: 'bg-primary' },
  4: { label: 'Re:MASTER', className: 'bg-info text-dark' },
  5: { label: 'UTAGE', className: 'bg-secondary' },
};

const PAGE_SIZE = 20;

function ScoreBadge({ snapshot }: { snapshot: ChartScoreSnapshot }) {
  const { t } = useTranslation();
  const meta = DIFF_LABELS[snapshot.level] ?? { label: `Lv.${snapshot.level}`, className: 'bg-secondary' };
  const ach = (snapshot.achievement / 10_000).toFixed(4);
  return (
    <span className={`badge ${meta.className} ms-2`}>
      {t('customCharts:Comments.ScoreBadge', { diff: meta.label, ach })}
    </span>
  );
}

export function CommentSection({ chartId, musicId }: { chartId?: number; musicId?: number }) {
  const { t } = useTranslation();
  const permission = useBotPermission();
  const [comments, setComments] = useState<CustomChartComment[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(false);

  const [newContent, setNewContent] = useState('');
  const [posting, setPosting] = useState(false);

  const [replyTarget, setReplyTarget] = useState<{
    rootId: number;
    replyToCommentId: number;
    replyToUserName: string;
  } | null>(null);
  const [replyContent, setReplyContent] = useState('');

  const [registerOpen, setRegisterOpen] = useState(false);
  const [pendingCommentAction, setPendingCommentAction] = useState<'root' | 'reply' | null>(null);

  const loadComments = useCallback(async (targetPage: number) => {
    if (musicId == null && chartId == null) return;
    setLoading(true);
    try {
      const resp =
        musicId != null
          ? await customChartsApi.getSongComments(musicId, targetPage, PAGE_SIZE)
          : await customChartsApi.getComments(chartId!, targetPage, PAGE_SIZE);
      if (isOk(resp) && resp.data) {
        setComments(resp.data.items);
        setTotalCount(resp.data.totalCount);
      } else {
        notice(resp?.status?.message ?? t('customCharts:Common.LoadFailed'));
      }
    } catch {
      notice(t('customCharts:Common.LoadFailed'));
    } finally {
      setLoading(false);
    }
  }, [chartId, musicId, t]);

  useEffect(() => {
    void loadComments(page);
  }, [loadComments, page]);

  async function submitRootComment() {
    const content = newContent.trim();
    if (!content || posting) return;

    setPosting(true);
    try {
      const aimeId = getCurrentUser()?.defaultCard?.extId;
      const body = {
        content,
        aimeId: typeof aimeId === 'number' && aimeId > 0 ? aimeId : undefined,
      };
      const resp =
        musicId != null
          ? await customChartsApi.createSongComment(musicId, body)
          : await customChartsApi.createComment(chartId!, body);
      if (resp?.status?.code === 94033) {
        setPendingCommentAction('root');
        setRegisterOpen(true);
        return;
      }
      if (!isOk(resp)) {
        notice(resp?.status?.message ?? t('customCharts:Common.LoadFailed'));
        return;
      }
      setNewContent('');
      notice(t('customCharts:Comments.PostSuccess'));
      if (page !== 1) {
        setPage(1);
      } else {
        await loadComments(1);
      }
    } catch (err) {
      notice(typeof err === 'string' ? err : t('customCharts:Common.LoadFailed'));
    } finally {
      setPosting(false);
    }
  }

  async function handlePostRoot(e: FormEvent) {
    e.preventDefault();
    if (!newContent.trim() || posting) return;
    if (permission.loaded && permission.needsRegistration) {
      setPendingCommentAction('root');
      setRegisterOpen(true);
      return;
    }
    await submitRootComment();
  }

  async function submitReplyComment() {
    if (!replyTarget || posting) return;
    const content = replyContent.trim();
    if (!content) return;

    setPosting(true);
    try {
      const aimeId = getCurrentUser()?.defaultCard?.extId;
      const body = {
        content,
        rootId: replyTarget.rootId,
        replyToCommentId: replyTarget.replyToCommentId,
        aimeId: typeof aimeId === 'number' && aimeId > 0 ? aimeId : undefined,
      };
      const resp =
        musicId != null
          ? await customChartsApi.createSongComment(musicId, body)
          : await customChartsApi.createComment(chartId!, body);
      if (resp?.status?.code === 94033) {
        setPendingCommentAction('reply');
        setRegisterOpen(true);
        return;
      }
      if (!isOk(resp)) {
        notice(resp?.status?.message ?? t('customCharts:Common.LoadFailed'));
        return;
      }
      setReplyTarget(null);
      setReplyContent('');
      notice(t('customCharts:Comments.PostSuccess'));
      await loadComments(page);
    } catch (err) {
      notice(typeof err === 'string' ? err : t('customCharts:Common.LoadFailed'));
    } finally {
      setPosting(false);
    }
  }

  async function handlePostReply(e: FormEvent) {
    e.preventDefault();
    if (!replyTarget || !replyContent.trim() || posting) return;
    if (permission.loaded && permission.needsRegistration) {
      setPendingCommentAction('reply');
      setRegisterOpen(true);
      return;
    }
    await submitReplyComment();
  }

  async function handleDelete(commentId: number) {
    const ok = await confirm({ message: t('customCharts:Comments.DeleteConfirm') });
    if (!ok) return;

    try {
      const resp =
        musicId != null
          ? await customChartsApi.deleteSongComment(musicId, commentId)
          : await customChartsApi.deleteComment(chartId!, commentId);
      if (!isOk(resp)) {
        notice(resp?.status?.message ?? t('customCharts:Common.LoadFailed'));
        return;
      }
      notice(t('customCharts:Comments.DeleteSuccess'));
      await loadComments(page);
    } catch (err) {
      notice(typeof err === 'string' ? err : t('customCharts:Common.LoadFailed'));
    }
  }

  return (
    <div className="card mt-4">
      <div className="card-header d-flex flex-column gap-1">
        <h5 className="mb-0">{t('customCharts:Comments.Title')} ({totalCount})</h5>
        <small className="text-muted">{t('customCharts:Comments.Subtitle')}</small>
      </div>
      <div className="card-body">
        <form onSubmit={handlePostRoot} className="mb-4">
          <textarea
            className="form-control mb-2"
            rows={3}
            maxLength={2000}
            placeholder={t('customCharts:Comments.Placeholder')}
            value={newContent}
            onChange={(e) => setNewContent(e.target.value)}
          />
          <div className="d-flex justify-content-end">
            <button type="submit" className="btn btn-primary btn-sm" disabled={posting || !newContent.trim()}>
              {t('customCharts:Comments.Post')}
            </button>
          </div>
        </form>

        {loading && comments.length === 0 ? (
          <div className="text-muted small">Loading...</div>
        ) : comments.length === 0 ? (
          <div className="text-muted text-center py-3">{t('customCharts:Comments.Empty')}</div>
        ) : (
          <div className="d-flex flex-column gap-3">
            {comments.map((root) => (
              <div key={root.id} className="border-bottom pb-3">
                <div className="d-flex justify-content-between align-items-center mb-1">
                  <div>
                    <strong>{root.authorUserName}</strong>
                    {root.scoreSnapshot && <ScoreBadge snapshot={root.scoreSnapshot} />}
                  </div>
                  <small className="text-muted">{new Date(root.createdAt).toLocaleString()}</small>
                </div>

                {root.isDeleted ? (
                  <div className="text-muted fst-italic small">{t('customCharts:Comments.DeletedPlaceholder')}</div>
                ) : (
                  <div className="mb-1" style={{ whiteSpace: 'pre-wrap' }}>{root.content}</div>
                )}

                <div className="d-flex gap-3 small">
                  <button
                    type="button"
                    className="btn btn-link btn-sm p-0 text-decoration-none"
                    onClick={() => {
                      setReplyTarget({
                        rootId: root.id,
                        replyToCommentId: root.id,
                        replyToUserName: root.authorUserName,
                      });
                      setReplyContent('');
                    }}
                  >
                    {t('customCharts:Comments.Reply')}
                  </button>
                  {root.canDelete && (
                    <button
                      type="button"
                      className="btn btn-link btn-sm p-0 text-danger text-decoration-none"
                      onClick={() => void handleDelete(root.id)}
                    >
                      {t('customCharts:Comments.Delete')}
                    </button>
                  )}
                </div>

                {root.replies.length > 0 && (
                  <div className="custom-chart-reply-list mt-2 d-flex flex-column gap-2">
                    {root.replies.map((reply) => (
                      <div key={reply.id} className="small">
                        <div className="d-flex justify-content-between align-items-center">
                          <div>
                            <strong>{reply.authorUserName}</strong>
                            {reply.replyToUserName && (
                              <span className="text-muted ms-1">
                                @{reply.replyToUserName}
                              </span>
                            )}
                            {reply.scoreSnapshot && <ScoreBadge snapshot={reply.scoreSnapshot} />}
                          </div>
                          <small className="text-muted">{new Date(reply.createdAt).toLocaleString()}</small>
                        </div>

                        {reply.isDeleted ? (
                          <div className="text-muted fst-italic">{t('customCharts:Comments.DeletedPlaceholder')}</div>
                        ) : (
                          <div style={{ whiteSpace: 'pre-wrap' }}>{reply.content}</div>
                        )}

                        <div className="d-flex gap-3">
                          <button
                            type="button"
                            className="btn btn-link btn-sm p-0 text-decoration-none"
                            onClick={() => {
                              setReplyTarget({
                                rootId: root.id,
                                replyToCommentId: reply.id,
                                replyToUserName: reply.authorUserName,
                              });
                              setReplyContent('');
                            }}
                          >
                            {t('customCharts:Comments.Reply')}
                          </button>
                          {reply.canDelete && (
                            <button
                              type="button"
                              className="btn btn-link btn-sm p-0 text-danger text-decoration-none"
                              onClick={() => void handleDelete(reply.id)}
                            >
                              {t('customCharts:Comments.Delete')}
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {replyTarget?.rootId === root.id && (
                  <form onSubmit={handlePostReply} className="mt-2 ms-3">
                    <div className="input-group input-group-sm">
                      <input
                        type="text"
                        className="form-control"
                        maxLength={2000}
                        placeholder={t('customCharts:Comments.ReplyPlaceholder', {
                          user: replyTarget.replyToUserName,
                        })}
                        value={replyContent}
                        onChange={(e) => setReplyContent(e.target.value)}
                      />
                      <button
                        type="submit"
                        className="btn btn-primary"
                        disabled={posting || !replyContent.trim()}
                      >
                        {t('customCharts:Comments.PostReply')}
                      </button>
                      <button
                        type="button"
                        className="btn btn-outline-secondary"
                        onClick={() => setReplyTarget(null)}
                      >
                        {t('customCharts:Comments.CancelReply')}
                      </button>
                    </div>
                  </form>
                )}
              </div>
            ))}
          </div>
        )}

        {totalCount > PAGE_SIZE && (
          <div className="mt-3">
            <Maimai2Pagination
              current={page}
              pageSize={PAGE_SIZE}
              totalItems={totalCount}
              onPageChange={setPage}
            />
          </div>
        )}
      </div>

      <LcdxUserRoleRegisterModal
        open={registerOpen}
        onClose={() => {
          setRegisterOpen(false);
          setPendingCommentAction(null);
        }}
        onRegistered={() => {
          const action = pendingCommentAction;
          setPendingCommentAction(null);
          if (action === 'root') {
            void submitRootComment();
          } else if (action === 'reply') {
            void submitReplyComment();
          }
        }}
      />
    </div>
  );
}
