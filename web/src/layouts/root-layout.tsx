import { Outlet } from 'react-router';
import { DongzhiyunShell } from './components/dongzhiyun-shell';

export function RootLayoutContainer({ children }: React.PropsWithChildren) {
  return <DongzhiyunShell>{children}</DongzhiyunShell>;
}

export default function RootLayout() {
  return (
    <RootLayoutContainer>
      <Outlet />
    </RootLayoutContainer>
  );
}
