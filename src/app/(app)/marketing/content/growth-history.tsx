import { useLocalSearchParams } from "expo-router";

import { Permission } from "@/features/authorization";
import { ContentGrowthHistoryScreen } from "@/features/marketing/screens/ContentGrowthHistoryScreen";
import { RequirePermission } from "@/routes/navigation/RequirePermission";

export default function ContentGrowthHistoryRoute() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  return (
    <RequirePermission permission={Permission.MARKETING_CONTENT_READ}>
      <ContentGrowthHistoryScreen contentId={String(id ?? "")} />
    </RequirePermission>
  );
}
