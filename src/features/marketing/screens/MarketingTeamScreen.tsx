import { useEffect, useState } from "react";
import { StyleSheet } from "react-native";
import { Setting, Tuning } from "reicon-react-native";
import { useRouter, type Href } from "expo-router";

import { Permission, useCan } from "@/features/authorization";
import { DefaultHeaderActions } from "@/routes/navigation/components/DefaultHeaderActions";
import { HeaderActionButton } from "@/routes/navigation/components/HeaderActionButton";
import StackScreenLayout from "@/routes/navigation/layouts/StackScreenLayout";
import { useMarketingStore } from "../store/marketing.store";
import { TeamTab } from "./TeamTab";
import { useStaffDirectory } from '../queries/staffAnalyticsQueries';
import type { StaffFilter } from '../domain/staffAnalytics';

export function MarketingTeamScreen() {
  const router = useRouter();
  const [filterSheetOpen, setFilterSheetOpen] = useState(false);
  const canReadTeam = useCan(Permission.MARKETING_TEAM_READ);

  const [filter, setFilter] = useState<StaffFilter>({ period: 'this_month' });
  const [segment, setSegment] = useState<'staff' | 'groups'>('staff');
  const directory = useStaffDirectory(filter);
  const isGroupsLoading = useMarketingStore(s => s.isGroupsLoading);
  const fetchGroups = useMarketingStore((s) => s.fetchGroups);

  const handleRefresh = async () => {
    if (segment === 'groups') {
      if (canReadTeam) await fetchGroups();
      return;
    }
    await Promise.all([directory.roster.refetch(), directory.performance.refetch(), directory.weekly.refetch()]);
  };

  useEffect(() => {
    if (canReadTeam) void fetchGroups();
  }, [canReadTeam, fetchGroups]);

  return (
    <StackScreenLayout
      title="Đội ngũ"
      refreshing={segment === 'groups' ? isGroupsLoading : directory.roster.isRefetching || directory.performance.isRefetching || directory.weekly.isRefetching}
      onRefresh={handleRefresh}
      rightActions={[
        <HeaderActionButton key="filter" icon={<Tuning />} label="Bộ lọc" onPress={() => setFilterSheetOpen(true)} />,
        <HeaderActionButton key="settings" icon={<Setting />} label="Cài đặt Marketing" onPress={() => router.push("/marketing/settings" as Href)} />,
        <DefaultHeaderActions key="default-header-actions" />,
      ]}
      contentContainerStyle={styles.scrollContent}
    >
      <TeamTab
        directory={directory} filter={filter} onFilterChange={setFilter}
        activeSegment={segment} onSegmentChange={setSegment}
        filterSheetOpen={filterSheetOpen}
        onCloseFilterSheet={() => setFilterSheetOpen(false)}
      />
    </StackScreenLayout>
  );
}

const styles = StyleSheet.create({
  scrollContent: { paddingTop: 12, paddingHorizontal: 16, paddingBottom: 32 },
});
