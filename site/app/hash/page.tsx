import { devToolMetadata, ToolPage } from '@/components/shell/ToolPage';
import HashTool from '@/components/tools/HashTool';

export const metadata = devToolMetadata('hash');

export default function HashPage() {
  return (
    <ToolPage slug="hash">
      <HashTool />
    </ToolPage>
  );
}
