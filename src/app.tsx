import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import { lazy, Suspense } from 'react';
import { Link, Navigate, Outlet, Route, Routes } from 'react-router';
import type { Role } from './api/types';
import { adminRoles, dashboardRoles } from './auth/access';
import { useAuth } from './auth/AuthContext';
import { Loading, PageHeading } from './components/Common';
import { LoginPage } from './pages/LoginPage';

const AppLayout = lazy(() => import('./layout/AppLayout').then(({ AppLayout }) => ({ default: AppLayout })));
const WarehousePage = lazy(() => import('./pages/WarehousePage').then(({ WarehousePage }) => ({ default: WarehousePage })));
const ShuttlePage = lazy(() => import('./pages/ShuttlePage').then(({ ShuttlePage }) => ({ default: ShuttlePage })));
const DashboardPage = lazy(() => import('./pages/DashboardPage').then(({ DashboardPage }) => ({ default: DashboardPage })));
const UsersPage = lazy(() => import('./pages/UsersPage').then(({ UsersPage }) => ({ default: UsersPage })));

function AppGuard() {
  const { state } = useAuth();
  return state.status === 'signed-in'
    ? <Suspense fallback={<Loading label="Loading workspace…" />}><AppLayout user={state.user} /></Suspense>
    : <Navigate replace to="/login" />;
}

function RoleGuard({ roles }: { roles: readonly Role[] }) {
  const { state } = useAuth();
  if (state.status !== 'signed-in') return <Navigate replace to="/login" />;
  if (roles.includes(state.user.role)) return <Outlet />;
  return <PageMessage title="Access denied" text="Your role does not have access to this page." />;
}

function PageMessage({ title, text }: { title: string; text: string }) {
  return <>
    <PageHeading title={title} description={text} />
    <Button component={Link} to="/warehouse" variant="outlined">Go to warehouse map</Button>
  </>;
}

export function App() {
  const { state, retry } = useAuth();
  if (state.status === 'checking') return <Loading label="Checking your session…" />;
  if (state.status === 'unavailable') return <main className="startup-error">
    <PageHeading title="Warehouse Management System" description="Unable to check your session." />
    <Alert severity="error" action={<Button color="inherit" onClick={retry}>Retry</Button>}>
      {state.message}
    </Alert>
  </main>;

  return <Routes>
    <Route path="/login" element={state.status === 'signed-in'
      ? <Navigate replace to="/warehouse" />
      : <LoginPage sessionMessage={state.message} />} />
    <Route element={<AppGuard />}>
      <Route index element={<Navigate replace to="/warehouse" />} />
      <Route path="/warehouse" element={<WarehousePage />} />
      <Route path="/shuttle" element={<ShuttlePage />} />
      <Route element={<RoleGuard roles={dashboardRoles} />}>
        <Route path="/dashboard" element={<DashboardPage />} />
      </Route>
      <Route element={<RoleGuard roles={adminRoles} />}>
        <Route path="/users" element={<UsersPage />} />
      </Route>
      <Route path="*" element={<PageMessage title="Page not found" text="This page is unavailable." />} />
    </Route>
  </Routes>;
}
