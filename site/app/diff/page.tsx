import { devToolMetadata, ToolPage } from '@/components/shell/ToolPage';
import DiffTool from '@/components/tools/DiffTool';

export const metadata = devToolMetadata('diff');

export default function DiffPage() {
  return (
    <ToolPage slug="diff">
      <DiffTool />
    </ToolPage>
  );
}
