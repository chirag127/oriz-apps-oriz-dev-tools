import { devToolMetadata, ToolPage } from '@/components/shell/ToolPage';
import RegexTool from '@/components/tools/RegexTool';

export const metadata = devToolMetadata('regex');

export default function RegexPage() {
  return (
    <ToolPage slug="regex">
      <RegexTool />
    </ToolPage>
  );
}
