import { useLocalSearchParams } from "expo-router";
import { SocialAccountDetailScreen } from "@/features/marketing/screens/SocialAccountDetailScreen";

export default function SocialAccountDetailRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <SocialAccountDetailScreen socialAccountId={id ?? ""} />;
}
