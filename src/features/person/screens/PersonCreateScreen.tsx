import { useRouter } from "expo-router";
import { useMemo, useState } from "react";
import { Keyboard, Pressable, StyleSheet, View } from "react-native";
import { Plus } from "reicon-react-native";

import type { PersonCreateRequest } from "@/features/person/api/person.dto";
import {
  ALL_BELTS,
  BeltLabel,
  type Belt,
} from "@/features/person/constants/person.constants";
import { useCreatePerson } from "@/features/person/queries/personQueries";
import {
  useCreatePosition,
  usePositions,
} from "@/features/position/queries/positionQueries";
import { Permission, useCan } from "@/features/authorization";
import { getApiErrorMessage } from "@/infrastructure/http/httpError";
import { useIsReadOnly } from "@/infrastructure/query/connectivity";
import StackScreenLayout from "@/routes/navigation/layouts/StackScreenLayout";
import { AppIcon } from "@/shared/ui/AppIcon";
import { BottomSheetWindow } from "@/shared/ui/BottomSheetWindow";
import { DatePickerSheet } from "@/shared/ui/DatePickerSheet";
import { FloatingActionBar } from "@/shared/ui/FloatingActionBar";
import { ThemedText } from "@/shared/ui/ThemedText";
import { useToast } from "@/shared/ui/Toast";
import { formatDateYMD } from "@/shared/utils/dateTime";
import {
  AdminButton,
  AdminChip,
  AdminEmptyState,
  AdminField,
  AdminListRow,
  AdminLoadingState,
  AdminPickerField,
  AdminSearchField,
} from "@/shared/ui/admin/AdministrationPrimitives";
import { Colors, radii } from "@/theme";

export interface PersonCreateScreenProps {
  kind?: "student" | "coach";
}

/**
 * Full-screen stack form for creating a new student or coach.
 */
