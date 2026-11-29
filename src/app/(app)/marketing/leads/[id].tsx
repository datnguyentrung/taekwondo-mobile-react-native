import { useLocalSearchParams } from "expo-router";
import { LeadDetailScreen } from "@/features/marketing";

export default function MarketingLeadDetailRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <LeadDetailScreen leadId={id ?? ""} />;
}
