import { devToolMetadata, ToolPage } from '@/components/shell/ToolPage';
import JwtTool from '@/components/tools/JwtTool';

export const metadata = devToolMetadata('jwt');

export default function JwtPage() {
  return (
    <ToolPage slug="jwt">
      <JwtTool />
    </ToolPage>
  );
}
