import { useRouter } from "expo-router";
import { useEffect, useMemo, useState } from "react";
import { ActivityIndicator, StyleSheet, View } from "react-native";

import {
  type LeadAcquisitionSource,
  LeadAcquisitionSourceContract,
} from "@/contract/java-enums";
import { useAuthStore } from "@/features/authentication/store/auth.store";
import { WheelColumn } from "@/features/person/components/PersonCreateSheet";
import { useUsers } from "@/features/user/queries/userQueries";
import StackScreenLayout from "@/routes/navigation/layouts/StackScreenLayout";
import {
  AdminButton,
  AdminEmptyState,
  AdminField,
  AdminListRow,
  AdminPickerField,
  AdminPickerSheet,
  AdminSearchField,
} from "@/shared/ui/admin/AdministrationPrimitives";
import { BottomSheetWindow } from "@/shared/ui/BottomSheetWindow";
import { FloatingActionBar } from "@/shared/ui/FloatingActionBar";
import { useToast } from "@/shared/ui/Toast";
import { Colors } from "@/theme";

import type { ReferrerOption } from "../api/crm.api";
import {
  buildLeadNote,
  DEFAULT_PARENT_WISHES,
  ParentWishesField,
} from "../components/ParentWishesField";
import { useCreateLeadMutation } from "../queries/crm.queries";

export { buildLeadNote, DEFAULT_PARENT_WISHES };

export function normalizePhoneNumber(raw: string): string {
  return raw.replace(/[^\d+]/g, "").slice(0, 20);
}

