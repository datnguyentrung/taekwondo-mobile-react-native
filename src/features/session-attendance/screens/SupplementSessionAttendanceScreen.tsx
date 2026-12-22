import { useEffect, useMemo, useState } from "react";
import { useRouter } from "expo-router";
import { Check, ChevronRight, Plus, User } from "reicon-react-native";
import { ActivityIndicator, Pressable, StyleSheet, TextInput, View } from "react-native";
import { SvgXml } from "react-native-svg";
import { AttendanceListSkeleton } from "../components/SessionAttendanceSkeletons";
import studentSearchSvg from "../../../../assets/icons/student-search.svg";

import type { TrialRegistrationStatus } from "@/contract/java-enums";
import { Permission, useCan } from "@/features/authorization";
import {
  formatToDateString,
  formatVietnameseDayHeader,
} from "@/features/class-session/domain/calendarDate";
import { useClassSessionCalendarQuery } from "@/features/class-session/hooks/useClassSessionCalendarQuery";
import { useClassSessionDetail } from "@/features/class-session/queries/classSessionQueries";
import {
  useCreateTrialRegistrationMutation,
  useLeadDetailQuery,
  useLeadsQuery,
} from "@/features/crm/queries/crm.queries";
import { usePeople } from "@/features/person";
import {
  AttendanceStatusLabel,
  AttendanceStatusValues,
  EvaluationStatusLabel,
  type AttendanceStatus,
  type EvaluationStatus,
} from "@/features/session-attendance/constants/session-attendance.constants";
import {
  buildSupplementSubmission,
  TrialStatusLabel,
  TrialStatusValues,
  type SupplementParticipantTarget,
} from "@/features/session-attendance/domain/supplementAttendanceAdapter";
import { useCreateSessionAttendance } from "@/features/session-attendance/hooks/useCreateSessionAttendance";
import { getApiErrorMessage } from "@/infrastructure/http/httpError";
import StackScreenLayout from "@/routes/navigation/layouts/StackScreenLayout";
import { useDebounce } from "@/shared/hooks/useDebounce";
import { AppIcon } from "@/shared/ui/AppIcon";
import {
  AdminPickerSheet,
  AdminSearchField,
} from "@/shared/ui/admin/AdministrationPrimitives";
import { BottomSheetWindow } from "@/shared/ui/BottomSheetWindow";
import { FloatingActionBar } from "@/shared/ui/FloatingActionBar";
import { SegmentedControl } from "@/shared/ui/SegmentedControl";
import { ThemedText } from "@/shared/ui/ThemedText";
import { useToast } from "@/shared/ui/Toast/ToastProvider";
import { Colors, effects, radii } from "@/theme";

type Picker = "session" | "person" | "attendance" | "evaluation" | null;
type ParticipantKind = "student" | "lead";

const evaluationStatuses: EvaluationStatus[] = ["PENDING", "GOOD", "AVERAGE", "WEAK"];

function formatSessionDateLabel(dateStr?: string): string {
  if (!dateStr) return "";
  const [year, month, day] = dateStr.split("-");
  return year && month && day ? `${day}/${month}/${year}` : dateStr;
}

function PeopleQueryBridge({
  params,
  onState,
}: {
  params: Parameters<typeof usePeople>[0];
  onState: (state: {
    data: ReturnType<typeof usePeople>["data"];
    isFetching: boolean;
  }) => void;
}) {
  const query = usePeople(params);
  useEffect(() => {
    onState({ data: query.data, isFetching: query.isFetching });
  }, [onState, query.data, query.isFetching]);
  return null;
}

function LeadsQueryBridge({
  params,
  onState,
}: {
  params: Parameters<typeof useLeadsQuery>[0];
  onState: (state: {
    data: ReturnType<typeof useLeadsQuery>["data"];
    isFetching: boolean;
  }) => void;
}) {
  const query = useLeadsQuery(params);
  useEffect(() => {
    onState({ data: query.data, isFetching: query.isFetching });
  }, [onState, query.data, query.isFetching]);
  return null;
}

