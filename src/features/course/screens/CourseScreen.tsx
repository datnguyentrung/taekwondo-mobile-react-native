import { useNetworkState } from "expo-network";
import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useMemo, useRef, useState } from "react";
import {
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  View,
} from "react-native";
import { Plus, Tuning } from "reicon-react-native";

import { useAuthSession } from "@/features/authentication";
import { Permission, useCan } from "@/features/authorization";
import type { CoursePurchaseHistoryGroupResponse } from "@/features/course-purchase/api/course-purchase.dto";
import { usePersonCoursePurchaseHistory } from "@/features/course-purchase/queries/coursePurchaseQueries";
import type { CourseResponse } from "@/features/course/api/course.dto";
import { CourseCatalogSearchField } from "@/features/course/components/CourseCatalogSearchField";
import { CourseCreateSheet } from "@/features/course/components/CourseCreateSheet";
import {
  CourseCatalogListSkeleton,
  MyCoursePurchaseListSkeleton,
} from "@/features/course/components/CourseListSkeletons";
import { MyCoursePurchaseGroupCard } from "@/features/course/components/MyCoursePurchaseGroupCard";
import type { CourseCatalogTab } from "@/features/course/domain/course.types";
import { useCourseCatalog } from "@/features/course/queries/courseCatalogQueries";
import { COURSE_CATALOG_TABS } from "@/features/course/utils/courseCatalogViewModel";
import { CourseCatalogCard } from "@/features/student-commerce/components/StudentCommercePrimitives";
import { asHref } from "@/features/student-commerce/utils/studentCommerceUtils";
import { MOBILE_LIST_END_REACHED_THRESHOLD } from "@/infrastructure/query/infiniteList.config";
import { useShortListPrefetch } from "@/infrastructure/query/useShortListPrefetch";
import { DefaultHeaderActions } from "@/routes/navigation/components/DefaultHeaderActions";
import { HeaderActionButton } from "@/routes/navigation/components/HeaderActionButton";
import StackScreenLayout from "@/routes/navigation/layouts/StackScreenLayout";
import { useDebounce } from "@/shared/hooks/useDebounce";
import { BottomSheetWindow } from "@/shared/ui/BottomSheetWindow";
import { FloatingActionButton } from "@/shared/ui/FloatingActionButton";
import { InfiniteListFooter } from "@/shared/ui/InfiniteListFooter";
import {
  FilterSheetActions,
  MultiSelectFilterContent,
  type MultiSelectFilterGroup,
} from "@/shared/ui/MultiSelectFilterContent";
import { SegmentedControl } from "@/shared/ui/SegmentedControl";
import { ThemedText } from "@/shared/ui/ThemedText";
import { normalizeVietnameseSearch } from "@/shared/utils/string";
import { Colors, radii } from "@/theme";
import { useSafeAreaInsets } from "react-native-safe-area-context";

type ReadOnlyCourseMode = "explore" | "mine";

const READ_ONLY_TABS: readonly { value: ReadOnlyCourseMode; label: string }[] =
  [
    { value: "mine", label: "Khóa học của tôi" },
    { value: "explore", label: "Khám phá" },
  ];

const EXPLORE_DEFAULT_STATUSES: readonly CourseCatalogTab[] = [
  "registration",
  "active",
];

