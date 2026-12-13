import { devToolMetadata, ToolPage } from '@/components/shell/ToolPage';
import TimestampTool from '@/components/tools/TimestampTool';

export const metadata = devToolMetadata('timestamp');

export default function TimestampPage() {
  return (
    <ToolPage slug="timestamp">
      <TimestampTool />
    </ToolPage>
  );
}
