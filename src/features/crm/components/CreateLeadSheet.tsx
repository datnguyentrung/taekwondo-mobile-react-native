import { useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  StyleSheet,
  View,
} from "react-native";

import {
  type LeadAcquisitionSource,
  LeadAcquisitionSourceContract,
} from "@/contract/java-enums";
import { useAuthStore } from "@/features/authentication/store/auth.store";
import { BottomSheetWindow } from "@/shared/ui/BottomSheetWindow";
import {
  AdminButton,
  AdminChip,
  AdminField,
  AdminListRow,
  AdminPickerField,
  AdminPickerSheet,
  AdminSearchField,
} from "@/shared/ui/admin/AdministrationPrimitives";
import { ThemedText } from "@/shared/ui/ThemedText";
import { useToast } from "@/shared/ui/Toast";
import { Colors, fontFamilies, hexToRgba, radii } from "@/theme";

import type { ReferrerOption } from "../api/crm.api";
import {
  useCreateLeadMutation,
  useLeadReferrersQuery,
} from "../queries/crm.queries";

export const DEFAULT_PARENT_WISHES = [
  "Rèn luyện sức khỏe",
  "Tăng sự tự tin",
  "Rèn tính kỷ luật",
  "Học kỹ năng tự vệ",
] as const;

export function buildLeadNote(
  selectedWishes: readonly string[],
  otherWish: string,
): string | null {
  const lines: string[] = [];
  for (const wish of DEFAULT_PARENT_WISHES) {
    if (selectedWishes.includes(wish)) {
      lines.push(wish);
    }
  }
  const trimmedOther = otherWish.trim();
  if (trimmedOther.length > 0) {
    lines.push(`Khác: ${trimmedOther}`);
  }
  if (lines.length === 0) return null;
  return lines.join("\n").slice(0, 1000);
}

export function normalizePhoneNumber(raw: string): string {
  return raw.replace(/[^\d+]/g, "").slice(0, 20);
}

type CreateLeadSheetProps = {
  visible: boolean;
  onClose: () => void;
};

