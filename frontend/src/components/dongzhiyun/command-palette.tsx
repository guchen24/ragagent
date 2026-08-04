import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from '@/components/ui/command';
import { useFetchChatList } from '@/hooks/use-chat-request';
import { useFetchNextKnowledgeListByPage } from '@/hooks/use-knowledge-request';
import { Routes } from '@/routes';
import { FilePlus2, MessageSquarePlus, Search } from 'lucide-react';
import { useEffect } from 'react';
import { useNavigate } from 'react-router';

type CommandNavItem = {
  path: string;
  label: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
};

type CommandPaletteProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  navItems: CommandNavItem[];
};

export function CommandPalette({
  open,
  onOpenChange,
  navItems,
}: CommandPaletteProps) {
  const navigate = useNavigate();
  const { kbs = [] } = useFetchNextKnowledgeListByPage();
  const { data: chatData } = useFetchChatList();

  useEffect(() => {
    const down = (event: KeyboardEvent) => {
      if ((event.key === 'k' || event.key === 'K') && (event.metaKey || event.ctrlKey)) {
        event.preventDefault();
        onOpenChange(!open);
      }
    };
    document.addEventListener('keydown', down);
    return () => document.removeEventListener('keydown', down);
  }, [onOpenChange, open]);

  const run = (path: string) => {
    onOpenChange(false);
    navigate(path);
  };

  return (
    <CommandDialog open={open} onOpenChange={onOpenChange}>
      <div className="p-3">
        <CommandInput placeholder="搜索页面、动作、知识库或会话..." />
      </div>
      <CommandList className="max-h-[60vh] px-2 pb-3">
        <CommandEmpty>没有找到匹配项</CommandEmpty>
        <CommandGroup heading="导航">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <CommandItem
                key={item.path}
                value={`${item.label} ${item.description}`}
                onSelect={() => run(item.path)}
              >
                <Icon className="size-4" />
                <span>{item.label}</span>
                <span className="ml-auto text-xs text-text-secondary">
                  {item.description}
                </span>
              </CommandItem>
            );
          })}
        </CommandGroup>
        <CommandSeparator />
        <CommandGroup heading="常用动作">
          <CommandItem value="新建聊天" onSelect={() => run(`${Routes.Chats}?isCreate=true`)}>
            <MessageSquarePlus className="size-4" />
            新建聊天
          </CommandItem>
          <CommandItem value="上传文件" onSelect={() => run(Routes.Files)}>
            <FilePlus2 className="size-4" />
            上传文件
          </CommandItem>
          <CommandItem value="全局搜索" onSelect={() => run(Routes.Searches)}>
            <Search className="size-4" />
            全局搜索
          </CommandItem>
        </CommandGroup>
        <CommandSeparator />
        <CommandGroup heading="最近知识库">
          {kbs.slice(0, 6).map((kb) => (
            <CommandItem
              key={kb.id}
              value={`知识库 ${kb.name}`}
              onSelect={() => run(`${Routes.Dataset}/${kb.id}`)}
            >
              {kb.name}
              <span className="ml-auto text-xs text-text-secondary">
                {kb.document_count || 0} 文档
              </span>
            </CommandItem>
          ))}
        </CommandGroup>
        <CommandGroup heading="最近会话">
          {chatData?.chats?.slice(0, 6).map((chat) => (
            <CommandItem
              key={chat.id}
              value={`会话 ${chat.name}`}
              onSelect={() => run(`${Routes.Chat}/${chat.id}`)}
            >
              {chat.name}
            </CommandItem>
          ))}
        </CommandGroup>
      </CommandList>
    </CommandDialog>
  );
}