export function CourseCatalogScreen({
  initialTab = "active",
}: {
  initialTab?: CourseCatalogTab;
}) {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const network = useNetworkState();
  const isOnline =
    network.isConnected !== false && network.isInternetReachable !== false;
  const { activeContext } = useAuthSession();
  const canCreateCourse = useCan(Permission.COURSE_CREATE);
  const canUpdateCourse = useCan(Permission.COURSE_UPDATE);
  const canDeleteCourse = useCan(Permission.COURSE_DELETE);
  const isReadOnlyCourseUser =
    !canCreateCourse && !canUpdateCourse && !canDeleteCourse;

  const [readOnlyMode, setReadOnlyMode] = useState<ReadOnlyCourseMode>("mine");
  const isMyCoursesMode = isReadOnlyCourseUser && readOnlyMode === "mine";
  const defaultStatuses = useMemo<readonly CourseCatalogTab[]>(
    () => (isReadOnlyCourseUser ? EXPLORE_DEFAULT_STATUSES : [initialTab]),
    [initialTab, isReadOnlyCourseUser],
  );
  const [selectedStatuses, setSelectedStatuses] =
    useState<readonly CourseCatalogTab[]>(defaultStatuses);
  const [draftStatuses, setDraftStatuses] =
    useState<readonly CourseCatalogTab[]>(defaultStatuses);
  const [filterVisible, setFilterVisible] = useState(false);

  const [search, setSearch] = useState("");
  const [isCreateSheetVisible, setIsCreateSheetVisible] = useState(false);

  const debouncedSearch = useDebounce(search, 400);
  const activeStatuses =
    selectedStatuses.length > 0 ? selectedStatuses : defaultStatuses;

  const coursesQuery = useCourseCatalog(
    activeStatuses,
    debouncedSearch,
    !isMyCoursesMode,
  );
  const {
    courses,
    registerCreatedCourse,
    isStale: isCatalogStale,
    isFetching: isCatalogFetching,
    refetch: refetchCatalog,
  } = coursesQuery;

  const focusRef = useRef({
    isMyCoursesMode,
    isCatalogStale,
    isCatalogFetching,
    refetchCatalog,
  });
  focusRef.current = {
    isMyCoursesMode,
    isCatalogStale,
    isCatalogFetching,
    refetchCatalog,
  };

  useFocusEffect(
    useCallback(() => {
      const {
        isMyCoursesMode: myCourses,
        isCatalogStale: stale,
        isCatalogFetching: fetching,
        refetchCatalog: refetch,
      } = focusRef.current;
      if (!myCourses && stale && !fetching) {
        void refetch();
      }
    }, []),
  );

  const myPurchasesQuery = usePersonCoursePurchaseHistory(
    activeContext?.personId,
    isMyCoursesMode,
  );

  const filteredMyPurchaseGroups = useMemo(() => {
    const groups = myPurchasesQuery.data ?? [];
    const query = normalizeVietnameseSearch(search);
    if (!query) return groups;
    return groups.filter((group) => {
      const courseMatch = normalizeVietnameseSearch(group.course.name).includes(
        query,
      );
      const planMatch = group.purchases.some((p) =>
        normalizeVietnameseSearch(p.trainingPlanName).includes(query),
      );
      return courseMatch || planMatch;
    });
  }, [myPurchasesQuery.data, search]);

  const shortListPrefetch = useShortListPrefetch({
    identity: `${activeStatuses.join(",")}:${debouncedSearch}`,
    hasNextPage: Boolean(coursesQuery.hasNextPage),
    isFetchingNextPage: coursesQuery.isFetchingNextPage,
    loadNextPage: coursesQuery.loadNextPage,
  });

  const handleCreateSuccess = async (createdCourse: CourseResponse) => {
    await registerCreatedCourse(createdCourse);
    setIsCreateSheetVisible(false);
    router.push(asHref(`/courses/${createdCourse.courseId}`));
  };

  const availableFilterTabs = isReadOnlyCourseUser
    ? COURSE_CATALOG_TABS.filter((item) => item.value !== "ended")
    : COURSE_CATALOG_TABS;

  const appliedFilterCount = useMemo(() => {
    if (isMyCoursesMode) return 0;
    const isSameAsDefault =
      activeStatuses.length === defaultStatuses.length &&
      defaultStatuses.every((s) => activeStatuses.includes(s));
    return isSameAsDefault ? 0 : activeStatuses.length;
  }, [activeStatuses, defaultStatuses, isMyCoursesMode]);

  const filterGroups: MultiSelectFilterGroup[] = [
    {
      key: "status",
      title: "Trạng thái khóa học",
      options: availableFilterTabs.map((item) => ({
        value: item.value,
        label: item.label,
      })),
      selectedValues: [...draftStatuses],
      onToggle: (value) => {
        const statusValue = value as CourseCatalogTab;
        setDraftStatuses((current) =>
          current.includes(statusValue)
            ? current.filter((item) => item !== statusValue)
            : [...current, statusValue],
        );
      },
      onSelectAll: () =>
        setDraftStatuses(availableFilterTabs.map((item) => item.value)),
      onClear: () => setDraftStatuses([]),
    },
  ];

  const openFilter = () => {
    setDraftStatuses(activeStatuses);
    setFilterVisible(true);
  };

  const primarySearchTab = activeStatuses[0] ?? "active";

  const activeHasData = isMyCoursesMode
    ? myPurchasesQuery.hasData
    : coursesQuery.hasData;
  const activeIsInitialLoading = isMyCoursesMode
    ? myPurchasesQuery.isInitialLoading
    : coursesQuery.isInitialLoading;
  const activeIsBackgroundFetching = isMyCoursesMode
    ? myPurchasesQuery.isBackgroundFetching
    : coursesQuery.isBackgroundFetching;
  const activeIsError = isMyCoursesMode
    ? myPurchasesQuery.isError
    : coursesQuery.isError;
  const handleActiveRetry = () => {
    if (isMyCoursesMode) {
      void myPurchasesQuery.refetch();
      return;
    }
    void coursesQuery.refetch();
  };

  const statusBanner = !activeIsInitialLoading ? (
    !isOnline && activeHasData ? (
      <View style={styles.statusBanner}>
        <ThemedText type="bodySmall" style={styles.statusBannerText}>
          Đang ngoại tuyến — hiển thị dữ liệu đã lưu
        </ThemedText>
      </View>
    ) : isOnline && activeIsError && activeHasData ? (
      <View style={[styles.statusBanner, styles.errorBanner]}>
        <ThemedText type="bodySmall" style={styles.errorBannerText}>
          Không thể cập nhật dữ liệu mới.
        </ThemedText>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Thử tải lại dữ liệu"
          onPress={handleActiveRetry}
          style={styles.bannerRetryButton}
        >
          <ThemedText type="featureLabel" style={styles.bannerRetryText}>
            Thử lại
          </ThemedText>
        </Pressable>
      </View>
    ) : isOnline && activeIsBackgroundFetching ? (
      <View style={styles.statusBanner}>
        <ThemedText type="bodySmall" style={styles.statusBannerText}>
          Đang đồng bộ dữ liệu mới...
        </ThemedText>
      </View>
    ) : null
  ) : null;

  const listHeader = (
    <View style={styles.headerContainer}>
      {isReadOnlyCourseUser ? (
        <SegmentedControl<ReadOnlyCourseMode>
          value={readOnlyMode}
          options={READ_ONLY_TABS}
          onChange={setReadOnlyMode}
        />
      ) : null}
      <CourseCatalogSearchField
        tab={primarySearchTab}
        value={search}
        onChangeText={setSearch}
        onCreatePress={
          canCreateCourse ? () => setIsCreateSheetVisible(true) : undefined
        }
      />
      {statusBanner}
    </View>
  );

  return (
    <>
      <StackScreenLayout
        title="Khóa học"
        floatingContent={
          isMyCoursesMode && activeContext?.personCode ? (
            <FloatingActionButton
              icon={<Plus />}
              accessibilityLabel="Đăng ký gói học"
              testID="my-courses-register-button"
              style={{ bottom: Math.max(insets.bottom, 16) + 16 }}
              onPress={() =>
                router.push(
                  asHref(
                    `/students/${encodeURIComponent(activeContext.personCode!)}/course-registration`,
                  ),
                )
              }
            />
          ) : undefined
        }
        scrollEnabled={false}
        refreshEnabled={false}
        rightActions={
          <>
            {!isMyCoursesMode ? (
              <HeaderActionButton
                icon={<Tuning />}
                label="Lọc khóa học"
                badge={appliedFilterCount || undefined}
                onPress={openFilter}
                testID="courses-filter-button"
              />
            ) : null}
            <DefaultHeaderActions />
          </>
        }
      >
        {isMyCoursesMode ? (
          <FlatList<CoursePurchaseHistoryGroupResponse>
            data={filteredMyPurchaseGroups}
            keyExtractor={(group) => group.course.courseId}
            renderItem={({ item }) => (
              <MyCoursePurchaseGroupCard
                group={item}
                onPressCourse={(courseId) =>
                  router.push(asHref(`/courses/${courseId}`))
                }
                onPressPurchase={(purchase, courseId) => {
                  if (purchase.studentEnrollmentId) {
                    router.push(
                      asHref(
                        `/account/courses/${purchase.studentEnrollmentId}`,
                      ),
                    );
                    return;
                  }
                  router.push(asHref(`/courses/${courseId}`));
                }}
              />
            )}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            refreshControl={
              <RefreshControl
                refreshing={
                  myPurchasesQuery.isRefetching &&
                  !myPurchasesQuery.isInitialLoading
                }
                onRefresh={() => void myPurchasesQuery.refetch()}
                tintColor={Colors.light.primary}
              />
            }
            contentContainerStyle={[
              styles.list,
              { paddingBottom: 100 + insets.bottom },
            ]}
            ListHeaderComponent={listHeader}
            ListEmptyComponent={
              myPurchasesQuery.isInitialLoading ? (
                <MyCoursePurchaseListSkeleton />
              ) : !isOnline && !myPurchasesQuery.hasData ? (
                <View style={styles.stateContainer}>
                  <ThemedText type="bodySmall" style={styles.stateText}>
                    Không có kết nối mạng. Vui lòng kiểm tra và thử lại.
                  </ThemedText>
                  <Pressable
                    accessibilityRole="button"
                    onPress={handleActiveRetry}
                    style={styles.retryButton}
                  >
                    <ThemedText type="action" style={styles.retryText}>
                      Thử lại
                    </ThemedText>
                  </Pressable>
                </View>
              ) : myPurchasesQuery.isError && !myPurchasesQuery.hasData ? (
                <View style={styles.stateContainer}>
                  <ThemedText type="bodySmall" style={styles.stateText}>
                    Không thể tải khóa học của tôi.
                  </ThemedText>
                  <Pressable
                    accessibilityRole="button"
                    onPress={handleActiveRetry}
                    style={styles.retryButton}
                  >
                    <ThemedText type="action" style={styles.retryText}>
                      Thử lại
                    </ThemedText>
                  </Pressable>
                </View>
              ) : (
                <View style={styles.stateContainer}>
                  <ThemedText type="bodySmall" style={styles.stateText}>
                    {activeContext?.personId
                      ? "Bạn chưa có khóa học đã mua nào."
                      : "Chưa chọn hồ sơ học viên để xem khóa học của tôi."}
                  </ThemedText>
                </View>
              )
            }
          />
        ) : (
          <FlatList
            data={courses}
            keyExtractor={(course) => course.courseId}
            renderItem={({ item }) => (
              <CourseCatalogCard
                course={item}
                onPress={() => router.push(asHref(`/courses/${item.courseId}`))}
              />
            )}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            onLayout={shortListPrefetch.onLayout}
            onContentSizeChange={shortListPrefetch.onContentSizeChange}
            onEndReached={() => void coursesQuery.loadNextPage()}
            onEndReachedThreshold={MOBILE_LIST_END_REACHED_THRESHOLD}
            refreshControl={
              <RefreshControl
                refreshing={coursesQuery.isRefreshing}
                onRefresh={() => void coursesQuery.refreshFirstPage()}
                tintColor={Colors.light.primary}
              />
            }
            contentContainerStyle={styles.list}
            ListHeaderComponent={listHeader}
            ListEmptyComponent={
              coursesQuery.isInitialLoading ? (
                <CourseCatalogListSkeleton />
              ) : !isOnline && !coursesQuery.hasData ? (
                <View style={styles.stateContainer}>
                  <ThemedText type="bodySmall" style={styles.stateText}>
                    Không có kết nối mạng. Vui lòng kiểm tra và thử lại.
                  </ThemedText>
                  <Pressable
                    accessibilityRole="button"
                    onPress={handleActiveRetry}
                    style={styles.retryButton}
                  >
                    <ThemedText type="action" style={styles.retryText}>
                      Thử lại
                    </ThemedText>
                  </Pressable>
                </View>
              ) : coursesQuery.isError && !coursesQuery.hasData ? (
                <View style={styles.stateContainer}>
                  <ThemedText type="bodySmall" style={styles.stateText}>
                    Không thể tải danh sách khóa học.
                  </ThemedText>
                  <Pressable
                    accessibilityRole="button"
                    onPress={handleActiveRetry}
                    style={styles.retryButton}
                  >
                    <ThemedText type="action" style={styles.retryText}>
                      Thử lại
                    </ThemedText>
                  </Pressable>
                </View>
              ) : (
                <View style={styles.stateContainer}>
                  <ThemedText type="bodySmall" style={styles.stateText}>
                    Không có khóa học phù hợp.
                  </ThemedText>
                </View>
              )
            }
            ListFooterComponent={
              <InfiniteListFooter
                hasItems={courses.length > 0}
                isLoading={coursesQuery.isFetchingNextPage}
                isError={coursesQuery.isLoadMoreError}
                onRetry={() => void coursesQuery.retryNextPage()}
              />
            }
          />
        )}
      </StackScreenLayout>

      <BottomSheetWindow
        visible={filterVisible}
        title="Lọc khóa học"
        accessibilityLabel="Lọc danh sách khóa học"
        backdropAccessibilityLabel="Đóng lọc khóa học"
        onClose={() => setFilterVisible(false)}
        footer={
          <FilterSheetActions
            canApply={draftStatuses.length > 0}
            onReset={() => setDraftStatuses(defaultStatuses)}
            onApply={() => {
              setSelectedStatuses(
                draftStatuses.length > 0 ? draftStatuses : defaultStatuses,
              );
              setFilterVisible(false);
            }}
          />
        }
      >
        <MultiSelectFilterContent groups={filterGroups} />
      </BottomSheetWindow>

      <CourseCreateSheet
        visible={isCreateSheetVisible}
        onClose={() => setIsCreateSheetVisible(false)}
        onSuccess={handleCreateSuccess}
      />
    </>
  );
}

const styles = StyleSheet.create({
  list: {
    paddingTop: 12,
    paddingHorizontal: 16,
    paddingBottom: 32,
    gap: 16,
  },
  headerContainer: {
    gap: 16,
  },
  statusBanner: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: radii.md,
    backgroundColor: Colors.light.backgroundSelected,
  },
  statusBannerText: {
    flex: 1,
    color: Colors.light.textSecondary,
  },
  errorBanner: {
    backgroundColor: Colors.light.errorSoft,
  },
  errorBannerText: {
    flex: 1,
    color: Colors.light.error,
  },
  bannerRetryButton: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radii.pill,
    backgroundColor: Colors.light.surface,
  },
  bannerRetryText: {
    color: Colors.light.primary,
  },
  stateContainer: {
    paddingVertical: 48,
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
  },
  stateText: {
    color: Colors.light.textSecondary,
    textAlign: "center",
  },
  retryButton: {
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: radii.pill,
    backgroundColor: Colors.light.primary,
  },
  retryText: {
    color: Colors.light.surface,
  },
});
