import { devToolMetadata, ToolPage } from '@/components/shell/ToolPage';
import SubnetTool from '@/components/tools/SubnetTool';

export const metadata = devToolMetadata('subnet');

export default function SubnetPage() {
  return (
    <ToolPage slug="subnet">
      <SubnetTool />
    </ToolPage>
  );
}
