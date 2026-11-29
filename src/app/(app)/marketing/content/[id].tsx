import { useLocalSearchParams } from "expo-router";
import { ContentDetailScreen } from "@/features/marketing";

export default function MarketingContentDetailRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <ContentDetailScreen contentId={id ?? ""} />;
}
