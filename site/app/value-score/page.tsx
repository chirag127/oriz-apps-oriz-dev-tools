import { devToolMetadata, ToolPage } from '@/components/shell/ToolPage';
import ValueScoreTool from '@/components/tools/ValueScoreTool';

export const metadata = devToolMetadata('value-score');

export default function ValueScorePage() {
  return (
    <ToolPage slug="value-score">
      <ValueScoreTool />
    </ToolPage>
  );
}
