import MoreHorizOutlined from '@mui/icons-material/MoreHorizOutlined';
import PersonAddAltOutlined from '@mui/icons-material/PersonAddAltOutlined';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import IconButton from '@mui/material/IconButton';
import Menu from '@mui/material/Menu';
import MenuItem from '@mui/material/MenuItem';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import { useCallback, useState } from 'react';
import type { Account } from '../api/types';
import { usersApi } from '../api/warehouse';
import { roleLabels } from '../auth/access';
import { useAuth } from '../auth/AuthContext';
import { Loading, PageHeading, ResourceError, SuccessNotice } from '../components/Common';
import { UserDialog } from '../components/users/UserDialog';
import type { UserOperation } from '../components/users/UserDialog';
import { useResource } from '../hooks/useResource';

export function UsersPage() {
  const { request } = useAuth();
  const loadUsers = useCallback((signal: AbortSignal) => usersApi.list(request, signal), [request]);
  const resource = useResource(loadUsers);
  const [menu, setMenu] = useState<{ account: Account; anchor: HTMLElement } | null>(null);
  const [operation, setOperation] = useState<UserOperation | null>(null);
  const [notice, setNotice] = useState('');

  function choose(type: 'role' | 'password' | 'deactivate') {
    if (menu) setOperation({ type, account: menu.account });
    setMenu(null);
  }

  async function saved(message: string) {
    setNotice(message);
    await resource.refresh();
    setOperation(null);
  }

  return <>
    <PageHeading title="User management" description="Manage accounts, warehouse roles, and access."
      action={<Button variant="contained" startIcon={<PersonAddAltOutlined />}
        onClick={() => setOperation({ type: 'create' })}>Create user</Button>}
    />
    <div className="section-stack">
      {resource.error && <ResourceError message={resource.error} hasData={Boolean(resource.data)}
        retry={() => void resource.refresh()} />}
      {resource.pending && !resource.data && <Loading label="Loading user accounts…" />}
      {resource.data && <section className="surface" aria-label="Warehouse user accounts">
        {resource.data.length === 0 ? <div className="empty-panel">
          <strong>No warehouse accounts</strong><p>Create an account to get started.</p>
        </div> : <div className="table-shell" role="region" aria-label="User accounts table" tabIndex={0}>
          <Table size="small" aria-label="User accounts" sx={{ '& td, & th': { py: 1.45 } }}>
            <TableHead><TableRow>
              <TableCell>Username</TableCell><TableCell>Role</TableCell>
              <TableCell>Status</TableCell><TableCell align="right">Actions</TableCell>
            </TableRow></TableHead>
            <TableBody>
              {resource.data.map((account) => <TableRow key={account.id}>
                <TableCell component="th" scope="row" sx={{ fontWeight: 650 }}>{account.username}</TableCell>
                <TableCell>{account.role ? roleLabels[account.role] : 'Unassigned'}</TableCell>
                <TableCell><Chip size="small" label={account.is_active ? 'Active' : 'Deactivated'}
                  color={account.is_active ? 'success' : 'default'} variant="outlined" /></TableCell>
                <TableCell align="right">
                  {account.role === 'admin' || account.role === null ? <span className="form-text">Protected</span>
                    : <IconButton aria-label={'Actions for ' + account.username} aria-haspopup="menu"
                      aria-expanded={menu?.account.id === account.id}
                      onClick={(event) => setMenu({ account, anchor: event.currentTarget })}>
                      <MoreHorizOutlined />
                    </IconButton>}
                </TableCell>
              </TableRow>)}
            </TableBody>
          </Table>
        </div>}
      </section>}
    </div>
    <Menu anchorEl={menu?.anchor} open={Boolean(menu)} onClose={() => setMenu(null)}>
      <MenuItem onClick={() => choose('role')}>Change role</MenuItem>
      <MenuItem onClick={() => choose('password')}>Reset password</MenuItem>
      {menu?.account.is_active && <MenuItem onClick={() => choose('deactivate')} sx={{ color: 'error.main' }}>
        Deactivate account
      </MenuItem>}
    </Menu>
    {operation && <UserDialog operation={operation} request={request}
      onClose={() => setOperation(null)} onSaved={saved} />}
    <SuccessNotice message={notice} clear={() => setNotice('')} />
  </>;
}
