import { useContext, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { NavLink, Outlet, useNavigate } from 'react-router';

import { useMutation, useQuery } from '@tanstack/react-query';

import {
  LucideMonitor,
  LucideServerCrash,
  LucideSquareUserRound,
  LucideUserCog,
  LucideUserStar,
  LucideZap,
  Sparkles,
} from 'lucide-react';

import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { Routes } from '@/routes';
import { getSystemVersion, logout } from '@/services/admin-service';

import authorizationUtil from '@/utils/authorization-util';

import ThemeSwitch from '../../../components/theme-switch';
import { IS_ENTERPRISE } from '../utils';
import { CurrentUserInfoContext } from './root-layout';

const AdminNavigationLayout = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [, setCurrentUserInfo] = useContext(CurrentUserInfoContext);

  const { data: version } = useQuery({
    queryKey: ['admin/version'],
    queryFn: async () => (await getSystemVersion())?.data?.data?.version,
  });

  const navItems = useMemo(
    () => [
      {
        path: Routes.AdminServices,
        name: t('admin.serviceStatus'),
        icon: <LucideServerCrash className="size-[1em]" />,
      },
      {
        path: Routes.AdminUserManagement,
        name: t('admin.userManagement'),
        icon: <LucideUserCog className="size-[1em]" />,
      },
      {
        path: Routes.AdminSandboxSettings,
        name: t('admin.sandboxSettings'),
        icon: <LucideZap className="size-[1em]" />,
      },
      ...(IS_ENTERPRISE
        ? [
            {
              path: Routes.AdminWhitelist,
              name: t('admin.registrationWhitelist'),
              icon: <LucideUserStar className="size-[1em]" />,
            },
            {
              path: Routes.AdminRoles,
              name: t('admin.roles'),
              icon: <LucideSquareUserRound className="size-[1em]" />,
            },
            {
              path: Routes.AdminMonitoring,
              name: t('admin.monitoring'),
              icon: <LucideMonitor className="size-[1em]" />,
            },
          ]
        : []),
    ],
    [t],
  );

  const logoutMutation = useMutation({
    mutationKey: ['adminLogout'],
    mutationFn: async () => {
      await logout();
      authorizationUtil.removeAll();
      navigate(Routes.Admin);
      setCurrentUserInfo({
        userInfo: null,
        source: null,
      });
    },
    retry: false,
  });

  return (
    <main className="grid h-screen w-screen grid-cols-[240px_minmax(0,1fr)] bg-[#F7F8FA] dark:*:focus-visible:ring-white">
      <aside className="flex min-h-0 flex-col border-r border-border-button bg-bg-component">
        <div className="flex h-16 shrink-0 items-center px-5">
          <img className="mr-3 size-10" src="/logo.svg" alt="东之韵 logo" />
          <div className="min-w-0">
            <span className="block truncate text-base font-semibold text-text-primary">
              东之韵
            </span>
            <span className="block truncate text-xs text-text-secondary">
              管理控制台
            </span>
          </div>
        </div>

        <nav className="min-h-0 flex-1 overflow-y-auto px-3 py-3">
          <ul className="space-y-1">
            {navItems.map((it) => (
              <li key={it.path}>
                <NavLink
                  to={it.path}
                  className={({ isActive }) =>
                    cn(
                      'relative flex h-11 w-full items-center justify-start rounded-lg px-3 text-sm text-text-secondary',
                      'hover:bg-[#EAF5F2] hover:text-accent-primary focus:bg-[#EAF5F2] focus:text-accent-primary',
                      'transition-colors',
                      {
                        'bg-[#EAF5F2] font-medium text-accent-primary': isActive,
                      },
                    )
                  }
                >
                  {({ isActive }) => (
                    <>
                      <span
                        className={cn(
                          'absolute left-1 top-1/2 size-1.5 -translate-y-1/2 rounded-full bg-transparent',
                          isActive && 'bg-[#C89B3C]',
                        )}
                      />
                      <span className="ml-2">{it.icon}</span>
                      <span className="ml-3 truncate">{it.name}</span>
                    </>
                  )}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>

        <div className="border-t border-border-button p-4">
          <div className="mb-3 rounded-xl border border-border-button bg-[#F7F8FA] p-3">
            <div className="mb-3 flex items-center gap-2 text-xs text-text-secondary">
              <Sparkles className="size-3.5 text-[#C89B3C]" />
              系统运行版本
            </div>
            <span className="leading-none text-xs font-medium text-accent-primary">
              {version}
            </span>
          </div>
          <div className="mb-3 flex justify-end">
            <ThemeSwitch />
          </div>

          <Button
            size="lg"
            variant="transparent"
            block
            onClick={() => logoutMutation.mutate()}
          >
            {t('header.logout')}
          </Button>
        </div>
      </aside>

      <section className="min-h-0 overflow-hidden p-6">
        <Outlet />
      </section>
    </main>
  );
};

export default AdminNavigationLayout;