export function SupplementSessionAttendanceScreen({
  classSessionId,
  initialLeadId,
  initialLeadName,
  initialParticipantKind,
  initialCourseName,
  initialSessionDate,
  initialStartTime,
  initialEndTime,
}: {
  classSessionId?: string;
  initialLeadId?: string;
  initialLeadName?: string;
  initialParticipantKind?: ParticipantKind;
  initialCourseName?: string;
  initialSessionDate?: string;
  initialStartTime?: string;
  initialEndTime?: string;
}) {
  const router = useRouter();
  const toast = useToast();
  const canReadPeople = useCan(Permission.PERSON_READ);
  const canReadLeads = useCan(Permission.LEAD_READ);
  const canCreateTrial = useCan(Permission.TRIAL_REGISTRATION_CREATE);

  const [participantKind, setParticipantKind] = useState<ParticipantKind>(
    initialLeadId || initialParticipantKind === "lead" ? "lead" : "student",
  );
  const [picker, setPicker] = useState<Picker>(null);
  const [selectedSessionId, setSelectedSessionId] = useState<string | undefined>(
    classSessionId,
  );
  const [selectedTarget, setSelectedTarget] =
    useState<SupplementParticipantTarget | null>(() =>
      initialLeadId
        ? {
            kind: "lead",
            leadId: initialLeadId,
            fullName: initialLeadName?.trim() || "Học viên ghi danh",
          }
        : null,
    );
  const [attendanceStatus, setAttendanceStatus] =
    useState<AttendanceStatus>("PRESENT");
  const [evaluationStatus, setEvaluationStatus] =
    useState<EvaluationStatus>("PENDING");
  const [trialStatus, setTrialStatus] =
    useState<TrialRegistrationStatus>("BOOKED");
  const [note, setNote] = useState("");
  const [personSearch, setPersonSearch] = useState("");
  const [sessionSearch, setSessionSearch] = useState("");
  const debouncedPersonSearch = useDebounce(personSearch, 350);

  const upcomingRange = useMemo(() => {
    const start = new Date();
    const end = new Date(start);
    end.setDate(end.getDate() + 30);
    return {
      fromDate: formatToDateString(start),
      toDate: formatToDateString(end),
    };
  }, []);

  const hasInitialSessionInfo = Boolean(
    initialCourseName && initialSessionDate && initialStartTime && initialEndTime,
  );
  const calendarSessionsQuery = useClassSessionCalendarQuery(
    upcomingRange,
    !classSessionId,
  );
  const sessionQuery = useClassSessionDetail(
    selectedSessionId,
    !hasInitialSessionInfo,
  );
  const leadDetailQuery = useLeadDetailQuery(initialLeadId ?? "");

  useEffect(() => {
    if (!initialLeadId || !leadDetailQuery.data) return;
    setSelectedTarget({
      kind: "lead",
      leadId: leadDetailQuery.data.leadId,
      fullName: leadDetailQuery.data.fullName,
      detail: leadDetailQuery.data.phoneNumber,
    });
  }, [initialLeadId, leadDetailQuery.data]);

  const [peopleQuery, setPeopleQuery] = useState<{
    data: ReturnType<typeof usePeople>["data"];
    isFetching: boolean;
  }>({ data: undefined, isFetching: false });
  const [leadsQuery, setLeadsQuery] = useState<{
    data: ReturnType<typeof useLeadsQuery>["data"];
    isFetching: boolean;
  }>({ data: undefined, isFetching: false });

  const peopleParams = useMemo(
    () => ({
      isStudent: true,
      search: debouncedPersonSearch.trim() || undefined,
      size: 200,
      sort: "fullName,asc",
    }),
    [debouncedPersonSearch],
  );
  const leadsParams = useMemo(
    () => ({
      search: debouncedPersonSearch.trim() || undefined,
      page: 0,
      size: 100,
    }),
    [debouncedPersonSearch],
  );

  const createAttendance = useCreateSessionAttendance();
  const createTrialRegistration = useCreateTrialRegistrationMutation();

  const hasPersonSearch = Boolean(debouncedPersonSearch.trim());
  const shouldFetchPeople =
    canReadPeople &&
    picker === "person" &&
    participantKind === "student" &&
    hasPersonSearch;
  const shouldFetchLeads =
    canReadLeads &&
    picker === "person" &&
    participantKind === "lead" &&
    hasPersonSearch;

  const people = useMemo(
    () => (hasPersonSearch ? (peopleQuery.data?.content ?? []) : []),
    [hasPersonSearch, peopleQuery.data],
  );
  const leads = useMemo(
    () => (hasPersonSearch ? (leadsQuery.data?.content ?? []) : []),
    [hasPersonSearch, leadsQuery.data],
  );
  const upcomingSessions = useMemo(
    () =>
      (calendarSessionsQuery.data ?? []).filter(
        (item) => item.status !== "CANCELLED",
      ),
    [calendarSessionsQuery.data],
  );
  const filteredSessions = useMemo(() => {
    const query = sessionSearch.trim().toLowerCase();
    if (!query) return upcomingSessions;
    return upcomingSessions.filter(
      (item) =>
        item.courseName.toLowerCase().includes(query) ||
        formatSessionDateLabel(item.sessionDate).includes(query),
    );
  }, [sessionSearch, upcomingSessions]);

  const groupedSessions = useMemo(() => {
    const map = new Map<string, typeof filteredSessions>();
    for (const item of filteredSessions) {
      const list = map.get(item.sessionDate);
      if (list) {
        list.push(item);
      } else {
        map.set(item.sessionDate, [item]);
      }
    }
    return Array.from(map.keys())
      .sort()
      .map((dateString) => ({
        dateString,
        headerLabel: formatVietnameseDayHeader(dateString),
        sessions: [...(map.get(dateString) ?? [])].sort((a, b) =>
          a.startTime.localeCompare(b.startTime),
        ),
      }));
  }, [filteredSessions]);

  const participantOptions = useMemo(() => {
    if (participantKind === "lead") {
      return leads.map((lead) => ({
        value: lead.leadId,
        label: lead.fullName,
        description: lead.phoneNumber || "Chưa có số điện thoại",
      }));
    }
    return people.map((person) => ({
      value: person.personId,
      label: person.fullName,
      description: person.personCode ?? "Chưa có mã học viên",
    }));
  }, [leads, participantKind, people]);

  const session = sessionQuery.data;
  const selectedCalendarSession = useMemo(
    () =>
      upcomingSessions.find(
        (item) => item.classSessionId === selectedSessionId,
      ) ?? null,
    [selectedSessionId, upcomingSessions],
  );
  const isLeadMode =
    selectedTarget?.kind === "lead" || participantKind === "lead";
  const isSubmitting =
    createAttendance.isPending || createTrialRegistration.isPending;

  const submit = async () => {
    if (!selectedSessionId || !selectedTarget) return;

    const submission = buildSupplementSubmission({
      classSessionId: selectedSessionId,
      target: selectedTarget,
      attendanceStatus,
      evaluationStatus,
      trialStatus,
      coachPersonId: selectedCalendarSession?.primaryCoach?.personId ?? null,
      note,
    });

    try {
      if (submission.endpoint === "trial-registration") {
        await createTrialRegistration.mutateAsync(submission.payload);
        toast.show({
          message: "Đã đăng ký lịch tập thử cho học viên ghi danh.",
          variant: "success",
        });
      } else {
        await createAttendance.mutateAsync(submission.payload);
        toast.show({ message: "Đã bổ sung điểm danh.", variant: "success" });
      }
      router.back();
    } catch (error) {
      toast.show({
        message: getApiErrorMessage(
          error,
          "Không thể bổ sung điểm danh. Vui lòng thử lại.",
        ),
        variant: "error",
      });
    }
  };

  const pickerTitle =
    picker === "session"
      ? "Chọn buổi học"
      : picker === "person"
        ? participantKind === "lead"
          ? "Chọn học viên ghi danh"
          : "Chọn học viên"
        : picker === "attendance"
          ? isLeadMode
            ? "Trạng thái tập thử"
            : "Trạng thái điểm danh"
          : "Trạng thái đánh giá";

  const sessionLabel = session
    ? session.course.name
    : initialCourseName
      ? initialCourseName
      : selectedCalendarSession
        ? selectedCalendarSession.courseName
        : classSessionId
          ? "Buổi học đang chọn"
          : "Chọn buổi học";
  const sessionDetail = session
    ? `${formatSessionDateLabel(session.sessionDate)} · ${session.startTime.slice(0, 5)} - ${session.endTime.slice(0, 5)}`
    : initialSessionDate && initialStartTime && initialEndTime
      ? `${formatSessionDateLabel(initialSessionDate)} · ${initialStartTime.slice(0, 5)} - ${initialEndTime.slice(0, 5)}`
      : selectedCalendarSession
        ? `${formatSessionDateLabel(selectedCalendarSession.sessionDate)} · ${selectedCalendarSession.startTime.slice(0, 5)} - ${selectedCalendarSession.endTime.slice(0, 5)}`
        : classSessionId
          ? "Đang tải thông tin buổi học..."
          : undefined;

  return (
    <>
      {shouldFetchPeople ? (
        <PeopleQueryBridge params={peopleParams} onState={setPeopleQuery} />
      ) : null}
      {shouldFetchLeads ? (
        <LeadsQueryBridge params={leadsParams} onState={setLeadsQuery} />
      ) : null}
      <StackScreenLayout
      title="Bổ sung điểm danh"
      refreshEnabled={false}
      floatingContent={
        <FloatingActionBar
          actions={[
            {
              label: isLeadMode ? "Lưu lịch tập thử" : "Bổ sung điểm danh",
              requiresNetwork: true,
              variant: "primary",
              disabled: !selectedSessionId || !selectedTarget,
              loading: isSubmitting,
              onPress: submit,
              accessibilityLabel: "Lưu bổ sung điểm danh",
              icon: <AppIcon icon={<Plus />} size={20} color={Colors.light.surface} />,
            },
          ]}
        />
      }
    >
      <View style={styles.content}>
        <View style={styles.introCard}>
          <View style={styles.introIcon}>
            <AppIcon icon={<User />} size={24} color={Colors.light.primary} />
          </View>
          <View style={styles.introCopy}>
            <ThemedText type="title" style={styles.title}>
              {isLeadMode ? "Đăng ký tập thử" : "Bổ sung điểm danh"}
            </ThemedText>
            <ThemedText type="bodySmall" style={styles.description}>
              {isLeadMode
                ? "Ghi nhận học viên ghi danh tham gia tập thử ở buổi học đã chọn."
                : "Ghi nhận thêm một học viên cho đúng buổi học hiện tại."}
            </ThemedText>
          </View>
        </View>

        {classSessionId ? (
          <View style={styles.fieldGroup}>
            <ThemedText type="subtitle" style={styles.fieldLabel}>
              Buổi học
            </ThemedText>
            <View style={styles.readonlyField}>
              <ThemedText type="body" style={styles.selectValue} numberOfLines={1}>
                {sessionLabel}
              </ThemedText>
              {sessionDetail ? (
                <ThemedText type="bodySmall" style={styles.personCode}>
                  {sessionDetail}
                </ThemedText>
              ) : null}
            </View>
          </View>
        ) : (
          <FieldSelect
            label="Buổi học"
            value={sessionLabel}
            detail={sessionDetail}
            placeholder={!selectedSessionId}
            onPress={() => setPicker("session")}
          />
        )}

        {!initialLeadId && canCreateTrial ? (
          <View style={styles.fieldGroup}>
            <ThemedText type="subtitle" style={styles.fieldLabel}>
              Loại học viên
            </ThemedText>
            <SegmentedControl
              options={[
                { value: "student", label: "Võ sinh" },
                { value: "lead", label: "Ghi danh (Tập thử)" },
              ]}
              value={participantKind}
              onChange={(next) => {
                const nextKind = next as ParticipantKind;
                setParticipantKind(nextKind);
                setSelectedTarget(null);
                setPersonSearch("");
              }}
            />
          </View>
        ) : null}

        {initialLeadId ? (
          <View style={styles.fieldGroup}>
            <ThemedText type="subtitle" style={styles.fieldLabel}>
              Học viên
            </ThemedText>
            <View style={styles.readonlyField}>
              <ThemedText type="body" style={styles.selectValue} numberOfLines={1}>
                {selectedTarget?.fullName ?? initialLeadName ?? "Học viên ghi danh"}
              </ThemedText>
              <ThemedText type="bodySmall" style={styles.personCode}>
                {selectedTarget?.detail
                  ? `${selectedTarget.detail} · Học viên ghi danh`
                  : "Học viên ghi danh"}
              </ThemedText>
            </View>
          </View>
        ) : (
          <FieldSelect
            label="Học viên"
            value={
              selectedTarget?.fullName ??
              (participantKind === "lead"
                ? "Chọn học viên ghi danh"
                : "Chọn học viên")
            }
            detail={selectedTarget?.detail}
            placeholder={!selectedTarget}
            onPress={() => setPicker("person")}
          />
        )}

        <FieldSelect
          label={isLeadMode ? "Trạng thái tập thử" : "Điểm danh"}
          value={
            isLeadMode
              ? TrialStatusLabel[trialStatus]
              : AttendanceStatusLabel[attendanceStatus]
          }
          onPress={() => setPicker("attendance")}
        />

        {!isLeadMode ? (
          <FieldSelect
            label="Đánh giá"
            value={EvaluationStatusLabel[evaluationStatus]}
            onPress={() => setPicker("evaluation")}
          />
        ) : null}

        <View style={styles.fieldGroup}>
          <ThemedText type="subtitle" style={styles.fieldLabel}>
            Ghi chú
          </ThemedText>
          <TextInput
            accessibilityLabel="Ghi chú điểm danh"
            value={note}
            onChangeText={setNote}
            placeholder="Nhập ghi chú (nếu có)"
            placeholderTextColor={Colors.light.textSecondary}
            multiline
            maxLength={500}
            style={styles.noteInput}
          />
        </View>

        <BottomSheetWindow
          visible={picker === "session"}
          title="Chọn buổi học"
          accessibilityLabel="Chọn buổi học"
          keyboardAware={false}
          onClose={() => {
            setSessionSearch("");
            setPicker(null);
          }}
        >
          <View style={styles.sessionSheetBody}>
            <AdminSearchField
              value={sessionSearch}
              onChangeText={setSessionSearch}
              placeholder="Tìm tên lớp hoặc ngày học..."
            />

            {calendarSessionsQuery.isFetching && groupedSessions.length === 0 ? (
              <AttendanceListSkeleton count={3} />
            ) : groupedSessions.length === 0 ? (
              <View style={styles.sessionSheetState}>
                <ThemedText type="bodySmall" style={styles.personCode}>
                  Không tìm thấy buổi học phù hợp.
                </ThemedText>
              </View>
            ) : (
              <View style={styles.sessionGroupList}>
                {groupedSessions.map((group) => (
                  <View key={group.dateString} style={styles.sessionGroup}>
                    <ThemedText
                      type="subtitle"
                      style={styles.sessionGroupHeader}
                    >
                      {group.headerLabel}
                    </ThemedText>
                    <View style={styles.sessionGroupItems}>
                      {group.sessions.map((item) => {
                        const selected = selectedSessionId === item.classSessionId;
                        return (
                          <Pressable
                            key={item.classSessionId}
                            accessibilityRole="button"
                            accessibilityState={{ selected }}
                            onPress={() => {
                              setSelectedSessionId(item.classSessionId);
                              setSessionSearch("");
                              setPicker(null);
                            }}
                            style={({ pressed }) => [
                              styles.sessionOption,
                              selected && styles.personOptionSelected,
                              pressed && styles.pressed,
                            ]}
                          >
                            <View style={styles.selectTextWrap}>
                              <ThemedText
                                type="body"
                                numberOfLines={1}
                                style={styles.selectValue}
                              >
                                {item.courseName}
                              </ThemedText>
                              <ThemedText
                                type="bodySmall"
                                style={styles.personCode}
                              >
                                {item.startTime.slice(0, 5)} -{" "}
                                {item.endTime.slice(0, 5)}
                              </ThemedText>
                            </View>
                            {selected ? (
                              <AppIcon
                                icon={<Check />}
                                size={18}
                                color={Colors.light.primary}
                              />
                            ) : null}
                          </Pressable>
                        );
                      })}
                    </View>
                  </View>
                ))}
              </View>
            )}
          </View>
        </BottomSheetWindow>

        <AdminPickerSheet
          visible={picker === "person"}
          title={
            participantKind === "lead"
              ? "Chọn học viên ghi danh"
              : "Chọn học viên"
          }
          options={participantOptions}
          selectedValue={
            selectedTarget?.kind === "lead"
              ? selectedTarget.leadId
              : selectedTarget?.personId
          }
          searchable
          searchAutoFocus
          searchPlaceholder={
            participantKind === "lead"
              ? "Tìm tên hoặc số điện thoại..."
              : "Tìm tên hoặc mã học viên..."
          }
          searchValue={personSearch}
          onSearchChange={setPersonSearch}
          loading={
            hasPersonSearch &&
            (participantKind === "lead"
              ? leadsQuery.isFetching
              : peopleQuery.isFetching)
          }
          emptyContent={
            !hasPersonSearch ? (
              <View style={styles.searchEmptyState}>
                <SvgXml xml={studentSearchSvg} width={140} height={140} />
                <ThemedText type="subtitle" style={styles.searchEmptyTitle}>
                  {participantKind === "lead"
                    ? "Tìm kiếm học viên ghi danh"
                    : "Tìm kiếm học viên"}
                </ThemedText>
                <ThemedText type="bodySmall" style={styles.searchEmptyDescription}>
                  {participantKind === "lead"
                    ? "Nhập tên hoặc số điện thoại vào ô tìm kiếm\nđể tìm và chọn học viên cần bổ sung."
                    : "Nhập tên hoặc mã học viên vào ô tìm kiếm\nđể tìm và chọn học viên cần bổ sung."}
                </ThemedText>
              </View>
            ) : undefined
          }
          onSelect={(valueId) => {
            if (participantKind === "lead") {
              const lead = leads.find((item) => item.leadId === valueId);
              if (lead) {
                setSelectedTarget({
                  kind: "lead",
                  leadId: lead.leadId,
                  fullName: lead.fullName,
                  detail: lead.phoneNumber,
                });
              }
              return;
            }
            const person = people.find((item) => item.personId === valueId);
            if (person) {
              setSelectedTarget({
                kind: "student",
                personId: person.personId,
                fullName: person.fullName,
                detail: person.personCode ?? "Chưa có mã học viên",
              });
            }
          }}
          onClose={() => {
            setPersonSearch("");
            setPicker(null);
          }}
        />

        <BottomSheetWindow
          visible={picker === "attendance" || picker === "evaluation"}
          title={pickerTitle}
          keyboardAware={false}
          accessibilityLabel={pickerTitle}
          onClose={() => setPicker(null)}
        >
          <View style={styles.optionList}>
            {picker === "attendance" && isLeadMode
              ? TrialStatusValues.map((status) => {
                  const selected = trialStatus === status;
                  return (
                    <Pressable
                      key={status}
                      accessibilityRole="button"
                      accessibilityState={{ selected }}
                      onPress={() => {
                        setTrialStatus(status);
                        setPicker(null);
                      }}
                      style={({ pressed }) => [
                        styles.statusOption,
                        selected ? styles.personOptionSelected : null,
                        pressed ? styles.pressed : null,
                      ]}
                    >
                      <ThemedText type="body" style={styles.selectValue}>
                        {TrialStatusLabel[status]}
                      </ThemedText>
                    </Pressable>
                  );
                })
              : (picker === "attendance"
                  ? AttendanceStatusValues
                  : evaluationStatuses
                ).map((status) => {
                  const selected =
                    picker === "attendance"
                      ? attendanceStatus === status
                      : evaluationStatus === status;
                  const label =
                    picker === "attendance"
                      ? AttendanceStatusLabel[status as AttendanceStatus]
                      : EvaluationStatusLabel[status as EvaluationStatus];
                  return (
                    <Pressable
                      key={status}
                      accessibilityRole="button"
                      accessibilityState={{ selected }}
                      onPress={() => {
                        if (picker === "attendance") {
                          setAttendanceStatus(status as AttendanceStatus);
                        } else {
                          setEvaluationStatus(status as EvaluationStatus);
                        }
                        setPicker(null);
                      }}
                      style={({ pressed }) => [
                        styles.statusOption,
                        selected ? styles.personOptionSelected : null,
                        pressed ? styles.pressed : null,
                      ]}
                    >
                      <ThemedText type="body" style={styles.selectValue}>
                        {label}
                      </ThemedText>
                    </Pressable>
                  );
                })}
          </View>
        </BottomSheetWindow>
      </View>
    </StackScreenLayout>
    </>
  );
}

