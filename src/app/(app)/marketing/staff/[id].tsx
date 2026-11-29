import { useLocalSearchParams } from "expo-router";
import { StaffDetailScreen } from "@/features/marketing";

export default function MarketingStaffDetailRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <StaffDetailScreen staffId={id ?? ""} />;
}
