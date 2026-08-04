import { CommandPalette } from '@/components/dongzhiyun/command-palette';
import { RAGFlowAvatar } from '@/components/ragflow-avatar';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Input } from '@/components/ui/input';
import { Sheet, SheetContent, SheetTrigger } from '@/components/ui/sheet';
import { useChangeLanguage } from '@/hooks/logic-hooks';
import {
  useFetchUserInfo,
  useListTenant,
} from '@/hooks/use-user-setting-request';
import { supportedLanguages } from '@/locales/config';
import { cn } from '@/lib/utils';
import { TenantRole } from '@/pages/user-setting/constants';
import { Routes } from '@/routes';
import {
  Activity,
  Bot,
  ChevronDown,
  Database,
  FileStack,
  FolderKanban,
  Home,
  Menu,
  MessageSquareText,
  Search,
  Settings2,
  Sparkles,
  UsersRound,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router';
import { BellButton } from './bell-button';
import ThemeButton from './theme-button';

type WorkspaceNavItem = {
  path: string;
  label: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
  match: string[];
};

export const workspaceNavItems: WorkspaceNavItem[] = [
  {
    path: Routes.Root,
    label: '首页',
    description: '概览仪表盘',
    icon: Home,
    match: [Routes.Root, Routes.Home],
  },
  {
    path: Routes.Datasets,
    label: '知识库',
    description: '文档与解析',
    icon: FolderKanban,
    match: [Routes.Datasets, Routes.DatasetBase],
  },
  {
    path: Routes.Chats,
    label: '聊天',
    description: '智能问答',
    icon: MessageSquareText,
    match: [Routes.Chats, Routes.Chat],
  },
  {
    path: Routes.Searches,
    label: '搜索',
    description: '全局检索',
    icon: Search,
    match: [Routes.Searches, Routes.Search],
  },
  {
    path: Routes.Agents,
    label: '智能体',
    description: '流程编排',
    icon: Bot,
    match: [Routes.Agents, Routes.Agent, Routes.AgentTemplates],
  },
  {
    path: Routes.Files,
    label: '文件管理',
    description: '上传与归档',
    icon: FileStack,
    match: [Routes.Files],
  },
  {
    path: `${Routes.UserSetting}${Routes.Model}`,
    label: '模型配置',
    description: '模型矩阵',
    icon: Settings2,
    match: [`${Routes.UserSetting}${Routes.Model}`],
  },
  {
    path: `${Routes.UserSetting}${Routes.DataSource}`,
    label: '数据源',
    description: '同步管理',
    icon: Database,
    match: [`${Routes.UserSetting}${Routes.DataSource}`],
  },
  {
    path: `${Routes.UserSetting}${Routes.Team}`,
    label: '团队设置',
    description: '成员权限',
    icon: UsersRound,
    match: [`${Routes.UserSetting}${Routes.Team}`],
  },
  {
    path: Routes.AdminServices,
    label: '系统状态',
    description: '服务监控',
    icon: Activity,
    match: [Routes.Admin, Routes.AdminServices],
  },
];

const isPathActive = (pathname: string, item: WorkspaceNavItem) =>
  item.match.some((path) =>
    path === Routes.Root
      ? pathname === Routes.Root
      : pathname === path || pathname.startsWith(`${path}/`),
  );

function BrandMark({ compact = false }: { compact?: boolean }) {
  return (
    <div className="flex items-center gap-3">
      <img src="/logo.svg" alt="东之韵 logo" className="size-10 shrink-0" />
      {!compact && (
        <div className="min-w-0">
          <div className="truncate text-base font-semibold leading-5 text-text-primary">
            东之韵
          </div>
          <div className="truncate text-xs text-text-secondary">智能工作台</div>
        </div>
      )}
    </div>
  );
}

function WorkspaceNav({
  close,
  className,
}: {
  close?: () => void;
  className?: string;
}) {
  const { pathname } = useLocation();

  return (
    <nav className={cn('space-y-1', className)}>
      {workspaceNavItems.map((item) => {
        const Icon = item.icon;
        const active = isPathActive(pathname, item);
        return (
          <NavLink
            key={item.path}
            to={item.path}
            onClick={close}
            className={cn(
              'group relative flex h-11 items-center gap-3 rounded-lg px-3 text-sm transition-colors',
              'text-text-secondary hover:bg-[#EAF5F2] hover:text-accent-primary',
              active && 'bg-[#EAF5F2] font-medium text-accent-primary',
            )}
            aria-current={active ? 'page' : undefined}
          >
            <span
              className={cn(
                'absolute left-1 top-1/2 size-1.5 -translate-y-1/2 rounded-full bg-transparent',
                active && 'bg-[#C89B3C]',
              )}
            />
            <Icon className="ml-2 size-4 shrink-0" />
            <span className="truncate">{item.label}</span>
          </NavLink>
        );
      })}
    </nav>
  );
}

export function DongzhiyunShell({ children }: React.PropsWithChildren) {
  const [open, setOpen] = useState(false);
  const [commandOpen, setCommandOpen] = useState(false);
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const changeLanguage = useChangeLanguage();

  const {
    data: { language = 'zh', avatar, nickname, email },
  } = useFetchUserInfo();
  const { data: tenantData } = useListTenant();
  const hasNotification = useMemo(
    () => tenantData?.some((x) => x.role === TenantRole.Invite),
    [tenantData],
  );
  const currentLanguage = supportedLanguages.find((x) => x.code === language);
  const activeItem =
    workspaceNavItems.find((item) => isPathActive(pathname, item)) ||
    workspaceNavItems[0];

  const submitSearch: React.FormEventHandler<HTMLFormElement> = (event) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const q = String(form.get('q') || '').trim();
    navigate(
      q ? `${Routes.Searches}?keywords=${encodeURIComponent(q)}` : Routes.Searches,
    );
  };

  return (
    <div className="grid h-screen min-h-0 bg-[#F7F8FA] text-text-primary lg:grid-cols-[240px_minmax(0,1fr)]">
      <aside className="hidden min-h-0 border-r border-border-button bg-bg-component lg:flex lg:flex-col">
        <div className="flex h-16 shrink-0 items-center px-5">
          <BrandMark />
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto px-3 py-3">
          <WorkspaceNav />
        </div>
        <div className="border-t border-border-button p-4">
          <div className="rounded-xl border border-border-button bg-[#F7F8FA] p-3">
            <div className="flex items-center gap-3">
              <RAGFlowAvatar
                name={nickname}
                avatar={avatar}
                isPerson
                className="size-9"
              />
              <div className="min-w-0">
                <div className="truncate text-sm font-medium text-text-primary">
                  {nickname || '管理员'}
                </div>
                <div className="truncate text-xs text-text-secondary">
                  {email || '产品负责人'}
                </div>
              </div>
            </div>
          </div>
        </div>
      </aside>

      <section className="grid min-h-0 grid-rows-[64px_minmax(0,1fr)]">
        <header className="flex min-w-0 items-center gap-3 border-b border-border-button bg-bg-component px-4 lg:px-6">
          <Sheet open={open} onOpenChange={setOpen}>
            <SheetTrigger asChild>
              <Button
                variant="ghost"
                size="icon-lg"
                className="lg:hidden"
                aria-label="打开导航"
              >
                <Menu className="size-5" />
              </Button>
            </SheetTrigger>
            <SheetContent side="left" className="w-[min(86vw,320px)] p-0">
              <div className="flex h-16 items-center border-b border-border-button px-5">
                <BrandMark />
              </div>
              <WorkspaceNav close={() => setOpen(false)} className="p-3" />
            </SheetContent>
          </Sheet>

          <div className="hidden min-w-0 lg:block">
            <div className="flex items-center gap-2 text-xs text-text-secondary">
              <Sparkles className="size-3.5 text-[#C89B3C]" />
              东之韵工作台
            </div>
            <div className="mt-0.5 truncate text-sm font-medium text-text-primary">
              {activeItem.label}
              <span className="ml-2 font-normal text-text-secondary">
                {activeItem.description}
              </span>
            </div>
          </div>

          <form onSubmit={submitSearch} className="mx-auto hidden w-full max-w-xl md:block">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-text-secondary" />
              <Input
                name="q"
                placeholder="搜索知识库、文件、会话，或按 Ctrl+K"
                className="h-10 rounded-lg border-border-button bg-[#F7F8FA] pl-9"
              />
            </div>
          </form>

          <div className="ml-auto flex shrink-0 items-center gap-1 sm:gap-2">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" className="hidden h-9 gap-1 px-2 sm:inline-flex">
                  {currentLanguage?.displayName || '中文'}
                  <ChevronDown className="size-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                {supportedLanguages.map((x) => (
                  <DropdownMenuItem key={x.code} onClick={() => changeLanguage(x.code)}>
                    {x.displayName}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
            {hasNotification && <BellButton className="!size-9" />}
            <ThemeButton className="!size-9" />
            <NavLink
              to={Routes.UserSetting}
              className="flex size-10 items-center justify-center rounded-lg hover:bg-[#EAF5F2]"
              aria-label="用户设置"
            >
              <RAGFlowAvatar
                name={nickname}
                avatar={avatar}
                isPerson
                className="size-8"
              />
            </NavLink>
          </div>
        </header>

        <main className="min-h-0 overflow-hidden">{children}</main>
      </section>
      <CommandPalette
        open={commandOpen}
        onOpenChange={setCommandOpen}
        navItems={workspaceNavItems}
      />
    </div>
  );
}
