import { devToolMetadata, ToolPage } from '@/components/shell/ToolPage';
import SqlTool from '@/components/tools/SqlTool';

export const metadata = devToolMetadata('sql');

export default function SqlPage() {
  return (
    <ToolPage slug="sql">
      <SqlTool />
    </ToolPage>
  );
}
