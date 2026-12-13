import { devToolMetadata, ToolPage } from '@/components/shell/ToolPage';
import JsonTool from '@/components/tools/JsonTool';

export const metadata = devToolMetadata('json');

export default function JsonPage() {
  return (
    <ToolPage slug="json">
      <JsonTool />
    </ToolPage>
  );
}
