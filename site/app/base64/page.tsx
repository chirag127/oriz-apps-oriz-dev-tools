import { devToolMetadata, ToolPage } from '@/components/shell/ToolPage';
import Base64Tool from '@/components/tools/Base64Tool';

export const metadata = devToolMetadata('base64');

export default function Base64Page() {
  return (
    <ToolPage slug="base64">
      <Base64Tool />
    </ToolPage>
  );
}
