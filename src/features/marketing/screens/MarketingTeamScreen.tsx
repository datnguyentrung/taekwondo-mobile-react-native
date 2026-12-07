import { useCallback, useEffect, useState } from "react";
import { StyleSheet } from "react-native";
import { Setting, Tuning } from "reicon-react-native";
import { useRouter, type Href } from "expo-router";

import { DefaultHeaderActions } from "@/routes/navigation/components/DefaultHeaderActions";
import { HeaderActionButton } from "@/routes/navigation/components/HeaderActionButton";
import StackScreenLayout from "@/routes/navigation/layouts/StackScreenLayout";
import { useMarketingStore } from "../store/marketing.store";
import { TeamTab } from "./TeamTab";

export function MarketingTeamScreen() {
  const router = useRouter();
  const [filterSheetOpen, setFilterSheetOpen] = useState(false);

  const isLoading = useMarketingStore((s) => s.isLoading);
  const fetchStaff = useMarketingStore((s) => s.fetchStaff);
  const fetchGroups = useMarketingStore((s) => s.fetchGroups);

  const handleRefresh = useCallback(
    () => Promise.all([fetchStaff(), fetchGroups()]).then(() => undefined),
    [fetchGroups, fetchStaff],
  );

  useEffect(() => {
    void handleRefresh();
  }, [handleRefresh]);

  return (
    <StackScreenLayout
      title="Đội ngũ"
      refreshing={isLoading}
      onRefresh={handleRefresh}
      rightActions={[
        <HeaderActionButton key="filter" icon={<Tuning />} label="Bộ lọc" onPress={() => setFilterSheetOpen(true)} />,
        <HeaderActionButton key="settings" icon={<Setting />} label="Cài đặt Marketing" onPress={() => router.push("/marketing/settings" as Href)} />,
        <DefaultHeaderActions key="default-header-actions" />,
      ]}
      contentContainerStyle={styles.scrollContent}
    >
      <TeamTab
        filterSheetOpen={filterSheetOpen}
        onCloseFilterSheet={() => setFilterSheetOpen(false)}
      />
    </StackScreenLayout>
  );
}

const styles = StyleSheet.create({
  scrollContent: { paddingTop: 12, paddingHorizontal: 16, paddingBottom: 32 },
});
