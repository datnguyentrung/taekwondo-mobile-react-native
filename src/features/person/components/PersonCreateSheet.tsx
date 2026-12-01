import { useMemo, useRef, useState, type ComponentRef } from "react";
import {
  Keyboard,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from "react-native";

import { Check, Plus } from "reicon-react-native";

import type {
  PersonCreateRequest,
  PersonResponse,
  PersonUpdateRequest,
} from "@/features/person/api/person.dto";
import {
  ALL_BELTS,
  BeltLabel,
  type Belt,
} from "@/features/person/constants/person.constants";
import {
  useCreatePerson,
  useUpdatePerson,
} from "@/features/person/queries/personQueries";
import {
  useCreatePosition,
  usePositions,
} from "@/features/position/queries/positionQueries";
import {
  AdminButton,
  AdminChip,
  AdminEmptyState,
  AdminField,
  AdminListRow,
  AdminPickerField,
  AdminSearchField,
} from "@/shared/ui/admin/AdministrationPrimitives";
import { AppIcon } from "@/shared/ui/AppIcon";
import { BottomSheetWindow } from "@/shared/ui/BottomSheetWindow";
import { ThemedText } from "@/shared/ui/ThemedText";
import { useToast } from "@/shared/ui/Toast";
import { Colors, radii } from "@/theme";

type PersonKind = "student" | "coach";

const today = () => new Date().toISOString().slice(0, 10);
const initialForm = (person?: PersonResponse | null) => ({
  fullName: person?.fullName ?? "",
  birthDate: person?.birthDate ?? "",
  email: person?.email ?? "",
  nationalCode: person?.nationalCode ?? "",
  gender: person?.gender ?? true,
  currentBelt: (person?.currentBelt as Belt | undefined) ?? ("C10" as Belt),
  positionId: person?.position?.positionId ?? (null as string | null),
});

export function PersonCreateSheet({
  kind,
  mode = "create",
  person,
  visible,
  onClose,
}: {
  kind: PersonKind;
  mode?: "create" | "edit";
  person?: PersonResponse | null;
  visible: boolean;
  onClose: () => void;
}) {
  const toast = useToast();
  const createPerson = useCreatePerson();
  const updatePerson = useUpdatePerson();
  const createPosition = useCreatePosition();
  const positions = usePositions();
  const [form, setForm] = useState(() => initialForm(person));
  const [datePickerOpen, setDatePickerOpen] = useState(false);
  const [positionSheetOpen, setPositionSheetOpen] = useState(false);
  const [positionSearch, setPositionSearch] = useState("");
  const [quickCreateOpen, setQuickCreateOpen] = useState(false);
  const [quickPositionName, setQuickPositionName] = useState("");
  const [pickerYear, setPickerYear] = useState(2000);
  const [pickerMonth, setPickerMonth] = useState(1);
  const [pickerDay, setPickerDay] = useState(1);

  const currentYear = new Date().getFullYear();
  const years = useMemo(
    () => Array.from({ length: currentYear - 1949 }, (_, i) => currentYear - i),
    [currentYear],
  );
  const months = useMemo(() => Array.from({ length: 12 }, (_, i) => i + 1), []);
  const daysInMonth = new Date(pickerYear, pickerMonth, 0).getDate();
  const days = useMemo(
    () => Array.from({ length: daysInMonth }, (_, i) => i + 1),
    [daysInMonth],
  );

  const openDatePicker = () => {
    if (/^\d{4}-\d{2}-\d{2}$/.test(form.birthDate)) {
      const [y, m, d] = form.birthDate.split("-").map(Number);
      setPickerYear(y);
      setPickerMonth(m);
      setPickerDay(d);
    } else {
      setPickerYear(2000);
      setPickerMonth(1);
      setPickerDay(1);
    }
    Keyboard.dismiss();
    setDatePickerOpen(true);
  };

  const confirmDate = () => {
    const safeDay = Math.min(pickerDay, daysInMonth);
    const yyyy = String(pickerYear);
    const mm = String(pickerMonth).padStart(2, "0");
    const dd = String(safeDay).padStart(2, "0");
    setForm((value) => ({ ...value, birthDate: `${yyyy}-${mm}-${dd}` }));
    setDatePickerOpen(false);
  };

  const formattedBirthDate = /^\d{4}-\d{2}-\d{2}$/.test(form.birthDate)
    ? form.birthDate.split("-").reverse().join("/")
    : "";

  const [prevVisible, setPrevVisible] = useState(visible);
  if (visible !== prevVisible) {
    setPrevVisible(visible);
    if (visible) {
      setForm(initialForm(mode === "edit" ? person : null));
      setPositionSearch("");
      setQuickCreateOpen(false);
      setQuickPositionName("");
    }
  }

  const studentPosition = useMemo(
    () =>
      positions.data?.content.find(
        (position) => position.code.toUpperCase() === "STUDENT",
      ),
    [positions.data?.content],
  );

  const effectivePositionId =
    form.positionId ??
    (mode === "create" && kind === "student"
      ? (studentPosition?.positionId ?? null)
      : null);

  const selectedPosition = useMemo(
    () =>
      (positions.data?.content ?? []).find(
        (p) => p.positionId === effectivePositionId,
      ),
    [effectivePositionId, positions.data?.content],
  );

  const filteredPositions = useMemo(() => {
    const q = positionSearch.trim().toLowerCase();
    const list = positions.data?.content ?? [];
    if (!q) return list;
    return list.filter(
      (p) =>
        p.name.toLowerCase().includes(q) || p.code.toLowerCase().includes(q),
    );
  }, [positionSearch, positions.data?.content]);

  const handleQuickCreatePosition = async () => {
    const name = quickPositionName.trim();
    if (!name) {
      toast.show({ message: "Vui lòng nhập tên chức vụ.", variant: "error" });
      return;
    }
    const code = name
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-zA-Z0-9]+/g, "_")
      .replace(/^_|_$/g, "")
      .toUpperCase() || `POS_${Date.now()}`;
    try {
      const created = await createPosition.mutateAsync({
        name,
        code,
        active: true,
      });
      setForm((value) => ({ ...value, positionId: created.positionId }));
      setQuickPositionName("");
      setQuickCreateOpen(false);
      setPositionSheetOpen(false);
      toast.show({ message: "Đã tạo chức vụ mới.", variant: "success" });
    } catch {
      toast.show({ message: "Không thể tạo chức vụ.", variant: "error" });
    }
  };

  const title =
    mode === "edit"
      ? kind === "student"
        ? "Chỉnh sửa học viên"
        : "Chỉnh sửa huấn luyện viên"
      : kind === "student"
        ? "Tạo học viên"
        : "Tạo huấn luyện viên";

  const isSubmitting = createPerson.isPending || updatePerson.isPending;

  const submit = async () => {
    if (!form.fullName.trim() || !form.birthDate) {
      toast.show({
        message: "Vui lòng nhập họ tên và ngày sinh.",
        variant: "error",
      });
      return;
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(form.birthDate)) {
      toast.show({
        message: "Ngày sinh cần theo định dạng YYYY-MM-DD.",
        variant: "error",
      });
      return;
    }
    if (!effectivePositionId) {
      toast.show({
        message: "Vui lòng chọn chức vụ.",
        variant: "error",
      });
      return;
    }

    if (mode === "edit" && person) {
      const request: PersonUpdateRequest = {
        fullName: form.fullName.trim(),
        gender: form.gender,
        birthDate: form.birthDate,
        email: form.email.trim() || null,
        nationalCode: form.nationalCode.trim() || null,
        positionId: effectivePositionId,
        currentBelt: form.currentBelt,
        status: person.status,
        startDate: person.startDate,
      };
      try {
        await updatePerson.mutateAsync({
          personId: person.personId,
          request,
        });
        toast.show({
          message: `Đã cập nhật ${kind === "student" ? "học viên" : "huấn luyện viên"}.`,
          variant: "success",
        });
        onClose();
      } catch {
        toast.show({
          message: `Không thể cập nhật ${kind === "student" ? "học viên" : "huấn luyện viên"}.`,
          variant: "error",
        });
      }
      return;
    }

    const request: PersonCreateRequest = {
      fullName: form.fullName.trim(),
      gender: form.gender,
      birthDate: form.birthDate,
      email: form.email.trim() || null,
      nationalCode: form.nationalCode.trim() || null,
      faceImagePath: null,
      positionId: effectivePositionId,
      currentBelt: form.currentBelt,
      status: "ACTIVE",
      startDate: today(),
    };

    try {
      await createPerson.mutateAsync(request);
      toast.show({
        message: `Đã tạo ${kind === "student" ? "học viên" : "huấn luyện viên"}.`,
        variant: "success",
      });
      onClose();
    } catch {
      toast.show({
        message: `Không thể tạo ${kind === "student" ? "học viên" : "huấn luyện viên"}.`,
        variant: "error",
      });
    }
  };

  return (
    <BottomSheetWindow
      visible={visible}
      title={title}
      // heightRatio={0.8}
      onClose={onClose}
      footer={
        <AdminButton
          label={mode === "edit" ? "Lưu thay đổi" : "Tạo mới"}
          loading={isSubmitting}
          onPress={submit}
        />
      }
      overlay={
        <>
          <BottomSheetWindow
            presentation="inline"
            visible={datePickerOpen}
            title="Chọn ngày sinh"
            scrollable={false}
            onClose={() => setDatePickerOpen(false)}
            footer={<AdminButton label="Xác nhận" onPress={confirmDate} />}
          >
            <View style={styles.pickerRow}>
              <WheelColumn
                label="Ngày"
                items={days.map((d) => ({
                  value: d,
                  label: String(d).padStart(2, "0"),
                }))}
                selectedValue={Math.min(pickerDay, daysInMonth)}
                onChange={setPickerDay}
              />
              <WheelColumn
                label="Tháng"
                items={months.map((m) => ({
                  value: m,
                  label: `Tháng ${m}`,
                }))}
                selectedValue={pickerMonth}
                onChange={setPickerMonth}
              />
              <WheelColumn
                label="Năm"
                items={years.map((y) => ({
                  value: y,
                  label: String(y),
                }))}
                selectedValue={pickerYear}
                onChange={setPickerYear}
              />
            </View>
          </BottomSheetWindow>
          <BottomSheetWindow
            presentation="inline"
            visible={positionSheetOpen}
            title="Chọn chức vụ"
            onClose={() => setPositionSheetOpen(false)}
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
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Thêm chức vụ mới"
                  onPress={() => setQuickCreateOpen((v) => !v)}
                  style={styles.positionAddBtn}
                >
                  <AppIcon
                    icon={<Plus />}
                    size={20}
                    color={Colors.light.surface}
                  />
                </Pressable>
              </View>
              {quickCreateOpen ? (
                <View style={styles.quickCreateBox}>
                  <AdminField
                    label="Tên chức vụ mới"
                    value={quickPositionName}
                    onChangeText={setQuickPositionName}
                    placeholder="Ví dụ: Trợ giảng"
                  />
                  <AdminButton
                    label="Tạo chức vụ"
                    loading={createPosition.isPending}
                    onPress={handleQuickCreatePosition}
                  />
                </View>
              ) : null}
              {filteredPositions.length === 0 ? (
                <AdminEmptyState message="Không tìm thấy chức vụ phù hợp." />
              ) : (
                filteredPositions.map((pos) => {
                  const selected = pos.positionId === effectivePositionId;
                  return (
                    <AdminListRow
                      key={pos.positionId}
                      title={pos.name}
                      subtitle={pos.code}
                      selected={selected}
                      meta={
                        selected ? (
                          <AppIcon
                            icon={<Check />}
                            size={18}
                            color={Colors.light.primary}
                          />
                        ) : undefined
                      }
                      onPress={() => {
                        setForm((value) => ({
                          ...value,
                          positionId: pos.positionId,
                        }));
                        setPositionSheetOpen(false);
                      }}
                    />
                  );
                })
              )}
            </View>
          </BottomSheetWindow>
        </>
      }
    >
      <View style={styles.content}>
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
          onPress={openDatePicker}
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
          label="CCCD / CMND"
          value={form.nationalCode}
          onChangeText={(nationalCode) =>
            setForm((value) => ({ ...value, nationalCode }))
          }
          placeholder="Nhập số giấy tờ"
          keyboardType="numeric"
        />
        <View style={styles.group}>
          <View style={styles.labelRow}>
            <AdminChip label="Giới tính" />
          </View>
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
          <View style={styles.labelRow}>
            <AdminChip label="Cấp đai" />
          </View>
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
      </View>
    </BottomSheetWindow>
  );
}

