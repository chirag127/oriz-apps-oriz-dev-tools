import { devToolMetadata, ToolPage } from '@/components/shell/ToolPage';
import DiagramTool from '@/components/tools/DiagramTool';

export const metadata = devToolMetadata('diagram');

export default function DiagramPage() {
  return (
    <ToolPage slug="diagram">
      <DiagramTool />
    </ToolPage>
  );
}
