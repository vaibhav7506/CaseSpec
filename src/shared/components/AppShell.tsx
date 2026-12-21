import { useState, type ReactNode } from 'react';
import ChevronLeftIcon from '@mui/icons-material/ChevronLeft';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';
import ContrastOutlinedIcon from '@mui/icons-material/ContrastOutlined';
import DarkModeOutlinedIcon from '@mui/icons-material/DarkModeOutlined';
import DensitySmallOutlinedIcon from '@mui/icons-material/DensitySmallOutlined';
import DescriptionOutlinedIcon from '@mui/icons-material/DescriptionOutlined';
import InboxOutlinedIcon from '@mui/icons-material/InboxOutlined';
import LightModeOutlinedIcon from '@mui/icons-material/LightModeOutlined';
import MenuIcon from '@mui/icons-material/Menu';
import TuneOutlinedIcon from '@mui/icons-material/TuneOutlined';
import { useQueryClient } from '@tanstack/react-query';
import {
  AppBar,
  Box,
  Divider,
  Drawer,
  IconButton,
  List,
  ListItem,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Toolbar,
  Tooltip,
  Typography,
  useMediaQuery,
  useTheme,
} from '@mui/material';
import { NavLink, Outlet, useLocation } from 'react-router';
import { useAppDispatch, useAppSelector } from '@app/store';
import { clearSelection } from '@features/queue';
import { enqueueToast } from '@shared/state/toastSlice';
import { toggleDensity, toggleHighContrast, toggleThemeMode } from '@shared/state/uiSlice';
import { DevPanel } from './DevPanel';

interface NavItem {
  label: string;
  to: string;
  icon: ReactNode;
  matchPrefix: string;
}

const NAV_ITEMS: readonly NavItem[] = [
  {
    label: 'Case Queue',
    to: '/queue',
    icon: <InboxOutlinedIcon fontSize="small" />,
    matchPrefix: '/queue',
  },
  {
    label: 'Submit Case',
    to: '/submit',
    icon: <DescriptionOutlinedIcon fontSize="small" />,
    matchPrefix: '/submit',
  },
  {
    label: 'Template Studio',
    to: '/studio',
    icon: <TuneOutlinedIcon fontSize="small" />,
    matchPrefix: '/studio',
  },
];

const DRAWER_WIDTH = 224;
const DRAWER_COLLAPSED = 56;

