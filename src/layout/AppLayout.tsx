import AssessmentOutlined from '@mui/icons-material/AssessmentOutlined';
import BatteryChargingFullOutlined from '@mui/icons-material/BatteryChargingFullOutlined';
import GridViewOutlined from '@mui/icons-material/GridViewOutlined';
import LogoutOutlined from '@mui/icons-material/LogoutOutlined';
import MenuOutlined from '@mui/icons-material/MenuOutlined';
import PeopleOutline from '@mui/icons-material/PeopleOutline';
import Alert from '@mui/material/Alert';
import Avatar from '@mui/material/Avatar';
import Button from '@mui/material/Button';
import Drawer from '@mui/material/Drawer';
import IconButton from '@mui/material/IconButton';
import ListItemButton from '@mui/material/ListItemButton';
import useMediaQuery from '@mui/material/useMediaQuery';
import { Suspense, useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router';
import type { Role, SignedInUser } from '../api/types';
import { adminRoles, dashboardRoles, roleLabels } from '../auth/access';
import { useAuth } from '../auth/AuthContext';
import { Brand } from '../components/Brand';
import { Loading } from '../components/Common';
import { useAction } from '../hooks/useAction';

const destinations: {
  path: string;
  label: string;
  icon: typeof GridViewOutlined;
  roles?: readonly Role[];
}[] = [
  { path: '/warehouse', label: 'Warehouse map', icon: GridViewOutlined },
  { path: '/shuttle', label: 'Shuttle status', icon: BatteryChargingFullOutlined },
  { path: '/dashboard', label: 'Auditor dashboard', icon: AssessmentOutlined, roles: dashboardRoles },
  { path: '/users', label: 'User management', icon: PeopleOutline, roles: adminRoles },
];

function Navigation({ role, onNavigate }: { role: Role; onNavigate?: () => void }) {
  return <>
    <div className="sidebar-brand"><Brand dark /></div>
    <nav aria-label="Main navigation" className="sidebar-nav">
      {destinations.filter(({ roles }) => !roles || roles.includes(role)).map(({ path, label, icon: Icon }) =>
        <ListItemButton key={path} component={NavLink} to={path} end onClick={onNavigate}>
          <Icon aria-hidden="true" fontSize="small" />
          <span>{label}</span>
        </ListItemButton>,
      )}
    </nav>
  </>;
}

export function AppLayout({ user }: { user: SignedInUser }) {
  const { signOut } = useAuth();
  const logout = useAction();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const desktop = useMediaQuery('(min-width: 900px)');
  const { pathname } = useLocation();

  useEffect(() => {
    document.getElementById('main-content')?.focus({ preventScroll: true });
    window.scrollTo({ top: 0 });
  }, [pathname]);

  return <div className="app-shell">
    <a className="skip-link" href="#main-content">Skip to main content</a>
    {desktop && <aside className="sidebar"><Navigation role={user.role} /></aside>}
    {!desktop && <Drawer
      open={drawerOpen}
      onClose={() => setDrawerOpen(false)}
      slotProps={{ paper: { className: 'mobile-sidebar' } }}
    >
      <Navigation role={user.role} onNavigate={() => setDrawerOpen(false)} />
    </Drawer>}
    <div className="app-body">
      <header className="app-header">
        <div className="header-start">
          {!desktop && <IconButton aria-label="Open navigation" aria-expanded={drawerOpen}
            onClick={() => setDrawerOpen(true)}><MenuOutlined /></IconButton>}
          <span className="header-brand">Warehouse Management System</span>
        </div>
        <div className="header-account">
          <Avatar aria-hidden="true" className="header-avatar">{user.username.slice(0, 2).toUpperCase()}</Avatar>
          <div className="account-label">
            <span className="account-username">{user.username}</span>
            <span className="account-role">{roleLabels[user.role]}</span>
          </div>
          <Button
            className="sign-out-button"
            color="inherit"
            aria-label="Sign out"
            startIcon={<LogoutOutlined fontSize="small" />}
            loading={logout.pending}
            onClick={() => void logout.run(signOut)}
          ><span>Sign out</span></Button>
        </div>
      </header>
      <main id="main-content" className="app-main" tabIndex={-1}>
        {logout.error && <Alert severity="error" sx={{ mb: 2 }}>{logout.error}</Alert>}
        <Suspense fallback={<Loading label="Loading page…" />}>
          <Outlet key={user.id} />
        </Suspense>
      </main>
    </div>
  </div>;
}
