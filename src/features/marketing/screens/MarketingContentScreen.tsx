import { useEffect, useState } from "react";
import { StyleSheet } from "react-native";
import { Setting, Tuning } from "reicon-react-native";
import { useRouter, type Href } from "expo-router";

import { DefaultHeaderActions } from "@/routes/navigation/components/DefaultHeaderActions";
import { HeaderActionButton } from "@/routes/navigation/components/HeaderActionButton";
import StackScreenLayout from "@/routes/navigation/layouts/StackScreenLayout";
import { useMarketingStore } from "../store/marketing.store";
import { ContentTab } from "./ContentTab";

export function MarketingContentScreen() {
  const router = useRouter();
  const [filterSheetOpen, setFilterSheetOpen] = useState(false);

  const isLoading = useMarketingStore((s) => s.isLoading);
  const fetchContents = useMarketingStore((s) => s.fetchContents);

  useEffect(() => {
    void fetchContents();
  }, [fetchContents]);

  return (
    <StackScreenLayout
      title="Nội dung"
      refreshing={isLoading}
      onRefresh={fetchContents}
      rightActions={[
        <HeaderActionButton key="filter" icon={<Tuning />} label="Bộ lọc" onPress={() => setFilterSheetOpen(true)} />,
        <HeaderActionButton key="settings" icon={<Setting />} label="Cài đặt Marketing" onPress={() => router.push("/marketing/settings" as Href)} />,
        <DefaultHeaderActions key="default-header-actions" />,
      ]}
      contentContainerStyle={styles.scrollContent}
    >
      <ContentTab
        filterSheetOpen={filterSheetOpen}
        onCloseFilterSheet={() => setFilterSheetOpen(false)}
      />
    </StackScreenLayout>
  );
}

const styles = StyleSheet.create({
  scrollContent: { paddingTop: 16, paddingHorizontal: 20, paddingBottom: 32 },
});
