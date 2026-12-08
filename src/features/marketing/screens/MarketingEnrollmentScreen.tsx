import { useState } from "react";
import { StyleSheet } from "react-native";
import { Setting, Tuning } from "reicon-react-native";
import { useLocalSearchParams, useRouter, type Href } from "expo-router";

import { DefaultHeaderActions } from "@/routes/navigation/components/DefaultHeaderActions";
import { HeaderActionButton } from "@/routes/navigation/components/HeaderActionButton";
import StackScreenLayout from "@/routes/navigation/layouts/StackScreenLayout";
import type { LeadSource, LeadStatus } from "../domain/marketing.types";
import { useEnrollmentAnalytics } from '../queries/enrollmentAnalyticsQueries';
import { initialEnrollmentSource, type EnrollmentFilter } from '../domain/enrollmentAnalytics';
import { EnrollmentTab } from "./EnrollmentTab";

export function MarketingEnrollmentScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ status?: LeadStatus; source?: LeadSource }>();
  const [filterSheetOpen, setFilterSheetOpen] = useState(false);
  const [filter, setFilter] = useState<EnrollmentFilter>({ period: 'this_month', acquisitionSource: initialEnrollmentSource(params.source) });
  const analytics = useEnrollmentAnalytics(filter);
  const refresh = async () => { await Promise.all([analytics.funnel.refetch(), analytics.sources.refetch(), analytics.actions.refetch()]); };

  return (
    <StackScreenLayout
      title="Tuyển sinh"
      refreshing={Object.values(analytics).some(query => query.isRefetching)}
      onRefresh={refresh}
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
        key={JSON.stringify(filter)}
        filter={filter}
        onFilterChange={setFilter}
        analytics={analytics}
        unsupportedTbotSource={params.source === 'tbot' && !filter.acquisitionSource}
      />
    </StackScreenLayout>
  );
}

const styles = StyleSheet.create({
  scrollContent: { paddingTop: 16, paddingHorizontal: 20, paddingBottom: 32 },
});
