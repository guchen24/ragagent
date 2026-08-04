import {
  MetricCard,
  StatusBadge,
  WorkspaceCard,
  WorkspacePageHeader,
} from '@/components/dongzhiyun/workspace-components';
import { Button } from '@/components/ui/button';
import { useFetchAgentListByPage } from '@/hooks/use-agent-request';
import { useFetchChatList } from '@/hooks/use-chat-request';
import { useFetchNextKnowledgeListByPage } from '@/hooks/use-knowledge-request';
import { PageContainer } from '@/layouts/components/page-container';
import { Routes } from '@/routes';
import {
  Bot,
  Database,
  FileText,
  MessageSquareText,
  Plus,
  Search,
  Settings2,
  UploadCloud,
} from 'lucide-react';
import { Link } from 'react-router';
import { useFetchSearchList } from '../next-searches/hooks';

const formatDate = (value?: string | number) => {
  if (!value) return '暂无更新时间';
  const date = typeof value === 'number' ? new Date(value) : new Date(value);
  if (Number.isNaN(date.getTime())) return '暂无更新时间';
  return date.toLocaleString('zh-CN', {
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
};

const EmptyLine = ({ children }: React.PropsWithChildren) => (
  <div className="rounded-lg border border-dashed border-border-button bg-[#F7F8FA] px-4 py-6 text-center text-sm text-text-secondary">
    {children}
  </div>
);

const getAgentLabel = (agent: { title?: string; name?: string }) =>
  agent.title || agent.name || '未命名智能体';

const Home = () => {
  const { kbs = [], total_datasets = 0, loading: kbLoading } =
    useFetchNextKnowledgeListByPage();
  const { data: chatData, loading: chatLoading } = useFetchChatList();
  const { data: searchData, isLoading: searchLoading } = useFetchSearchList();
  const {
    data: agentData = [],
    loading: agentLoading,
    pagination: agentPagination,
  } = useFetchAgentListByPage();

  const documentTotal = kbs.reduce(
    (sum, item) => sum + (Number(item.document_count) || 0),
    0,
  );
  const chatTotal = chatData?.total ?? 0;
  const searchTotal = searchData?.data?.total ?? 0;
  const agentTotal = agentPagination?.total ?? agentData.length;

  return (
    <PageContainer>
      <WorkspacePageHeader
        title="首页"
        description="集中查看知识库、会话、检索与智能体状态，快速进入常用工作。"
        actions={
          <>
            <Button asLink to={Routes.Files} variant="outline" className="h-9">
              <UploadCloud className="size-4" />
              上传文件
            </Button>
            <Button asLink to={`${Routes.Chats}?isCreate=true`} className="h-9">
              <Plus className="size-4" />
              新建聊天
            </Button>
          </>
        }
      />

      <div className="grid gap-4 md:grid-cols-2 2xl:grid-cols-4">
        <MetricCard
          title="知识库总数"
          value={total_datasets}
          description="来自知识库列表接口"
          icon={Database}
          loading={kbLoading}
        />
        <MetricCard
          title="文档总量"
          value={documentTotal || '暂无数据'}
          description="按当前知识库列表聚合"
          icon={FileText}
          tone="gold"
          loading={kbLoading}
        />
        <MetricCard
          title="今日问答数"
          value="暂无数据"
          description="当前接口未提供今日口径"
          icon={MessageSquareText}
          tone="neutral"
        />
        <MetricCard
          title="平均命中率"
          value="暂无数据"
          description="当前接口未提供命中率口径"
          icon={Search}
          tone="neutral"
        />
      </div>

      <div className="mt-5 grid gap-5 xl:grid-cols-[minmax(0,1.5fr)_minmax(320px,0.9fr)]">
        <WorkspaceCard>
          <div className="mb-4 flex items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold text-text-primary">
                最近知识库
              </h2>
              <p className="mt-1 text-sm text-text-secondary">
                展示最近返回的知识库和文档规模
              </p>
            </div>
            <Button asLink to={Routes.Datasets} variant="outline" className="h-9">
              查看全部
            </Button>
          </div>

          {kbLoading ? (
            <div className="space-y-3">
              {[0, 1, 2].map((item) => (
                <div key={item} className="h-16 animate-pulse rounded-lg bg-bg-card" />
              ))}
            </div>
          ) : kbs.length > 0 ? (
            <div className="divide-y divide-border-button">
              {kbs.slice(0, 6).map((dataset) => (
                <Link
                  key={dataset.id}
                  to={`${Routes.Dataset}/${dataset.id}`}
                  className="flex items-center justify-between gap-4 py-3 first:pt-0 last:pb-0"
                >
                  <div className="min-w-0">
                    <div className="truncate text-sm font-medium text-text-primary">
                      {dataset.name}
                    </div>
                    <div className="mt-1 truncate text-xs text-text-secondary">
                      {dataset.document_count || 0} 个文档 · {dataset.chunk_count || 0} 个切片
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-3">
                    <StatusBadge status={dataset.status === '1' ? 'success' : 'warning'}>
                      {dataset.status === '1' ? '可用' : '待检查'}
                    </StatusBadge>
                    <span className="hidden text-xs text-text-secondary sm:inline">
                      {formatDate(dataset.update_date || dataset.update_time)}
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          ) : (
            <EmptyLine>还没有知识库。上传文件或新建知识库后，这里会显示真实数据。</EmptyLine>
          )}
        </WorkspaceCard>

        <WorkspaceCard>
          <h2 className="text-base font-semibold text-text-primary">快捷操作</h2>
          <div className="mt-4 grid gap-3">
            {[
              { to: Routes.Files, icon: UploadCloud, label: '上传文件', desc: '进入文件管理并导入资料' },
              { to: `${Routes.Chats}?isCreate=true`, icon: MessageSquareText, label: '新建聊天', desc: '基于知识库发起问答' },
              { to: Routes.Searches, icon: Search, label: '全局检索', desc: '跨知识库查找片段' },
              { to: `${Routes.UserSetting}${Routes.Model}`, icon: Settings2, label: '配置模型', desc: '维护 LLM、Embedding 与 Rerank' },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className="flex items-center gap-3 rounded-lg border border-border-button bg-[#F7F8FA] p-3 transition-colors hover:border-accent-primary hover:bg-[#EAF5F2]"
                >
                  <span className="flex size-10 items-center justify-center rounded-lg bg-bg-component text-accent-primary">
                    <Icon className="size-5" />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-sm font-medium text-text-primary">{item.label}</span>
                    <span className="block truncate text-xs text-text-secondary">{item.desc}</span>
                  </span>
                </Link>
              );
            })}
          </div>
        </WorkspaceCard>
      </div>

      <div className="mt-5 grid gap-5 xl:grid-cols-3">
        <WorkspaceCard className="xl:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-base font-semibold text-text-primary">最近问答与检索</h2>
            <div className="flex gap-2 text-xs text-text-secondary">
              <span>聊天 {chatLoading ? '-' : chatTotal}</span>
              <span>检索 {searchLoading ? '-' : searchTotal}</span>
            </div>
          </div>
          <div className="grid gap-3 md:grid-cols-2">
            <div className="rounded-lg border border-border-button bg-[#F7F8FA] p-4">
              <h3 className="text-sm font-medium text-text-primary">会话</h3>
              <div className="mt-3 space-y-3">
                {chatData?.chats?.slice(0, 4).map((chat) => (
                  <Link key={chat.id} to={`${Routes.Chat}/${chat.id}`} className="block truncate text-sm text-text-secondary hover:text-accent-primary">
                    {chat.name}
                  </Link>
                ))}
                {!chatLoading && !chatData?.chats?.length && <p className="text-sm text-text-secondary">暂无会话</p>}
              </div>
            </div>
            <div className="rounded-lg border border-border-button bg-[#F7F8FA] p-4">
              <h3 className="text-sm font-medium text-text-primary">检索应用</h3>
              <div className="mt-3 space-y-3">
                {searchData?.data?.search_apps?.slice(0, 4).map((searchApp) => (
                  <Link key={searchApp.id} to={`${Routes.Search}/${searchApp.id}`} className="block truncate text-sm text-text-secondary hover:text-accent-primary">
                    {searchApp.name}
                  </Link>
                ))}
                {!searchLoading && !searchData?.data?.search_apps?.length && <p className="text-sm text-text-secondary">暂无检索应用</p>}
              </div>
            </div>
          </div>
        </WorkspaceCard>

        <WorkspaceCard>
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-base font-semibold text-text-primary">智能体</h2>
            <StatusBadge>{agentLoading ? '加载中' : `${agentTotal} 个`}</StatusBadge>
          </div>
          <div className="space-y-3">
            {agentData.slice(0, 5).map((agent) => (
              <Link
                key={agent.id}
                to={`${Routes.Agent}/${agent.id}`}
                className="flex items-center gap-3 rounded-lg border border-border-button bg-[#F7F8FA] p-3 hover:border-accent-primary"
              >
                <span className="flex size-9 items-center justify-center rounded-lg bg-accent-primary/10 text-accent-primary">
                  <Bot className="size-4" />
                </span>
                <span className="min-w-0 truncate text-sm text-text-primary">
                  {getAgentLabel(agent)}
                </span>
              </Link>
            ))}
            {!agentLoading && !agentData.length && <EmptyLine>暂无智能体</EmptyLine>}
          </div>
        </WorkspaceCard>
      </div>
    </PageContainer>
  );
};

export default Home;
