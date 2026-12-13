import { devToolMetadata, ToolPage } from '@/components/shell/ToolPage';
import ConvertTool from '@/components/tools/ConvertTool';

export const metadata = devToolMetadata('convert');

export default function ConvertPage() {
  return (
    <ToolPage slug="convert">
      <ConvertTool />
    </ToolPage>
  );
}