function FieldSelect({
  label,
  value,
  detail,
  placeholder = false,
  onPress,
}: {
  label: string;
  value: string;
  detail?: string | null;
  placeholder?: boolean;
  onPress: () => void;
}) {
  return (
    <View style={styles.fieldGroup}>
      <ThemedText type="subtitle" style={styles.fieldLabel}>
        {label}
      </ThemedText>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label}
        onPress={onPress}
        style={({ pressed }) => [styles.selectField, pressed ? styles.pressed : null]}
      >
        <View style={styles.selectTextWrap}>
          <ThemedText
            type="body"
            numberOfLines={1}
            style={placeholder ? styles.placeholder : styles.selectValue}
          >
            {value}
          </ThemedText>
          {detail ? (
            <ThemedText type="bodySmall" style={styles.personCode}>
              {detail}
            </ThemedText>
          ) : null}
        </View>
        <AppIcon icon={<ChevronRight />} size={18} color={Colors.light.textSecondary} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  content: { paddingTop: 20, paddingHorizontal: 16, paddingBottom: 128 },
  introCard: {
    flexDirection: "row",
    gap: 14,
    padding: 16,
    borderRadius: radii.md,
    backgroundColor: Colors.light.surface,
    ...effects.soft,
  },
  introIcon: {
    width: 48,
    height: 48,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: radii.pill,
    backgroundColor: Colors.light.backgroundElement,
  },
  introCopy: { flex: 1, gap: 4 },
  title: { color: Colors.light.text },
  description: { color: Colors.light.textSecondary },
  fieldGroup: { marginTop: 24 },
  fieldLabel: { color: Colors.light.text, marginBottom: 12 },
  selectField: {
    minHeight: 60,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
    paddingHorizontal: 20,
    borderRadius: radii.md,
    backgroundColor: Colors.light.surface,
    ...effects.soft,
  },
  readonlyField: {
    gap: 3,
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderRadius: radii.md,
    backgroundColor: Colors.light.backgroundElement,
  },
  selectTextWrap: { flex: 1, gap: 2 },
  selectValue: { color: Colors.light.text },
  placeholder: { color: Colors.light.textSecondary },
  personCode: { color: Colors.light.textSecondary },
  noteInput: {
    minHeight: 96,
    padding: 16,
    borderRadius: radii.md,
    color: Colors.light.text,
    backgroundColor: Colors.light.surface,
    textAlignVertical: "top",
    ...effects.soft,
  },
  optionList: { gap: 8, paddingBottom: 12 },
  statusOption: {
    minHeight: 52,
    justifyContent: "center",
    paddingHorizontal: 16,
    borderRadius: radii.md,
    backgroundColor: Colors.light.surface,
  },
  personOptionSelected: { borderWidth: 1, borderColor: Colors.light.primary },
  sessionSheetBody: { gap: 14, paddingBottom: 16 },
  sessionSheetState: {
    minHeight: 80,
    alignItems: "center",
    justifyContent: "center",
  },
  sessionGroupList: { gap: 16 },
  sessionGroup: { gap: 8 },
  sessionGroupHeader: {
    color: Colors.light.text,
    fontWeight: "700",
  },
  sessionGroupItems: { gap: 8 },
  sessionOption: {
    minHeight: 58,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: Colors.light.divider,
    backgroundColor: Colors.light.surface,
  },
  searchEmptyState: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 32,
    paddingHorizontal: 24,
    gap: 8,
  },
  searchEmptyTitle: {
    color: Colors.light.text,
    fontWeight: "700",
    marginTop: 4,
    textAlign: "center",
  },
  searchEmptyDescription: {
    color: Colors.light.textSecondary,
    textAlign: "center",
    lineHeight: 20,
  },
  pressed: { opacity: 0.75 },
});