export function PersonCreateScreen({
  kind = "student",
}: PersonCreateScreenProps) {
  const router = useRouter();
  const toast = useToast();
  const canReadPositions = useCan(Permission.POSITION_READ);
  const canCreatePosition = useCan(Permission.POSITION_CREATE);
  const isReadOnly = useIsReadOnly();
  const createPerson = useCreatePerson();
  const createPosition = useCreatePosition();
  const positions = usePositions({ enabled: canReadPositions });

  const [form, setForm] = useState<{
    fullName: string;
    birthDate: string;
    positionId: string;
    email: string;
    phoneNumber: string;
    gender: boolean;
    currentBelt: Belt;
  }>({
    fullName: "",
    birthDate: "",
    positionId: "",
    email: "",
    phoneNumber: "",
    gender: true,
    currentBelt: ALL_BELTS[0],
  });
  const [datePickerOpen, setDatePickerOpen] = useState(false);
  const [positionSheetOpen, setPositionSheetOpen] = useState(false);
  const [positionSearch, setPositionSearch] = useState("");
  const [quickCreateOpen, setQuickCreateOpen] = useState(false);
  const [quickPositionName, setQuickPositionName] = useState("");

  const formattedBirthDate = /^\d{4}-\d{2}-\d{2}$/.test(form.birthDate)
    ? form.birthDate.split("-").reverse().join("/")
    : "";

  const availablePositions = useMemo(
    () => (positions.data?.content ?? []).filter((item) => item.active),
    [positions.data?.content],
  );

  const selectedPosition = useMemo(
    () =>
      availablePositions.find(
        (item) => String(item.positionId) === form.positionId,
      ),
    [availablePositions, form.positionId],
  );

  const filteredPositions = useMemo(() => {
    const query = positionSearch.trim().toLowerCase();
    if (!query) return availablePositions;
    return availablePositions.filter(
      (item) =>
        item.name.toLowerCase().includes(query) ||
        item.code.toLowerCase().includes(query),
    );
  }, [availablePositions, positionSearch]);

  const handleQuickCreatePosition = async () => {
    const trimmed = quickPositionName.trim();
    if (!trimmed) {
      toast.show({ message: "Nhập tên chức vụ mới.", variant: "error" });
      return;
    }
    const generatedCode = trimmed
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/đ/g, "d")
      .replace(/Đ/g, "D")
      .replace(/[^a-zA-Z0-9]+/g, "_")
      .replace(/^_|_$/g, "")
      .toUpperCase();
    try {
      const created = await createPosition.mutateAsync({
        code: generatedCode || `POS_${Date.now()}`,
        name: trimmed,
        active: true,
      });
      setForm((value) => ({ ...value, positionId: String(created.positionId) }));
      setQuickPositionName("");
      setQuickCreateOpen(false);
      setPositionSheetOpen(false);
      toast.show({
        message: `Đã tạo chức vụ "${created.name}".`,
        variant: "success",
      });
    } catch (error) {
      toast.show({
        message: getApiErrorMessage(error, "Không thể tạo chức vụ."),
        variant: "error",
      });
    }
  };

  const submit = async () => {
    if (!form.fullName.trim()) {
      toast.show({ message: "Nhập họ và tên.", variant: "error" });
      return;
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(form.birthDate.trim())) {
      toast.show({
        message: "Chọn ngày sinh.",
        variant: "error",
      });
      return;
    }
    if (!form.positionId) {
      toast.show({ message: "Chọn chức vụ.", variant: "error" });
      return;
    }
    if (form.phoneNumber.trim() && !/^\d{10,11}$/.test(form.phoneNumber.trim())) {
      toast.show({
        message: "Số điện thoại gồm 10-11 chữ số.",
        variant: "error",
      });
      return;
    }

    const payload: PersonCreateRequest = {
      fullName: form.fullName.trim(),
      birthDate: form.birthDate.trim(),
      positionId: form.positionId,
      email: form.email.trim() || undefined,
      gender: form.gender,
      currentBelt: form.currentBelt,
      status: "ACTIVE",
      startDate: formatDateYMD(Date.now()),
    };

    try {
      await createPerson.mutateAsync(payload);
      toast.show({
        message:
          kind === "coach"
            ? "Đã thêm huấn luyện viên."
            : "Đã thêm học viên.",
        variant: "success",
      });
      router.back();
    } catch (error) {
      toast.show({
        message: getApiErrorMessage(error, "Không thể tạo hồ sơ."),
        variant: "error",
      });
    }
  };

  const title = kind === "coach" ? "Thêm huấn luyện viên" : "Tạo học viên";

  return (
    <>
      <StackScreenLayout
        title={title}
        keyboardAware
        refreshEnabled={false}
        contentContainerStyle={styles.content}
        floatingContent={
          <FloatingActionBar
            actions={[
              {
                label: "Tạo mới",
                requiresNetwork: true,
                accessibilityLabel: title,
                variant: "primary",
                loading: createPerson.isPending,
                onPress: () => void submit(),
              },
            ]}
          />
        }
      >
        <AdminField
          label="Họ và tên *"
          value={form.fullName}
          onChangeText={(fullName) =>
            setForm((value) => ({ ...value, fullName }))
          }
          placeholder="Nhập họ và tên"
        />

        <AdminPickerField
          label="Ngày sinh *"
          valueLabel={formattedBirthDate}
          placeholder="Chọn ngày sinh"
          onPress={() => {
            Keyboard.dismiss();
            setDatePickerOpen(true);
          }}
        />

        <AdminPickerField
          label="Chức vụ *"
          valueLabel={selectedPosition?.name ?? ""}
          placeholder="Chọn chức vụ"
          onPress={() => {
            Keyboard.dismiss();
            setPositionSheetOpen(true);
          }}
        />

        <AdminField
          label="Email"
          value={form.email}
          onChangeText={(email) => setForm((value) => ({ ...value, email }))}
          placeholder="example@email.com"
          keyboardType="email-address"
        />

        <AdminField
          label="Số điện thoại"
          value={form.phoneNumber}
          onChangeText={(phoneNumber) =>
            setForm((value) => ({ ...value, phoneNumber }))
          }
          placeholder="0901234567"
          keyboardType="phone-pad"
        />

        <View style={styles.group}>
          <ThemedText type="featureLabel">Giới tính</ThemedText>
          <View style={styles.chips}>
            <AdminChip
              label="Nam"
              selected={form.gender}
              onPress={() => setForm((value) => ({ ...value, gender: true }))}
            />
            <AdminChip
              label="Nữ"
              selected={!form.gender}
              onPress={() => setForm((value) => ({ ...value, gender: false }))}
            />
          </View>
        </View>

        <View style={styles.group}>
          <ThemedText type="featureLabel">Cấp đai</ThemedText>
          <View style={styles.chips}>
            {ALL_BELTS.map((belt) => (
              <AdminChip
                key={belt}
                label={BeltLabel[belt]}
                selected={form.currentBelt === belt}
                onPress={() =>
                  setForm((value) => ({ ...value, currentBelt: belt }))
                }
              />
            ))}
          </View>
        </View>

        {kind === "student" ? (
          <View style={styles.note}>
            <AdminChip label="Vị trí: Học viên" tone="info" />
          </View>
        ) : null}
      </StackScreenLayout>

      <DatePickerSheet
        visible={datePickerOpen}
        title="Chọn ngày sinh"
        value={form.birthDate}
        minYear={1950}
        maxYear={new Date().getFullYear()}
        onClose={() => setDatePickerOpen(false)}
        onConfirm={(selectedYmd) => {
          setForm((value) => ({ ...value, birthDate: selectedYmd }));
          setDatePickerOpen(false);
        }}
      />

      <BottomSheetWindow
        visible={positionSheetOpen}
        title="Chọn chức vụ"
        keyboardAware={false}
        onClose={() => {
          setPositionSheetOpen(false);
          setQuickCreateOpen(false);
        }}
      >
        <View style={styles.positionSheetBody}>
          <View style={styles.positionSearchRow}>
            <View style={styles.positionSearchFlex}>
              <AdminSearchField
                value={positionSearch}
                onChangeText={setPositionSearch}
                placeholder="Tìm chức vụ..."
              />
            </View>
            {canCreatePosition ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Thêm chức vụ mới"
                accessibilityState={{ disabled: isReadOnly }}
                disabled={isReadOnly}
                onPress={() => setQuickCreateOpen((v) => !v)}
                style={[styles.positionAddBtn, isReadOnly && { opacity: 0.4 }]}
              >
                <AppIcon icon={<Plus />} size={20} color={Colors.light.surface} />
              </Pressable>
            ) : null}
          </View>

          {canCreatePosition && quickCreateOpen ? (
            <View style={styles.quickCreateBox}>
              <AdminField
                label="Tên chức vụ mới"
                value={quickPositionName}
                onChangeText={setQuickPositionName}
                placeholder="Ví dụ: Học viên, Huấn luyện viên"
              />
              <AdminButton requiresNetwork
                label="Tạo chức vụ"
                loading={createPosition.isPending}
                onPress={() => void handleQuickCreatePosition()}
              />
            </View>
          ) : null}

          {positions.isPending ? (
            <AdminLoadingState />
          ) : filteredPositions.length === 0 ? (
            <AdminEmptyState message="Không có chức vụ phù hợp" />
          ) : (
            filteredPositions.map((pos) => (
              <AdminListRow
                key={pos.positionId}
                title={pos.name}
                subtitle={pos.code}
                selected={String(pos.positionId) === form.positionId}
                onPress={() => {
                  setForm((value) => ({
                    ...value,
                    positionId: String(pos.positionId),
                  }));
                  setPositionSheetOpen(false);
                }}
              />
            ))
          )}
        </View>
      </BottomSheetWindow>
    </>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingTop: 12,
    paddingHorizontal: 16,
    paddingBottom: 140,
    gap: 16,
  },
  group: {
    gap: 8,
  },
  chips: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  note: {
    padding: 12,
    borderRadius: 10,
    backgroundColor: Colors.light.primarySoft,
  },
  positionSheetBody: {
    gap: 10,
    paddingBottom: 24,
  },
  positionSearchRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  positionSearchFlex: {
    flex: 1,
  },
  positionAddBtn: {
    width: 44,
    height: 44,
    borderRadius: radii.md,
    backgroundColor: Colors.light.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  quickCreateBox: {
    gap: 10,
    padding: 12,
    borderRadius: radii.md,
    backgroundColor: Colors.light.surface,
    borderWidth: 1,
    borderColor: Colors.light.divider,
  },
});
