import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import CircularProgress from '@mui/material/CircularProgress';
import Snackbar from '@mui/material/Snackbar';
import Typography from '@mui/material/Typography';
import type { ReactNode } from 'react';

export function PageHeading({ title, description, action }: {
  title: string; description: string; action?: ReactNode;
}) {
  return <div className="page-heading">
    <div>
      <Typography variant="h1" component="h1">{title}</Typography>
      <p>{description}</p>
    </div>
    {action && <div className="page-action">{action}</div>}
  </div>;
}

export function Loading({ label }: { label: string }) {
  return <div className="loading-panel" role="status">
    <CircularProgress size={24} aria-hidden="true" />
    <span>{label}</span>
  </div>;
}

export function ResourceError({ message, hasData, retry }: {
  message: string; hasData: boolean; retry: () => void;
}) {
  return <Alert
    severity={hasData ? 'warning' : 'error'}
    action={<Button color="inherit" size="small" onClick={retry}>Retry</Button>}
  >
    {hasData ? 'Showing the last successful update. ' : ''}{message}
  </Alert>;
}

export function SuccessNotice({ message, clear }: { message: string; clear: () => void }) {
  return <Snackbar open={Boolean(message)} autoHideDuration={4500} onClose={clear}>
    <Alert severity="success" variant="filled" onClose={clear} role="status">{message}</Alert>
  </Snackbar>;
}
