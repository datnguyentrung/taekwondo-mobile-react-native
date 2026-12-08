import { useLocalSearchParams } from "expo-router";
import { CreateMarketingStaffScreen } from "@/features/marketing/screens/CreateMarketingStaffScreen";

export default function CreateMarketingStaffRoute() {
  const { defaultGroupId, lockGroup } = useLocalSearchParams<{
    defaultGroupId?: string;
    lockGroup?: string;
  }>();
  return (
    <CreateMarketingStaffScreen
      defaultGroupId={defaultGroupId}
      lockGroup={lockGroup === "true" || lockGroup === "1"}
    />
  );
}
