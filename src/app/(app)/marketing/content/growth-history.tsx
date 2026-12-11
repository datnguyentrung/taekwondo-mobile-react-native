import { useLocalSearchParams } from "expo-router";
import { ContentGrowthHistoryScreen } from "@/features/marketing/screens/ContentGrowthHistoryScreen";

export default function ContentGrowthHistoryRoute() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  return <ContentGrowthHistoryScreen contentId={String(id ?? "")} />;
}