export function CreateLeadSheet({ visible, onClose }: CreateLeadSheetProps) {
  const toast = useToast();
  const currentUser = useAuthStore((s) => s.user);
  const createMutation = useCreateLeadMutation();

  const [fullName, setFullName] = useState("");
  const [birthDate, setBirthDate] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [selectedWishes, setSelectedWishes] = useState<string[]>([]);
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
  const [referrerPage, setReferrerPage] = useState(0);

  useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedReferrerSearch(referrerSearch);
      setReferrerPage(0);
    }, 300);
    return () => clearTimeout(t);
  }, [referrerSearch]);

  const referrersQuery = useLeadReferrersQuery({
    search: debouncedReferrerSearch,
    page: referrerPage,
    size: 20,
    enabled: visible && referrerPickerOpen,
  });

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
  };

  const handleSubmit = async () => {
    const trimmedName = fullName.trim();
    const normalizedPhone = normalizePhoneNumber(phoneNumber);
    const trimmedBirth = birthDate.trim();

    if (!trimmedName || trimmedName.length > 100) {
      toast.show({
        message: "Vui lòng nhập họ tên hợp lệ (tối đa 100 ký tự).",
        variant: "error",
      });
      return;
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(trimmedBirth) || trimmedBirth > todayIso) {
      toast.show({
        message: "Ngày sinh phải đúng định dạng YYYY-MM-DD và không lớn hơn hôm nay.",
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
      resetForm();
      onClose();
    } catch {
      toast.show({
        message: "Không thể lưu ghi danh. Vui lòng thử lại.",
        variant: "error",
      });
    }
  };

  return (
    <>
      <BottomSheetWindow visible={visible} onClose={onClose} title="Thêm ghi danh" footer={<View style={styles.footer}><AdminButton label="Hoàn tác" variant="secondary" disabled={createMutation.isPending} onPress={resetForm} style={styles.footerButton} /><AdminButton label="Lưu ghi danh" loading={createMutation.isPending} onPress={() => void handleSubmit()} style={styles.footerButton} /></View>}>
      <View style={styles.form}>
        <AdminField label="Họ tên *" value={fullName} onChangeText={setFullName} placeholder="Nhập họ và tên" />

        <View style={styles.field}>
          <AdminField label="Ngày sinh *" value={birthDate} onChangeText={setBirthDate} placeholder="2018-05-12" helper="Định dạng YYYY-MM-DD" />
        </View>

        <View style={styles.field}>
          <AdminField label="Số điện thoại *" value={phoneNumber} onChangeText={setPhoneNumber} keyboardType="phone-pad" placeholder="0912345678" />
        </View>

        <View style={styles.field}>
          <ThemedText style={styles.label}>Mong muốn phụ huynh</ThemedText>
          <View style={styles.chipsWrap}>
            {DEFAULT_PARENT_WISHES.map((wish) => {
              const active = selectedWishes.includes(wish);
              return (
                <AdminChip key={wish} label={wish} selected={active} onPress={() => toggleWish(wish)} />
              );
            })}
          </View>
        </View>

        <View style={styles.field}>
          <AdminField label="Mong muốn khác" value={otherWish} onChangeText={setOtherWish} placeholder="Nhập mong muốn khác" />
        </View>

        <View style={styles.field}>
          <AdminPickerField label="Người giới thiệu" valueLabel={referrer?.displayName} placeholder="Chọn người giới thiệu" onPress={() => setReferrerPickerOpen(true)} />
        </View>

        <View style={styles.field}>
          <AdminPickerField label="Nền tảng tiếp cận" valueLabel={LeadAcquisitionSourceContract.getLabel(acquisitionSource)} placeholder="Chọn nền tảng" onPress={() => setSourcePickerOpen(true)} />
        </View>

      </View>
      </BottomSheetWindow>
      <BottomSheetWindow visible={referrerPickerOpen} title="Chọn người giới thiệu" onClose={() => setReferrerPickerOpen(false)}><View style={styles.referrerSheet}><AdminSearchField value={referrerSearch} onChangeText={setReferrerSearch} placeholder="Tìm theo tên hoặc SĐT..." />{referrersQuery.isLoading ? <ActivityIndicator color={Colors.light.primary} /> : <FlatList data={referrersQuery.data?.content ?? []} keyExtractor={(item) => item.userId} renderItem={({ item }) => <AdminListRow title={item.displayName} subtitle={item.phoneNumber} selected={referrer?.userId === item.userId} onPress={() => { setReferrer(item); setReferrerPickerOpen(false); }} />} />}</View></BottomSheetWindow>
      <AdminPickerSheet visible={sourcePickerOpen} title="Nền tảng tiếp cận" options={LeadAcquisitionSourceContract.options.map((option) => ({ value: option.code, label: option.label }))} selectedValue={acquisitionSource} onSelect={(value) => setAcquisitionSource(value as LeadAcquisitionSource)} onClose={() => setSourcePickerOpen(false)} />
    </>
  );
}

const styles = StyleSheet.create({
  form: { gap: 12, paddingBottom: 24 },
  footer: { flexDirection: "row", gap: 10 },
  footerButton: { flex: 1 },
  referrerSheet: { flex: 1, gap: 12 },
  field: { gap: 6 },
  label: { fontWeight: "600", color: Colors.light.text },
  input: {
    borderWidth: 1,
    borderColor: Colors.light.divider,
    borderRadius: radii.md,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontFamily: fontFamilies.robotoRegular,
    fontSize: 15,
    color: Colors.light.text,
    backgroundColor: Colors.light.surface,
  },
  selector: {
    borderWidth: 1,
    borderColor: Colors.light.divider,
    borderRadius: radii.md,
    paddingHorizontal: 12,
    paddingVertical: 12,
    backgroundColor: Colors.light.surface,
  },
  chipsWrap: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: {
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: Colors.light.divider,
    backgroundColor: Colors.light.surface,
  },
  chipActive: {
    borderColor: Colors.light.primary,
    backgroundColor: hexToRgba(Colors.light.primary, 0.1),
  },
  chipText: { color: Colors.light.text },
  chipTextActive: { color: Colors.light.primary, fontWeight: "700" },
  submitBtn: {
    marginTop: 8,
    backgroundColor: Colors.light.primary,
    borderRadius: radii.md,
    paddingVertical: 14,
    alignItems: "center",
  },
  submitDisabled: { opacity: 0.6 },
  submitText: { color: Colors.light.surface, fontWeight: "700" },
  overlaySheet: {
    flex: 1,
    backgroundColor: Colors.light.surface,
    padding: 16,
    gap: 12,
  },
  overlayHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  linkText: { color: Colors.light.primary, fontWeight: "600" },
  errorText: { color: Colors.light.primary, paddingVertical: 12 },
  pickerRow: {
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: Colors.light.divider,
    gap: 2,
  },
  pickerTitle: { fontWeight: "600" },
  mutedText: { color: Colors.light.textSecondary },
  loadMoreBtn: { paddingVertical: 12, alignItems: "center" },
});
