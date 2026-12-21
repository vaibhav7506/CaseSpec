import { useEffect, useMemo, type ReactNode } from 'react';
import { CssBaseline, ThemeProvider as MuiThemeProvider, createTheme } from '@mui/material';
import { useAppSelector } from '@app/store';
import { persistUiPrefsToStorage } from '@shared/state/uiSlice';

export type ThemeMode = 'light' | 'dark';
export type UiDensity = 'compact' | 'comfortable';

export interface CaseSpecThemeProviderProps {
  children: ReactNode;
  mode?: ThemeMode;
  density?: UiDensity;
  highContrast?: boolean;
}

const FONT_SANS = "'IBM Plex Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif";
const FONT_MONO = "'IBM Plex Mono', ui-monospace, SFMono-Regular, Menlo, Consolas, monospace";

function getPalette(mode: ThemeMode, highContrast: boolean) {
  if (mode === 'dark' && highContrast) {
    return {
      mode: 'dark' as const,
      primary: { main: '#7ce0f5', light: '#a6ecfa', dark: '#58b0c2', contrastText: '#000000' },
      secondary: { main: '#f0f0f0', contrastText: '#000000' },
      error: { main: '#ff9c94', contrastText: '#000000' },
      warning: { main: '#ffd470', contrastText: '#000000' },
      success: { main: '#8ceba8', contrastText: '#000000' },
      info: { main: '#7ce0f5', contrastText: '#000000' },
      background: { default: '#000000', paper: '#000000' },
      text: { primary: '#ffffff', secondary: '#f0f0f0' },
      divider: '#ffffff',
    };
  }

  if (highContrast) {
    return {
      mode: 'light' as const,
      primary: { main: '#004352', light: '#0f5c6e', dark: '#002b36', contrastText: '#ffffff' },
      secondary: { main: '#111111', contrastText: '#ffffff' },
      error: { main: '#73120b', contrastText: '#ffffff' },
      warning: { main: '#5c3a00', contrastText: '#ffffff' },
      success: { main: '#0b4626', contrastText: '#ffffff' },
      info: { main: '#004352', contrastText: '#ffffff' },
      background: { default: '#ffffff', paper: '#ffffff' },
      text: { primary: '#000000', secondary: '#111111' },
      divider: '#000000',
    };
  }

  if (mode === 'dark') {
    return {
      mode: 'dark' as const,
      primary: { main: '#58b0c2', light: '#74c1d1', dark: '#3d8f9f', contrastText: '#0b191d' },
      secondary: { main: '#b0bcc7', contrastText: '#101418' },
      error: { main: '#f07e76', contrastText: '#2b1715' },
      warning: { main: '#e3b354', contrastText: '#292112' },
      success: { main: '#69c591', contrastText: '#13261c' },
      info: { main: '#74c1d1', contrastText: '#0b191d' },
      background: { default: '#101418', paper: '#161b21' },
      text: { primary: '#e6ebef', secondary: '#b0bcc7' },
      divider: '#2d3640',
    };
  }

  return {
    mode: 'light' as const,
    primary: { main: '#0f5c6e', light: '#1d7589', dark: '#0b4756', contrastText: '#ffffff' },
    secondary: { main: '#4b5763', contrastText: '#ffffff' },
    error: { main: '#912018', contrastText: '#ffffff' },
    warning: { main: '#7d5200', contrastText: '#ffffff' },
    success: { main: '#1a5d3a', contrastText: '#ffffff' },
    info: { main: '#0f5c6e', contrastText: '#ffffff' },
    background: { default: '#f4f5f6', paper: '#ffffff' },
    text: { primary: '#172026', secondary: '#4b5763' },
    divider: '#d8dde2',
  };
}

