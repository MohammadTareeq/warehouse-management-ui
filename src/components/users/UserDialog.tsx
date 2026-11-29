import TextField from '@mui/material/TextField';
import { useState } from 'react';
import type { FormEvent } from 'react';
import { ApiError } from '../../api/client';
import type { ApiRequest } from '../../api/client';
import type { Account, AssignableRole } from '../../api/types';
import { usersApi } from '../../api/warehouse';
import { useAction } from '../../hooks/useAction';
import { ActionDialog, PasswordField, SelectField } from '../FormControls';

export type UserOperation =
  | { type: 'create' }
  | { type: 'role' | 'password' | 'deactivate'; account: Account };

const labels = {
  create: { title: 'Create user', action: 'Create user' },
  role: { title: 'Change role', action: 'Save role' },
  password: { title: 'Reset password', action: 'Reset password' },
  deactivate: { title: 'Deactivate account', action: 'Deactivate account' },
};

export function UserDialog({ operation, request, onClose, onSaved }: {
  operation: UserOperation;
  request: ApiRequest;
  onClose: () => void;
  onSaved: (message: string) => Promise<void>;
}) {
  const action = useAction();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<AssignableRole>(operation.type === 'role' && operation.account.role === 'technician'
    ? 'technician' : 'auditor');
  const { title, action: label } = labels[operation.type];
  const account = operation.type === 'create' ? null : operation.account;

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void action.run(async () => {
      if (operation.type === 'create') {
        if (!username.trim()) throw new ApiError('Enter a username.', 400, { username: 'Username is required.' });
        const user = await usersApi.create(request, { username: username.trim(), password, role });
        await onSaved('Created account for ' + user.username + '.');
        return;
      }
      const { id, username: target } = operation.account;
      switch (operation.type) {
        case 'role':
          await usersApi.changeRole(request, id, role);
          await onSaved('Updated role for ' + target + '.');
          break;
        case 'password':
          await usersApi.resetPassword(request, id, password);
          await onSaved('Password reset for ' + target + '.');
          break;
        case 'deactivate':
          await usersApi.deactivate(request, id);
          await onSaved('Deactivated ' + target + '.');
          break;
      }
    });
  }

  return <ActionDialog
    title={title} action={label} pending={action.pending} error={action.error}
    danger={operation.type === 'deactivate'} onClose={onClose} onSubmit={submit}
  >
    {operation.type === 'create' && <TextField
      label="Username" required autoFocus value={username} autoComplete="off"
      onChange={(event) => setUsername(event.target.value)}
      error={Boolean(action.fields.username)} helperText={action.fields.username}
      slotProps={{ htmlInput: { maxLength: 150 } }}
    />}
    {operation.type === 'role' && <p className="form-text">Choose the role for <strong>{account?.username}</strong>.</p>}
    {operation.type === 'password' && <p className="form-text">
      Set a new password for <strong>{account?.username}</strong>. This ends any existing sessions.
      {account && !account.is_active && ' The account stays deactivated.'}
    </p>}
    {(operation.type === 'create' || operation.type === 'password') && <PasswordField
      label={operation.type === 'create' ? 'Initial password' : 'New password'}
      required autoFocus={operation.type === 'password'} value={password} autoComplete="new-password"
      onChange={(event) => setPassword(event.target.value)}
      error={Boolean(action.fields.password)}
      helperText={action.fields.password || 'Use at least 12 characters.'}
      slotProps={{ htmlInput: { minLength: 12, maxLength: 128 } }}
    />}
    {(operation.type === 'create' || operation.type === 'role') && <SelectField
      label="Role" required value={role} onChange={(event) => setRole(event.target.value as AssignableRole)}
      error={Boolean(action.fields.role)} helperText={action.fields.role}
    >
      <option value="auditor">Auditor</option><option value="technician">Technician</option>
    </SelectField>}
    {operation.type === 'deactivate' && <p className="form-text">
      Deactivate <strong>{account?.username}</strong>? This ends access to warehouse screens immediately.
    </p>}
  </ActionDialog>;
}
