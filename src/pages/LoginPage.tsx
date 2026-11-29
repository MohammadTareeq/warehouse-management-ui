import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { useCallback, useState } from 'react';
import type { FormEvent } from 'react';
import { ApiError, apiFetch } from '../api/client';
import { useAuth } from '../auth/AuthContext';
import { Brand } from '../components/Brand';
import { PasswordField } from '../components/FormControls';
import { useAction } from '../hooks/useAction';
import { useResource } from '../hooks/useResource';

export function LoginPage({ sessionMessage }: { sessionMessage?: string }) {
  const { signIn } = useAuth();
  const action = useAction();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const loadHealth = useCallback((signal: AbortSignal) => apiFetch<{ status: string }>('/health/', { signal }), []);
  const health = useResource(loadHealth);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void action.run(async () => {
      if (!username.trim()) throw new ApiError('Enter your username.', 400, { username: 'Username is required.' });
      await signIn({ username: username.trim(), password });
    });
  }

  const connected = health.data?.status === 'ok';
  const connectionLabel = health.pending ? 'Checking API connection…'
    : connected ? 'API connected' : 'API unavailable';

  return <main className="login-shell">
    <div className="login-photo" aria-hidden="true" />
    <div className="login-panel">
      <div className="login-inner">
        <Brand />
        <div className="login-heading">
          <Typography variant="h1" component="h1">Warehouse Management System</Typography>
          <p>Sign in to your warehouse account.</p>
        </div>
        {sessionMessage && <Alert severity="info" sx={{ mb: 2 }}>{sessionMessage}</Alert>}
        <form className="login-form" onSubmit={submit}>
          {action.error && <Alert severity="error">{action.error}</Alert>}
          <TextField
            label="Username" autoComplete="username" required value={username}
            onChange={(event) => setUsername(event.target.value)}
            error={Boolean(action.fields.username)} helperText={action.fields.username}
            slotProps={{ htmlInput: { maxLength: 150 } }}
          />
          <PasswordField
            label="Password" autoComplete="current-password" required value={password}
            onChange={(event) => setPassword(event.target.value)}
            error={Boolean(action.fields.password)} helperText={action.fields.password}
          />
          <Button type="submit" variant="contained" size="large" loading={action.pending}>Sign in</Button>
        </form>
        <div className="login-connection">
          <span role="status" className="connection-label">
            <span aria-hidden="true" className={'connection-dot' + (connected ? ' online' : '')} />
            {connectionLabel}
          </span>
          {health.error && <Button size="small" onClick={() => void health.refresh()}>Retry</Button>}
        </div>
      </div>
    </div>
  </main>;
}
