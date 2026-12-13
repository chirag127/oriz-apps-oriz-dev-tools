import { devToolMetadata, ToolPage } from '@/components/shell/ToolPage';
import UuidTool from '@/components/tools/UuidTool';

export const metadata = devToolMetadata('uuid');

export default function UuidPage() {
  return (
    <ToolPage slug="uuid">
      <UuidTool />
    </ToolPage>
  );
}