const WHEEL_ITEM_HEIGHT = 40;
const WHEEL_VISIBLE_ITEMS = 5;
const WHEEL_HEIGHT = WHEEL_ITEM_HEIGHT * WHEEL_VISIBLE_ITEMS;
const WHEEL_PADDING = ((WHEEL_VISIBLE_ITEMS - 1) / 2) * WHEEL_ITEM_HEIGHT;

function WheelColumn({
  label,
  items,
  selectedValue,
  onChange,
}: {
  label: string;
  items: { value: number; label: string }[];
  selectedValue: number;
  onChange: (value: number) => void;
}) {
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);

  const handleScrollEnd = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const offsetY = e.nativeEvent.contentOffset.y;
    const index = Math.max(
      0,
      Math.min(items.length - 1, Math.round(offsetY / WHEEL_ITEM_HEIGHT)),
    );
    const next = items[index];
    if (next && next.value !== selectedValue) {
      onChange(next.value);
    }
  };

  const scrollToSelected = () => {
    const idx = Math.max(
      0,
      items.findIndex((item) => item.value === selectedValue),
    );
    scrollRef.current?.scrollTo({
      y: idx * WHEEL_ITEM_HEIGHT,
      animated: false,
    });
  };

  return (
    <View style={styles.pickerCol}>
      <ThemedText type="caption" style={styles.pickerColLabel}>
        {label}
      </ThemedText>
      <View style={styles.wheelWrap}>
        <View pointerEvents="none" style={styles.wheelHighlight} />
        <ScrollView
          ref={scrollRef}
          showsVerticalScrollIndicator={false}
          snapToInterval={WHEEL_ITEM_HEIGHT}
          decelerationRate="fast"
          onLayout={scrollToSelected}
          onMomentumScrollEnd={handleScrollEnd}
          onScrollEndDrag={handleScrollEnd}
          contentContainerStyle={{ paddingVertical: WHEEL_PADDING }}
        >
          {items.map((item, idx) => {
            const selected = item.value === selectedValue;
            return (
              <Pressable
                key={item.value}
                onPress={() => {
                  scrollRef.current?.scrollTo({
                    y: idx * WHEEL_ITEM_HEIGHT,
                    animated: true,
                  });
                  onChange(item.value);
                }}
                style={styles.wheelItem}
              >
                <ThemedText
                  type="body"
                  style={selected ? styles.wheelTextSelected : styles.wheelText}
                >
                  {item.label}
                </ThemedText>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  content: { gap: 16 },
  group: { gap: 8 },
  labelRow: { alignSelf: "flex-start" },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  note: {
    padding: 12,
    borderRadius: 10,
    backgroundColor: Colors.light.primarySoft,
  },
  pickerRow: { flexDirection: "row", gap: 8, paddingBottom: 12 },
  pickerCol: { flex: 1, gap: 6 },
  pickerColLabel: { textAlign: "center", color: Colors.light.textSecondary },
  wheelWrap: { height: WHEEL_HEIGHT, position: "relative" },
  wheelHighlight: {
    position: "absolute",
    top: WHEEL_PADDING,
    left: 0,
    right: 0,
    height: WHEEL_ITEM_HEIGHT,
    borderRadius: radii.md,
    backgroundColor: Colors.light.primarySoft,
    borderWidth: 1,
    borderColor: Colors.light.primary,
  },
  wheelItem: {
    height: WHEEL_ITEM_HEIGHT,
    alignItems: "center",
    justifyContent: "center",
  },
  wheelText: { color: Colors.light.textSecondary },
  wheelTextSelected: { color: Colors.light.primary, fontWeight: "700" },
  positionSheetBody: { gap: 10 },
  positionSearchRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  positionSearchFlex: { flex: 1 },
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
