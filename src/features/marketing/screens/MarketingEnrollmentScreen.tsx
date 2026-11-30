import { useCallback, useEffect, useState } from "react";
import { StyleSheet } from "react-native";
import { Setting, Tuning } from "reicon-react-native";
import { useLocalSearchParams, useRouter, type Href } from "expo-router";

import { DefaultHeaderActions } from "@/routes/navigation/components/DefaultHeaderActions";
import { HeaderActionButton } from "@/routes/navigation/components/HeaderActionButton";
import StackScreenLayout from "@/routes/navigation/layouts/StackScreenLayout";
import type { LeadSource, LeadStatus } from "../domain/marketing.types";
import { useMarketingStore } from "../store/marketing.store";
import { EnrollmentTab } from "./EnrollmentTab";

export function MarketingEnrollmentScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ status?: LeadStatus; source?: LeadSource }>();
  const [filterSheetOpen, setFilterSheetOpen] = useState(false);
  const [leadStatusFilter, setLeadStatusFilter] = useState<LeadStatus | undefined>(params.status);
  const [leadSourceFilter, setLeadSourceFilter] = useState<LeadSource | undefined>(params.source);

  const isLoading = useMarketingStore((s) => s.isLoading);
  const fetchLeads = useMarketingStore((s) => s.fetchLeads);

  useEffect(() => {
    void fetchLeads();
  }, [fetchLeads]);

  const handleClearExternalFilters = useCallback(() => {
    setLeadStatusFilter(undefined);
    setLeadSourceFilter(undefined);
  }, []);

  return (
    <StackScreenLayout
      title="Tuyển sinh"
      refreshing={isLoading}
      onRefresh={fetchLeads}
      rightActions={[
        <HeaderActionButton key="filter" icon={<Tuning />} label="Bộ lọc" onPress={() => setFilterSheetOpen(true)} />,
        <HeaderActionButton key="settings" icon={<Setting />} label="Cài đặt Marketing" onPress={() => router.push("/marketing/settings" as Href)} />,
        <DefaultHeaderActions key="default-header-actions" />,
      ]}
      contentContainerStyle={styles.scrollContent}
    >
      <EnrollmentTab
        filterSheetOpen={filterSheetOpen}
        onCloseFilterSheet={() => setFilterSheetOpen(false)}
        initialStatusFilter={leadStatusFilter}
        initialSourceFilter={leadSourceFilter}
        onClearExternalFilters={handleClearExternalFilters}
      />
    </StackScreenLayout>
  );
}

const styles = StyleSheet.create({
  scrollContent: { paddingTop: 16, paddingHorizontal: 20, paddingBottom: 32 },
});
