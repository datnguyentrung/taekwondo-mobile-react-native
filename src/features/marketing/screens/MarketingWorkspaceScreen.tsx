import { useCallback, useState } from "react";
import { StyleSheet } from "react-native";
import { Setting, Tuning } from "reicon-react-native";
import { useRouter, type Href } from "expo-router";

import { DefaultHeaderActions } from "@/routes/navigation/components/DefaultHeaderActions";
import { HeaderActionButton } from "@/routes/navigation/components/HeaderActionButton";
import StackScreenLayout from "@/routes/navigation/layouts/StackScreenLayout";
import { MARKETING_TABS } from "../constants/marketing.constants";
import type {
  LeadSource,
  LeadStatus,
  MarketingTabKey,
} from "../domain/marketing.types";
import { ContentTab } from "./ContentTab";
import { EnrollmentTab } from "./EnrollmentTab";
import { OverviewTab } from "./OverviewTab";
import { TeamTab } from "./TeamTab";

export function MarketingWorkspaceScreen({
  initialTab = "overview",
}: {
  initialTab?: MarketingTabKey;
}) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<MarketingTabKey>(initialTab);
  const [filterSheetOpen, setFilterSheetOpen] = useState(false);
  const [leadStatusFilter, setLeadStatusFilter] = useState<LeadStatus | undefined>(
    undefined,
  );
  const [leadSourceFilter, setLeadSourceFilter] = useState<LeadSource | undefined>(
    undefined,
  );

  const currentTabConfig =
    MARKETING_TABS.find((t) => t.key === activeTab) ?? MARKETING_TABS[0];

  const handleNavigateEnrollmentWithFilter = useCallback(
    (opts: { status?: LeadStatus; source?: LeadSource }) => {
      setLeadStatusFilter(opts.status);
      setLeadSourceFilter(opts.source);
      setActiveTab("enrollment");
    },
    [],
  );

  const headerActions = [
    <HeaderActionButton
      key="filter"
      icon={<Tuning />}
      label="Bộ lọc"
      onPress={() => setFilterSheetOpen(true)}
    />,
    <HeaderActionButton
      key="settings"
      icon={<Setting />}
      label="Cài đặt Marketing"
      onPress={() => router.push("/marketing/settings" as Href)}
    />,
    <DefaultHeaderActions key="default-header-actions" />,
  ];

  return (
    <StackScreenLayout
      title={currentTabConfig.title}
      rightActions={headerActions}
      contentContainerStyle={styles.scrollContent}
    >
      {activeTab === "overview" ? (
        <OverviewTab
          filterSheetOpen={filterSheetOpen}
          onCloseFilterSheet={() => setFilterSheetOpen(false)}
          onSwitchTab={setActiveTab}
          onNavigateEnrollmentWithFilter={handleNavigateEnrollmentWithFilter}
        />
      ) : null}
      {activeTab === "enrollment" ? (
        <EnrollmentTab
          filterSheetOpen={filterSheetOpen}
          onCloseFilterSheet={() => setFilterSheetOpen(false)}
          initialStatusFilter={leadStatusFilter}
          initialSourceFilter={leadSourceFilter}
          onClearExternalFilters={() => {
            setLeadStatusFilter(undefined);
            setLeadSourceFilter(undefined);
          }}
        />
      ) : null}
      {activeTab === "content" ? (
        <ContentTab
          filterSheetOpen={filterSheetOpen}
          onCloseFilterSheet={() => setFilterSheetOpen(false)}
        />
      ) : null}
      {activeTab === "team" ? (
        <TeamTab
          filterSheetOpen={filterSheetOpen}
          onCloseFilterSheet={() => setFilterSheetOpen(false)}
        />
      ) : null}
    </StackScreenLayout>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    paddingTop: 16,
    paddingHorizontal: 20,
    paddingBottom: 32,
  },
});
