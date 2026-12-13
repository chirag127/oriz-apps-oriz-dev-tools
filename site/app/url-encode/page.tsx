import { devToolMetadata, ToolPage } from '@/components/shell/ToolPage';
import UrlEncodeTool from '@/components/tools/UrlEncodeTool';

export const metadata = devToolMetadata('url-encode');

export default function UrlEncodePage() {
  return (
    <ToolPage slug="url-encode">
      <UrlEncodeTool />
    </ToolPage>
  );
}
