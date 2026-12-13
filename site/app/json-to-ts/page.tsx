import { devToolMetadata, ToolPage } from '@/components/shell/ToolPage';
import JsonToTsTool from '@/components/tools/JsonToTsTool';

export const metadata = devToolMetadata('json-to-ts');

export default function JsonToTsPage() {
  return (
    <ToolPage slug="json-to-ts">
      <JsonToTsTool />
    </ToolPage>
  );
}
