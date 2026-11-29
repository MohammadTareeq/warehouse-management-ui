import { createTheme } from '@mui/material/styles';

export const theme = createTheme({
  palette: {
    primary: { main: '#2158cf', dark: '#1748b1', light: '#eaf0ff' },
    background: { default: '#f4f6fa', paper: '#ffffff' },
    text: { primary: '#14223a', secondary: '#53647d' },
    divider: '#e1e7f0',
    success: { main: '#16724c' },
    error: { main: '#b72d3e' },
  },
  shape: { borderRadius: 10 },
  typography: {
    fontFamily: 'Inter, "Segoe UI", system-ui, sans-serif',
    h1: { fontSize: 'clamp(1.7rem, 3vw, 2.2rem)', fontWeight: 750, letterSpacing: '-0.04em' },
    h2: { fontSize: '1.13rem', fontWeight: 730, letterSpacing: '-0.02em' },
    button: { textTransform: 'none', fontWeight: 650 },
  },
  components: {
    MuiButton: {
      defaultProps: { disableElevation: true },
      styleOverrides: { root: { minHeight: 40, borderRadius: 8, paddingInline: 15 } },
    },
    MuiPaper: { defaultProps: { elevation: 0 } },
    MuiDialog: { styleOverrides: { paper: { borderRadius: 16 } } },
    MuiDialogTitle: { styleOverrides: { root: { fontWeight: 730, paddingBlock: 20 } } },
    MuiTableCell: {
      styleOverrides: {
        head: { backgroundColor: '#f6f8fc', color: '#50627c', fontWeight: 700, whiteSpace: 'nowrap' },
      },
    },
  },
});
