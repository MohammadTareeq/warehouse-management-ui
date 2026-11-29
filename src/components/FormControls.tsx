import VisibilityOutlined from '@mui/icons-material/VisibilityOutlined';
import VisibilityOffOutlined from '@mui/icons-material/VisibilityOffOutlined';
import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import IconButton from '@mui/material/IconButton';
import InputAdornment from '@mui/material/InputAdornment';
import TextField from '@mui/material/TextField';
import type { TextFieldProps } from '@mui/material/TextField';
import { useId, useState } from 'react';
import type { FormEvent, ReactNode } from 'react';

export function PasswordField(props: TextFieldProps) {
  const [visible, setVisible] = useState(false);
  return <TextField
    {...props}
    type={visible ? 'text' : 'password'}
    slotProps={{
      ...props.slotProps,
      input: {
        endAdornment: <InputAdornment position="end">
          <IconButton
            edge="end"
            type="button"
            aria-label={visible ? 'Hide password' : 'Show password'}
            aria-pressed={visible}
            onClick={() => setVisible((value) => !value)}
          >
            {visible ? <VisibilityOffOutlined fontSize="small" /> : <VisibilityOutlined fontSize="small" />}
          </IconButton>
        </InputAdornment>,
      },
    }}
  />;
}

export function SelectField({ children, ...props }: TextFieldProps & { children: ReactNode }) {
  const id = useId();
  return <TextField
    {...props}
    id={id}
    select
    slotProps={{ select: { native: true }, inputLabel: { shrink: true } }}
  >{children}</TextField>;
}

export function ActionDialog({ title, action, pending, error, danger, onClose, onSubmit, children }: {
  title: string;
  action: string;
  pending: boolean;
  error: string | null;
  danger?: boolean;
  onClose: () => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  children: ReactNode;
}) {
  const titleId = useId();
  return <Dialog
    open
    onClose={pending ? undefined : onClose}
    disableEscapeKeyDown={pending}
    fullWidth
    maxWidth="xs"
    aria-labelledby={titleId}
  >
    <form onSubmit={onSubmit}>
      <DialogTitle id={titleId}>{title}</DialogTitle>
      <DialogContent className="dialog-content">
        {error && <Alert severity="error">{error}</Alert>}
        {children}
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2.5, pt: 2 }}>
        <Button onClick={onClose} disabled={pending}>Cancel</Button>
        <Button type="submit" variant="contained" color={danger ? 'error' : 'primary'} loading={pending}>
          {action}
        </Button>
      </DialogActions>
    </form>
  </Dialog>;
}
