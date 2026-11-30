import { useCallback, useEffect, useState } from "react";
import { StyleSheet } from "react-native";
import { Setting, Tuning } from "reicon-react-native";
import { useRouter, type Href } from "expo-router";

import { DefaultHeaderActions } from "@/routes/navigation/components/DefaultHeaderActions";
import { HeaderActionButton } from "@/routes/navigation/components/HeaderActionButton";
import StackScreenLayout from "@/routes/navigation/layouts/StackScreenLayout";
import type { LeadSource, LeadStatus, MarketingTabKey } from "../domain/marketing.types";
import { useMarketingStore } from "../store/marketing.store";
import { OverviewTab } from "./OverviewTab";

const TAB_ROUTE_MAP: Record<MarketingTabKey, string> = {
  overview: "/marketing",
  enrollment: "/marketing/enrollment",
  content: "/marketing/content",
  team: "/marketing/team",
};

export function MarketingOverviewScreen() {
  const router = useRouter();
  const [filterSheetOpen, setFilterSheetOpen] = useState(false);

  const isLoading = useMarketingStore((s) => s.isLoading);
  const fetchOverview = useMarketingStore((s) => s.fetchOverview);
  const fetchContents = useMarketingStore((s) => s.fetchContents);
  const fetchStaff = useMarketingStore((s) => s.fetchStaff);
  const fetchLeads = useMarketingStore((s) => s.fetchLeads);

  const handleRefresh = useCallback(async () => {
    await Promise.all([fetchOverview(), fetchContents(), fetchStaff(), fetchLeads()]);
  }, [fetchOverview, fetchContents, fetchStaff, fetchLeads]);

  useEffect(() => {
    void handleRefresh();
  }, [handleRefresh]);

  const handleSwitchTab = useCallback(
    (tab: MarketingTabKey) => {
      if (tab === "overview") return;
      router.push(TAB_ROUTE_MAP[tab] as Href);
    },
    [router],
  );

  const handleNavigateEnrollmentWithFilter = useCallback(
    (opts: { status?: LeadStatus; source?: LeadSource }) => {
      router.push({
        pathname: "/marketing/enrollment",
        params: {
          ...(opts.status ? { status: opts.status } : {}),
          ...(opts.source ? { source: opts.source } : {}),
        },
      } as Href);
    },
    [router],
  );

  return (
    <StackScreenLayout
      title="Marketing"
      refreshing={isLoading}
      onRefresh={handleRefresh}
      rightActions={[
        <HeaderActionButton key="filter" icon={<Tuning />} label="Bộ lọc" onPress={() => setFilterSheetOpen(true)} />,
        <HeaderActionButton key="settings" icon={<Setting />} label="Cài đặt Marketing" onPress={() => router.push("/marketing/settings" as Href)} />,
        <DefaultHeaderActions key="default-header-actions" />,
      ]}
      contentContainerStyle={styles.scrollContent}
    >
      <OverviewTab
        filterSheetOpen={filterSheetOpen}
        onCloseFilterSheet={() => setFilterSheetOpen(false)}
        onSwitchTab={handleSwitchTab}
        onNavigateEnrollmentWithFilter={handleNavigateEnrollmentWithFilter}
      />
    </StackScreenLayout>
  );
}

const styles = StyleSheet.create({
  scrollContent: { paddingTop: 16, paddingHorizontal: 20, paddingBottom: 32 },
});
