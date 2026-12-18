import { useEffect, type ReactNode } from 'react';
import { Navigate, useLocation, type RouteObject } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { getAccount } from '@/lib/auth/account';
import { ADMIN_PERMISSION, useBotPermission } from '@/lib/botPermission';
import { notice } from '@/lib/message';
import { CustomChartDetailPage } from './CustomChartDetailPage';
import { CustomChartListPage } from './CustomChartListPage';
import { CustomChartMinePage } from './CustomChartMinePage';
import { CustomChartReviewPage } from './CustomChartReviewPage';

export function RequireFumenTeam({ children }: { children: ReactNode }) {
  const location = useLocation();
  const { t } = useTranslation();
  const account = getAccount();
  const permission = useBotPermission();
  const allowed = permission.isFumenTeam || permission.permission >= ADMIN_PERMISSION;
  const denied = Boolean(account) && permission.loaded && !allowed;

  useEffect(() => {
    if (denied) {
      notice(t('customCharts:Common.NoFumenTeamPermission'));
    }
  }, [denied, t]);

  if (!account) {
    return <Navigate to="/" replace state={{ from: location }} />;
  }
  if (denied) {
    return <Navigate to="/dashboard" replace />;
  }
  return <>{children}</>;
}

export const customChartRoutes: RouteObject[] = [
  {
    path: 'custom-charts',
    element: <CustomChartListPage />,
    handle: { title: 'customCharts:ListPage.Title' },
  },
  {
    path: 'custom-charts/mine',
    element: <CustomChartMinePage />,
    handle: { title: 'customCharts:MinePage.Title' },
  },
  {
    path: 'custom-charts/review',
    element: (
      <RequireFumenTeam>
        <CustomChartReviewPage />
      </RequireFumenTeam>
    ),
    handle: { title: 'customCharts:ReviewPage.Title' },
  },
  {
    path: 'custom-charts/music/:musicId',
    element: <CustomChartDetailPage />,
    handle: { title: 'customCharts:DetailPage.SongDetailTitle' },
  },
  {
    path: 'custom-charts/:id',
    element: <CustomChartDetailPage />,
    handle: { title: 'customCharts:DetailPage.Title' },
  },
];
