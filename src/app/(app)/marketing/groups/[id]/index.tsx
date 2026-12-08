import { useLocalSearchParams } from "expo-router";
import { MarketingGroupDetailScreen } from "@/features/marketing/screens/MarketingGroupDetailScreen";

export default function MarketingGroupDetailRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <MarketingGroupDetailScreen groupId={id ?? ""} />;
}
