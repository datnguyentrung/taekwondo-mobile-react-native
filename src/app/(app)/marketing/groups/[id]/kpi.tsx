import { useLocalSearchParams } from "expo-router";
import { MarketingGroupKpiScreen } from "@/features/marketing/screens/MarketingGroupKpiScreen";

export default function MarketingGroupKpiRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <MarketingGroupKpiScreen groupId={id ?? ""} />;
}
