import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  useFetchUserInfo,
  useListTenantUser,
} from '@/hooks/use-user-setting-request';
import { useTranslation } from 'react-i18next';

import Spotlight from '@/components/spotlight';
import { SearchInput } from '@/components/ui/input';
import { ScrollText, ShieldCheck, UserPlus } from 'lucide-react';
import { useState } from 'react';
import { ProfileSettingWrapperCard } from '../components/user-setting-header';
import AddingUserModal from './add-user-modal';
import { useAddUser } from './hooks';
import TenantTable from './tenant-table';
import UserTable from './user-table';

const UserSettingTeam = () => {
  const { data: userInfo } = useFetchUserInfo();
  const { t } = useTranslation();
  const [searchTerm, setSearchTerm] = useState('');
  const [searchUser, setSearchUser] = useState('');
  useListTenantUser();
  const {
    addingTenantModalVisible,
    hideAddingTenantModal,
    showAddingTenantModal,
    handleAddUserOk,
  } = useAddUser();

  return (
    // <div className="w-full flex flex-col gap-4 relative">
    //   <Spotlight />
    //   <UserSettingHeader
    //     name={userInfo?.nickname + ' ' + t('setting.workspace')}
    //   />
    <ProfileSettingWrapperCard
      header={
        <header>
          <h2 className="text-2xl font-medium text-text-primary">
            {userInfo?.nickname + ' ' + t('setting.workspace')}
          </h2>
        </header>
      }
    >
      <Spotlight />

      <div className="h-full overflow-x-hidden overflow-y-auto">
        <section className="grid gap-4 p-4 md:grid-cols-2">
          <Card className="border border-border-button bg-[#F7F8FA] shadow-none">
            <CardHeader className="flex flex-row items-center gap-3 space-y-0 pb-2">
              <span className="flex size-9 items-center justify-center rounded-lg bg-accent-primary/10 text-accent-primary">
                <ShieldCheck className="size-4" />
              </span>
              <CardTitle className="text-base font-medium">细粒度权限</CardTitle>
            </CardHeader>
            <CardContent className="text-sm leading-6 text-text-secondary">
              当前保留原有团队成员权限模型。后续扩展将按角色、知识库、文档三级授权，并在访问前统一校验。
            </CardContent>
          </Card>
          <Card className="border border-border-button bg-[#F7F8FA] shadow-none">
            <CardHeader className="flex flex-row items-center gap-3 space-y-0 pb-2">
              <span className="flex size-9 items-center justify-center rounded-lg bg-[#F7E9C8] text-[#9A6A13]">
                <ScrollText className="size-4" />
              </span>
              <CardTitle className="text-base font-medium">审计日志</CardTitle>
            </CardHeader>
            <CardContent className="text-sm leading-6 text-text-secondary">
              审计视图入口已预留。后续记录登录、邀请、知识库访问、文档编辑和同步操作，支持按成员与对象筛选。
            </CardContent>
          </Card>
        </section>

        <Card className="bg-transparent border-none">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 p-4">
            {/* <User className="mr-2 h-5 w-5 text-[#0F8F82]" /> */}
            <CardTitle className="text-base">
              {t('setting.teamMembers')}
            </CardTitle>

            <section className="flex gap-4 items-center">
              <SearchInput
                className="bg-bg-input border-border-default w-32"
                placeholder={t('common.search')}
                value={searchUser}
                onChange={(e) => setSearchUser(e.target.value)}
              />
              <Button onClick={showAddingTenantModal}>
                <UserPlus className=" h-4 w-4" />
                {t('setting.invite')}
              </Button>
            </section>
          </CardHeader>

          <CardContent className="p-4 pt-0">
            <UserTable searchUser={searchUser}></UserTable>
          </CardContent>
        </Card>

        <Card className="bg-transparent border-none mt-8">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 p-4">
            {/* <Users className="mr-2 h-5 w-5 text-[#0F8F82]" /> */}
            <CardTitle className="text-base w-fit">
              {t('setting.joinedTeams')}
            </CardTitle>
            <SearchInput
              className="bg-bg-input border-border-default w-32"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder={t('common.search')}
            />
          </CardHeader>
          <CardContent className="p-4 pt-0">
            <TenantTable searchTerm={searchTerm}></TenantTable>
          </CardContent>
        </Card>
      </div>

      {addingTenantModalVisible && (
        <AddingUserModal
          visible
          hideModal={hideAddingTenantModal}
          onOk={handleAddUserOk}
        ></AddingUserModal>
      )}
    </ProfileSettingWrapperCard>
  );
};

export default UserSettingTeam;