export function AppShell() {
  const theme = useTheme();
  const isDesktop = useMediaQuery(theme.breakpoints.up('md'));
  const location = useLocation();
  const dispatch = useAppDispatch();
  const queryClient = useQueryClient();
  const { themeMode, density, highContrast } = useAppSelector((state) => state.ui);

  const [desktopCollapsed, setDesktopCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleSeedReset = (): void => {
    dispatch(clearSelection());
    void queryClient.invalidateQueries();
    dispatch(
      enqueueToast({
        severity: 'info',
        title: 'Seed data restored',
        message: 'Cases and templates reloaded from the baseline dataset.',
      }),
    );
  };

  const activeDrawerWidth = desktopCollapsed ? DRAWER_COLLAPSED : DRAWER_WIDTH;

  const isNavItemActive = (item: NavItem): boolean => {
    if (item.matchPrefix === '/queue' && location.pathname.startsWith('/cases/')) {
      return true;
    }
    return location.pathname === item.matchPrefix || location.pathname.startsWith(`${item.matchPrefix}/`);
  };

  const handleDrawerToggle = (): void => {
    if (isDesktop) {
      setDesktopCollapsed((prev) => !prev);
    } else {
      setMobileOpen((prev) => !prev);
    }
  };

  const drawerContent = (
    <Box sx={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      <Box
        sx={{
          height: 48,
          display: 'flex',
          alignItems: 'center',
          justifyContent: desktopCollapsed && isDesktop ? 'center' : 'space-between',
          px: desktopCollapsed && isDesktop ? 0 : 1.5,
        }}
      >
        {!(desktopCollapsed && isDesktop) && (
          <Typography
            component="span"
            sx={{
              fontFamily: 'var(--cs-font-mono)',
              fontSize: 'var(--cs-text-xs)',
              fontWeight: 600,
              letterSpacing: '0.06em',
              color: 'text.secondary',
              textTransform: 'uppercase',
            }}
          >
            Workspace
          </Typography>
        )}
        {isDesktop && (
          <IconButton
            size="small"
            onClick={() => setDesktopCollapsed((prev) => !prev)}
            aria-label={desktopCollapsed ? 'Expand navigation' : 'Collapse navigation'}
          >
            {desktopCollapsed ? (
              <ChevronRightIcon fontSize="small" />
            ) : (
              <ChevronLeftIcon fontSize="small" />
            )}
          </IconButton>
        )}
      </Box>
      <Divider />
      <Box component="nav" aria-label="Primary navigation" data-shell-nav="true" sx={{ flex: 1, py: 1 }}>
        <List disablePadding>
          {NAV_ITEMS.map((item) => {
            const active = isNavItemActive(item);
            const showCompact = desktopCollapsed && isDesktop;
            const button = (
              <ListItemButton
                component={NavLink}
                to={item.to}
                selected={active}
                onClick={() => {
                  if (!isDesktop) setMobileOpen(false);
                }}
                aria-current={active ? 'page' : undefined}
                sx={{
                  minHeight: 36,
                  px: showCompact ? 0 : 1.5,
                  mx: 0.75,
                  mb: 0.25,
                  borderRadius: 1,
                  justifyContent: showCompact ? 'center' : 'flex-start',
                  color: active ? 'primary.main' : 'text.secondary',
                  bgcolor: active ? 'var(--cs-accent-subtle)' : 'transparent',
                  border: '1px solid',
                  borderColor: active ? 'var(--cs-accent-border)' : 'transparent',
                  '&:hover': {
                    bgcolor: active ? 'var(--cs-accent-subtle)' : 'var(--cs-surface-hover)',
                  },
                  '&.Mui-selected': {
                    bgcolor: 'var(--cs-accent-subtle)',
                  },
                  '&.Mui-selected:hover': {
                    bgcolor: 'var(--cs-accent-subtle)',
                  },
                }}
              >
                <ListItemIcon
                  sx={{
                    minWidth: showCompact ? 0 : 28,
                    color: active ? 'primary.main' : 'text.secondary',
                    justifyContent: 'center',
                  }}
                >
                  {item.icon}
                </ListItemIcon>
                {!showCompact && (
                  <ListItemText
                    primary={item.label}
                    primaryTypographyProps={{
                      fontSize: 'var(--cs-text-sm)',
                      fontWeight: active ? 600 : 500,
                      noWrap: true,
                    }}
                  />
                )}
              </ListItemButton>
            );

            return (
              <ListItem key={item.to} disablePadding sx={{ display: 'block' }}>
                {showCompact ? (
                  <Tooltip title={item.label} placement="right">
                    {button}
                  </Tooltip>
                ) : (
                  button
                )}
              </ListItem>
            );
          })}
        </List>
      </Box>
      <Divider />
      {!(desktopCollapsed && isDesktop) && (
        <Box sx={{ px: 1.5, py: 1.25 }}>
          <Typography
            component="p"
            sx={{
              m: 0,
              fontFamily: 'var(--cs-font-mono)',
              fontSize: '0.6875rem',
              color: 'text.secondary',
              lineHeight: 1.4,
            }}
          >
            CaseSpec v1.0.0
          </Typography>
          <Typography
            component="p"
            sx={{
              m: 0,
              fontSize: '0.6875rem',
              color: 'text.secondary',
              lineHeight: 1.4,
            }}
          >
            Intake &amp; Triage Portal
          </Typography>
        </Box>
      )}
    </Box>
  );

  return (
    <Box sx={{ display: 'flex', minHeight: '100vh', bgcolor: 'background.default' }}>
      <a href="#main-content" className="cs-skip-link">
        Skip to main content
      </a>

      <AppBar
        position="fixed"
        color="default"
        elevation={0}
        data-shell-header="true"
        sx={{
          zIndex: (t) => t.zIndex.drawer + 1,
          height: 48,
          justifyContent: 'center',
          borderBottom: '1px solid var(--cs-border)',
          bgcolor: 'background.paper',
        }}
      >
        <Toolbar variant="dense" sx={{ minHeight: 48, px: { xs: 1.5, md: 2 }, gap: 1.5 }}>
          <IconButton
            edge="start"
            size="small"
            onClick={handleDrawerToggle}
            aria-label={isDesktop ? 'Toggle navigation rail' : 'Open navigation menu'}
            aria-expanded={isDesktop ? !desktopCollapsed : mobileOpen}
          >
            <MenuIcon fontSize="small" />
          </IconButton>

          <Box
            component={NavLink}
            to="/queue"
            sx={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 1,
              textDecoration: 'none',
              color: 'text.primary',
            }}
          >
            <Box
              aria-hidden="true"
              sx={{
                width: 18,
                height: 18,
                borderRadius: '2px',
                bgcolor: 'primary.main',
                display: 'inline-grid',
                placeItems: 'center',
                color: 'primary.contrastText',
                fontFamily: 'var(--cs-font-mono)',
                fontSize: '0.6875rem',
                fontWeight: 700,
                lineHeight: 1,
              }}
            >
              C
            </Box>
            <Typography
              component="span"
              sx={{
                fontWeight: 600,
                fontSize: 'var(--cs-text-base)',
                letterSpacing: '-0.01em',
              }}
            >
              CaseSpec
            </Typography>
          </Box>

          <Divider orientation="vertical" flexItem sx={{ my: 1.5 }} />

          <Typography
            component="span"
            sx={{
              display: { xs: 'none', sm: 'inline' },
              fontSize: 'var(--cs-text-xs)',
              color: 'text.secondary',
              fontFamily: 'var(--cs-font-mono)',
            }}
          >
            Intake / Triage / Approval
          </Typography>

          <Box sx={{ flex: 1 }} />

          <Box className="cs-no-print" sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.5 }}>
            <Tooltip title={`Density: ${density} (click to toggle)`}>
              <IconButton
                size="small"
                onClick={() => dispatch(toggleDensity())}
                aria-label={`Switch to ${density === 'compact' ? 'comfortable' : 'compact'} density`}
                aria-pressed={density === 'comfortable'}
                color={density === 'comfortable' ? 'primary' : 'default'}
              >
                <DensitySmallOutlinedIcon fontSize="small" />
              </IconButton>
            </Tooltip>

            <Tooltip title={`High contrast: ${highContrast ? 'on' : 'off'}`}>
              <IconButton
                size="small"
                onClick={() => dispatch(toggleHighContrast())}
                aria-label={highContrast ? 'Disable high contrast mode' : 'Enable high contrast mode'}
                aria-pressed={highContrast}
                color={highContrast ? 'primary' : 'default'}
              >
                <ContrastOutlinedIcon fontSize="small" />
              </IconButton>
            </Tooltip>

            <Tooltip title={`Switch to ${themeMode === 'light' ? 'dark' : 'light'} theme`}>
              <IconButton
                size="small"
                onClick={() => dispatch(toggleThemeMode())}
                aria-label={`Switch to ${themeMode === 'light' ? 'dark' : 'light'} theme`}
                aria-pressed={themeMode === 'dark'}
              >
                {themeMode === 'light' ? (
                  <DarkModeOutlinedIcon fontSize="small" />
                ) : (
                  <LightModeOutlinedIcon fontSize="small" />
                )}
              </IconButton>
            </Tooltip>
          </Box>

          <Divider orientation="vertical" flexItem sx={{ my: 1.5 }} />

          <DevPanel onSeedReset={handleSeedReset} />
        </Toolbar>
      </AppBar>

      {isDesktop ? (
        <Drawer
          variant="permanent"
          open
          sx={{
            width: activeDrawerWidth,
            flexShrink: 0,
            transition: 'width var(--cs-duration-base) ease',
            '& .MuiDrawer-paper': {
              width: activeDrawerWidth,
              boxSizing: 'border-box',
              top: 48,
              height: 'calc(100% - 48px)',
              borderRight: '1px solid var(--cs-border)',
              bgcolor: 'background.paper',
              overflowX: 'hidden',
              transition: 'width var(--cs-duration-base) ease',
            },
          }}
        >
          {drawerContent}
        </Drawer>
      ) : (
        <Drawer
          variant="temporary"
          open={mobileOpen}
          onClose={() => setMobileOpen(false)}
          ModalProps={{ keepMounted: true }}
          sx={{
            '& .MuiDrawer-paper': {
              width: DRAWER_WIDTH,
              boxSizing: 'border-box',
              top: 48,
              height: 'calc(100% - 48px)',
              borderRight: '1px solid var(--cs-border)',
              bgcolor: 'background.paper',
            },
          }}
        >
          {drawerContent}
        </Drawer>
      )}

      <Box
        component="main"
        id="main-content"
        tabIndex={-1}
        sx={{
          flexGrow: 1,
          minWidth: 0,
          pt: '48px',
          display: 'flex',
          flexDirection: 'column',
          outline: 'none',
        }}
      >
        <Box sx={{ flex: 1, p: { xs: 2, md: 3 }, maxWidth: 1440, width: '100%' }}>
          <Outlet />
        </Box>
      </Box>
    </Box>
  );
}
