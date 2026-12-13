import { devToolMetadata, ToolPage } from '@/components/shell/ToolPage';
import CronTool from '@/components/tools/CronTool';

export const metadata = devToolMetadata('cron');

export default function CronPage() {
  return (
    <ToolPage slug="cron">
      <CronTool />
    </ToolPage>
  );
}
