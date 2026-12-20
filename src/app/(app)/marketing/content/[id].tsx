import { useLocalSearchParams } from "expo-router";

import { Permission } from "@/features/authorization";
import { ContentDetailScreen } from "@/features/marketing";
import { RequirePermission } from "@/routes/navigation/RequirePermission";

export default function MarketingContentDetailRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return (
    <RequirePermission permission={Permission.MARKETING_CONTENT_READ}>
      <ContentDetailScreen contentId={id ?? ""} />
    </RequirePermission>
  );
}