export function CaseSpecThemeProvider({
  children,
  mode = 'light',
  density = 'compact',
  highContrast = false,
}: CaseSpecThemeProviderProps) {
  useEffect(() => {
    const root = document.documentElement;
    root.dataset.theme = mode;
    root.dataset.density = density;
    root.dataset.highContrast = String(highContrast);
  }, [mode, density, highContrast]);

  const theme = useMemo(() => {
    const palette = getPalette(mode, highContrast);
    const isCompact = density === 'compact';
    const borderWidth = highContrast ? 2 : 1;

    return createTheme({
      spacing: 8,
      shape: { borderRadius: 4 },
      palette,
      typography: {
        fontFamily: FONT_SANS,
        fontSize: 13,
        h1: {
          fontSize: '1.375rem',
          fontWeight: 600,
          lineHeight: 1.25,
          letterSpacing: '-0.02em',
        },
        h2: {
          fontSize: '1.125rem',
          fontWeight: 600,
          lineHeight: 1.3,
          letterSpacing: '-0.015em',
        },
        h3: {
          fontSize: '0.9375rem',
          fontWeight: 600,
          lineHeight: 1.35,
          letterSpacing: '-0.01em',
        },
        subtitle1: {
          fontSize: '0.875rem',
          fontWeight: 600,
          lineHeight: 1.4,
        },
        subtitle2: {
          fontSize: '0.8125rem',
          fontWeight: 600,
          lineHeight: 1.4,
        },
        body1: {
          fontSize: '0.875rem',
          lineHeight: 1.5,
        },
        body2: {
          fontSize: '0.8125rem',
          lineHeight: 1.45,
        },
        button: {
          fontSize: '0.8125rem',
          fontWeight: 500,
          textTransform: 'none',
          letterSpacing: 0,
        },
        overline: {
          fontFamily: FONT_MONO,
          fontSize: '0.6875rem',
          fontWeight: 600,
          lineHeight: 1.3,
          letterSpacing: '0.06em',
        },
      },
      components: {
        MuiCssBaseline: {
          styleOverrides: {
            body: {
              fontFamily: FONT_SANS,
              fontSize: '0.875rem',
              backgroundColor: palette.background.default,
              color: palette.text.primary,
            },
          },
        },
        MuiPaper: {
          defaultProps: { elevation: 0 },
          styleOverrides: {
            root: {
              backgroundImage: 'none',
              borderRadius: 4,
            },
            outlined: {
              borderWidth,
              borderColor: palette.divider,
            },
          },
        },
        MuiAppBar: {
          defaultProps: { elevation: 0 },
          styleOverrides: {
            root: {
              backgroundImage: 'none',
              boxShadow: 'none',
            },
          },
        },
        MuiDrawer: {
          styleOverrides: {
            paper: {
              backgroundImage: 'none',
              boxShadow: 'none',
            },
          },
        },
        MuiButton: {
          defaultProps: { disableElevation: true, disableRipple: false },
          styleOverrides: {
            root: {
              borderRadius: 4,
              minHeight: isCompact ? 32 : 36,
              padding: isCompact ? '4px 12px' : '6px 14px',
              lineHeight: 1.3,
            },
            sizeSmall: {
              minHeight: isCompact ? 28 : 32,
              padding: '3px 10px',
              fontSize: '0.75rem',
            },
            outlined: {
              borderWidth,
              borderColor: palette.divider,
              '&:hover': {
                borderWidth,
                borderColor: palette.text.secondary,
              },
            },
          },
        },
        MuiIconButton: {
          styleOverrides: {
            root: {
              borderRadius: 4,
            },
          },
        },
        MuiTable: {
          defaultProps: { size: isCompact ? 'small' : 'medium' },
          styleOverrides: {
            root: {
              borderCollapse: 'separate',
              borderSpacing: 0,
            },
          },
        },
        MuiTableCell: {
          styleOverrides: {
            root: {
              fontSize: '0.8125rem',
              padding: isCompact ? '6px 12px' : '10px 16px',
              borderBottom: `${borderWidth}px solid ${palette.divider}`,
              lineHeight: 1.4,
            },
            head: {
              fontWeight: 600,
              fontSize: '0.75rem',
              color: palette.text.secondary,
              backgroundColor:
                mode === 'dark' ? (highContrast ? '#111111' : '#1c222a') : '#f8f9fa',
              whiteSpace: 'nowrap',
            },
          },
        },
        MuiTextField: {
          defaultProps: {
            size: 'small',
            variant: 'outlined',
          },
        },
        MuiOutlinedInput: {
          styleOverrides: {
            root: {
              borderRadius: 4,
              backgroundColor: palette.background.paper,
              fontSize: '0.8125rem',
              '& .MuiOutlinedInput-notchedOutline': {
                borderWidth,
                borderColor: palette.divider,
              },
              '&:hover .MuiOutlinedInput-notchedOutline': {
                borderColor: palette.text.secondary,
              },
              '&.Mui-focused .MuiOutlinedInput-notchedOutline': {
                borderWidth: 2,
                borderColor: palette.primary.main,
              },
            },
            inputSizeSmall: {
              padding: isCompact ? '6px 10px' : '8px 12px',
            },
          },
        },
        MuiInputLabel: {
          styleOverrides: {
            root: {
              fontSize: '0.8125rem',
            },
          },
        },
        MuiChip: {
          defaultProps: { size: 'small' },
          styleOverrides: {
            root: {
              borderRadius: 4,
              height: isCompact ? 22 : 24,
              fontSize: '0.75rem',
              fontWeight: 500,
              border: `${borderWidth}px solid ${palette.divider}`,
              backgroundColor: 'transparent',
            },
            label: {
              paddingLeft: 8,
              paddingRight: 8,
            },
          },
        },
        MuiTabs: {
          styleOverrides: {
            root: {
              minHeight: 36,
              borderBottom: `${borderWidth}px solid ${palette.divider}`,
            },
            indicator: {
              height: 2,
              backgroundColor: palette.primary.main,
            },
          },
        },
        MuiTab: {
          styleOverrides: {
            root: {
              minHeight: 36,
              padding: '6px 12px',
              fontSize: '0.8125rem',
              fontWeight: 500,
              textTransform: 'none',
              color: palette.text.secondary,
              '&.Mui-selected': {
                color: palette.text.primary,
                fontWeight: 600,
              },
            },
          },
        },
        MuiDivider: {
          styleOverrides: {
            root: {
              borderColor: palette.divider,
            },
          },
        },
      },
    });
  }, [mode, density, highContrast]);

  return (
    <MuiThemeProvider theme={theme}>
      <CssBaseline />
      {children}
    </MuiThemeProvider>
  );
}

export function ConnectedThemeProvider({ children }: { children: ReactNode }) {
  const { themeMode, density, highContrast } = useAppSelector((state) => state.ui);

  useEffect(() => {
    persistUiPrefsToStorage({ themeMode, density, highContrast });
  }, [themeMode, density, highContrast]);

  return (
    <CaseSpecThemeProvider mode={themeMode} density={density} highContrast={highContrast}>
      {children}
    </CaseSpecThemeProvider>
  );
}