export function CreateLeadScreen() {
  const router = useRouter();
  const toast = useToast();
  const currentUser = useAuthStore((s) => s.user);
  const createMutation = useCreateLeadMutation();

  const [fullName, setFullName] = useState("");
  const [birthDate, setBirthDate] = useState("");
  const [dateOpen, setDateOpen] = useState(false);
  const [year, setYear] = useState(2000);
  const [month, setMonth] = useState(1);
  const [day, setDay] = useState(1);
  const daysInMonth = new Date(year, month, 0).getDate();
  const openDate = () => {
    const [y, m, d] = birthDate
      ? birthDate.split("-").map(Number)
      : [2000, 1, 1];
    setYear(y);
    setMonth(m);
    setDay(d);
    setDateOpen(true);
  };
  const confirmDate = () => {
    setBirthDate(
      `${year}-${String(month).padStart(2, "0")}-${String(Math.min(day, daysInMonth)).padStart(2, "0")}`,
    );
    setDateOpen(false);
  };
  const [phoneNumber, setPhoneNumber] = useState("");
  const [selectedWishes, setSelectedWishes] = useState<string[]>([]);
  const [otherSelected, setOtherSelected] = useState(false);
  const [otherWish, setOtherWish] = useState("");
  const [acquisitionSource, setAcquisitionSource] =
    useState<LeadAcquisitionSource>("DIRECT");
  const [referrer, setReferrer] = useState<ReferrerOption | null>(() =>
    currentUser
      ? {
          userId: currentUser.userId,
          displayName: "Tôi",
          phoneNumber: null,
        }
      : null,
  );

  const [referrerPickerOpen, setReferrerPickerOpen] = useState(false);
  const [sourcePickerOpen, setSourcePickerOpen] = useState(false);
  const [referrerSearch, setReferrerSearch] = useState("");
  const [debouncedReferrerSearch, setDebouncedReferrerSearch] = useState("");

  useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedReferrerSearch(referrerSearch);
    }, 300);
    return () => clearTimeout(t);
  }, [referrerSearch]);

  const referrersQuery = useUsers(
    debouncedReferrerSearch.trim()
      ? { search: debouncedReferrerSearch.trim(), page: 0, size: 20 }
      : { page: 0, size: 20 },
  );

  const todayIso = useMemo(() => new Date().toISOString().slice(0, 10), []);

  const toggleWish = (wish: string) => {
    setSelectedWishes((prev) =>
      prev.includes(wish) ? prev.filter((w) => w !== wish) : [...prev, wish],
    );
  };

  const resetForm = () => {
    setFullName("");
    setBirthDate("");
    setPhoneNumber("");
    setSelectedWishes([]);
    setOtherSelected(false);
    setOtherWish("");
    setAcquisitionSource("DIRECT");
    setReferrer(
      currentUser
        ? {
            userId: currentUser.userId,
            displayName: "Tôi",
            phoneNumber: null,
          }
        : null,
    );
    setReferrerSearch("");
  };

  const handleSubmit = async () => {
    const trimmedName = fullName.trim();
    const trimmedBirth = birthDate.trim();
    const normalizedPhone = normalizePhoneNumber(phoneNumber);

    if (!trimmedName || trimmedName.length > 150) {
      toast.show({
        message: "Vui lòng nhập họ tên hợp lệ (tối đa 150 ký tự).",
        variant: "error",
      });
      return;
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(trimmedBirth) || trimmedBirth > todayIso) {
      toast.show({
        message:
          "Ngày sinh phải đúng định dạng YYYY-MM-DD và không ở tương lai.",
        variant: "error",
      });
      return;
    }
    if (!normalizedPhone || normalizedPhone.length > 20) {
      toast.show({
        message: "Vui lòng nhập số điện thoại hợp lệ (tối đa 20 ký tự).",
        variant: "error",
      });
      return;
    }

    try {
      await createMutation.mutateAsync({
        fullName: trimmedName,
        birthDate: trimmedBirth,
        phoneNumber: normalizedPhone,
        status: "NEW",
        note: buildLeadNote(selectedWishes, otherWish),
        referredByUserId: referrer?.userId ?? null,
        acquisitionSource,
      });
      toast.show({ message: "Đã thêm ghi danh mới.", variant: "success" });
      router.back();
    } catch {
      toast.show({
        message: "Không thể lưu ghi danh. Vui lòng thử lại.",
        variant: "error",
      });
    }
  };

  return (
    <>
      <StackScreenLayout
        title="Thêm ghi danh"
        keyboardAware
        floatingContent={
          <FloatingActionBar
            actions={[
              {
                label: "Hoàn tác",
                variant: "secondary",
                disabled: createMutation.isPending,
                onPress: resetForm,
              },
              {
                label: "Lưu ghi danh",
                variant: "primary",
                loading: createMutation.isPending,
                onPress: () => void handleSubmit(),
              },
            ]}
          />
        }
      >
        <View style={styles.content}>
          <AdminField
            label="Họ tên *"
            value={fullName}
            onChangeText={setFullName}
            placeholder="Nhập họ và tên"
          />

          <AdminPickerField
            label="Ngày sinh *"
            valueLabel={
              birthDate ? birthDate.split("-").reverse().join("/") : undefined
            }
            placeholder="Chọn ngày sinh"
            onPress={openDate}
          />

          <AdminField
            label="Số điện thoại *"
            value={phoneNumber}
            onChangeText={setPhoneNumber}
            placeholder="0912345678"
            keyboardType="phone-pad"
          />

          <ParentWishesField
            selectedWishes={selectedWishes}
            onToggleWish={toggleWish}
            otherSelected={otherSelected}
            onToggleOther={() => setOtherSelected((prev) => !prev)}
            otherWish={otherWish}
            onChangeOtherWish={setOtherWish}
          />

          <AdminPickerField
            label="Người giới thiệu"
            valueLabel={referrer?.displayName}
            placeholder="Chọn người giới thiệu"
            onPress={() => setReferrerPickerOpen(true)}
          />

          <AdminPickerField
            label="Nền tảng tiếp cận"
            valueLabel={LeadAcquisitionSourceContract.getLabel(
              acquisitionSource,
            )}
            placeholder="Chọn nền tảng"
            onPress={() => setSourcePickerOpen(true)}
          />
        </View>
      </StackScreenLayout>

      <BottomSheetWindow
        visible={dateOpen}
        title="Chọn ngày sinh"
        scrollable={false}
        onClose={() => setDateOpen(false)}
        footer={<AdminButton label="Xác nhận" onPress={confirmDate} />}
      >
        <View style={styles.dateRow}>
          <WheelColumn
            label="Ngày"
            items={Array.from({ length: daysInMonth }, (_, i) => ({
              value: i + 1,
              label: String(i + 1).padStart(2, "0"),
            }))}
            selectedValue={Math.min(day, daysInMonth)}
            onChange={setDay}
          />
          <WheelColumn
            label="Tháng"
            items={Array.from({ length: 12 }, (_, i) => ({
              value: i + 1,
              label: `Tháng ${i + 1}`,
            }))}
            selectedValue={month}
            onChange={setMonth}
          />
          <WheelColumn
            label="Năm"
            items={Array.from(
              { length: new Date().getFullYear() - 1949 },
              (_, i) => ({
                value: new Date().getFullYear() - i,
                label: String(new Date().getFullYear() - i),
              }),
            )}
            selectedValue={year}
            onChange={setYear}
          />
        </View>
      </BottomSheetWindow>
      <BottomSheetWindow
        visible={referrerPickerOpen}
        title="Chọn người giới thiệu"
        keyboardAware={false}
        onClose={() => setReferrerPickerOpen(false)}
      >
        <View style={styles.referrerSheet}>
          <AdminSearchField
            value={referrerSearch}
            onChangeText={setReferrerSearch}
            placeholder="Tìm theo tên hoặc SĐT..."
          />
          {referrersQuery.isLoading ? (
            <ActivityIndicator color={Colors.light.primary} />
          ) : (referrersQuery.data?.content ?? []).length === 0 ? (
            <AdminEmptyState message="Không tìm thấy người dùng" />
          ) : (
            (referrersQuery.data?.content ?? []).map((item) => {
              const displayName =
                item.persons?.[0]?.fullName ?? item.phoneNumber;
              return (
                <AdminListRow
                  key={item.userId}
                  title={displayName}
                  subtitle={item.phoneNumber}
                  selected={referrer?.userId === item.userId}
                  onPress={() => {
                    setReferrer({
                      userId: item.userId,
                      displayName,
                      phoneNumber: item.phoneNumber,
                    });
                    setReferrerPickerOpen(false);
                  }}
                />
              );
            })
          )}
        </View>
      </BottomSheetWindow>

      <AdminPickerSheet
        visible={sourcePickerOpen}
        title="Nền tảng tiếp cận"
        // heightRatio={0.8}
        options={LeadAcquisitionSourceContract.options.map((option) => ({
          value: option.code,
          label: option.label,
        }))}
        selectedValue={acquisitionSource}
        onSelect={(value) =>
          setAcquisitionSource(value as LeadAcquisitionSource)
        }
        onClose={() => setSourcePickerOpen(false)}
      />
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
  dateRow: { flexDirection: "row", gap: 8, paddingBottom: 12 },
  referrerSheet: { gap: 12, paddingBottom: 24 },
});
