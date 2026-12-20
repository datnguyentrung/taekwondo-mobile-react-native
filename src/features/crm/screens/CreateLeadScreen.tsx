import { useRouter } from "expo-router";
import { useEffect, useMemo, useState } from "react";
import { ActivityIndicator, StyleSheet, View } from "react-native";

import {
  type LeadAcquisitionSource,
  LeadAcquisitionSourceContract,
  type LeadStatus,
  LeadStatusContract,
} from "@/contract/java-enums";
import { useAuthStore } from "@/features/authentication/store/auth.store";
import { WheelColumn } from "@/features/person/components/PersonCreateSheet";
import { useUsers } from "@/features/user/queries/userQueries";
import { getApiErrorMessage } from "@/infrastructure/http/httpError";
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
import { LeadDetailSkeleton } from "@/features/crm/components/CrmSkeletons";
import { BottomSheetWindow } from "@/shared/ui/BottomSheetWindow";
import { FloatingActionBar } from "@/shared/ui/FloatingActionBar";
import { useToast } from "@/shared/ui/Toast";
import { Colors } from "@/theme";

import type { LeadDetail, ReferrerOption } from "../api/crm.api";
import {
  buildLeadNote,
  DEFAULT_PARENT_WISHES,
  ParentWishesField,
  parseLeadNote,
} from "../components/ParentWishesField";
import { getLeadStatusBadge } from "../domain/leadList.domain";
import {
  useCreateLeadMutation,
  useLeadDetailQuery,
  useUpdateLeadMutation,
} from "../queries/crm.queries";

export { buildLeadNote, DEFAULT_PARENT_WISHES };

export function normalizePhoneNumber(raw: string): string {
  return raw.replace(/[^\d+]/g, "").slice(0, 20);
}

export interface CreateLeadScreenProps {
  leadId?: string;
}

export function CreateLeadScreen({ leadId }: CreateLeadScreenProps) {
  const isEditing = Boolean(leadId);
  const router = useRouter();
  const toast = useToast();
  const currentUser = useAuthStore((s) => s.user);
  const createMutation = useCreateLeadMutation();
  const updateMutation = useUpdateLeadMutation();
  const detailQuery = useLeadDetailQuery(leadId ?? "");
  const isSubmitting = createMutation.isPending || updateMutation.isPending;

  const [hydratedLeadId, setHydratedLeadId] = useState<string | null>(null);
  const [fullName, setFullName] = useState("");
  const [birthDate, setBirthDate] = useState("");
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<LeadStatus>("NEW");
  const [statusPickerOpen, setStatusPickerOpen] = useState(false);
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
  const [referrerPerson, setReferrerPerson] = useState<{
    personId: string;
    fullName: string;
  } | null>(null);

  const [referrerPickerOpen, setReferrerPickerOpen] = useState(false);
  const [referrerPersonPickerOpen, setReferrerPersonPickerOpen] = useState(false);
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
      ? { search: debouncedReferrerSearch.trim() }
      : undefined,
  );

  const todayIso = useMemo(() => new Date().toISOString().slice(0, 10), []);

  const hasChanges = useMemo(() => {
    if (!isEditing || !detailQuery.data) return true;
    const original = detailQuery.data;
    const currentNote = buildLeadNote(selectedWishes, otherWish, otherSelected) ?? "";
    const originalNote = original.note?.trim() ?? "";

    return (
      fullName.trim() !== (original.fullName ?? "").trim() ||
      birthDate.trim() !== (original.birthDate ?? "").trim() ||
      normalizePhoneNumber(phoneNumber) !==
        normalizePhoneNumber(original.phoneNumber ?? "") ||
      email.trim() !== (original.email ?? "").trim() ||
      status !== (original.status ?? "NEW") ||
      currentNote !== originalNote ||
      acquisitionSource !== (original.acquisitionSource ?? "DIRECT") ||
      (referrer?.userId ?? null) !== (original.referredByUserId ?? null)
    );
  }, [
    acquisitionSource,
    birthDate,
    detailQuery.data,
    email,
    fullName,
    isEditing,
    otherSelected,
    otherWish,
    phoneNumber,
    referrer?.userId,
    selectedWishes,
    status,
  ]);

  const applyLeadSnapshot = (lead: LeadDetail) => {
    setFullName(lead.fullName ?? "");
    setBirthDate(lead.birthDate ?? "");
    setPhoneNumber(lead.phoneNumber ?? "");
    setEmail(lead.email ?? "");
    setStatus(lead.status ?? "NEW");
    setReferrer(
      lead.referredByUserId
        ? {
            userId: lead.referredByUserId,
            displayName:
              referrersQuery.items.find(
                (u) => u.userId === lead.referredByUserId,
              )?.persons?.[0]?.fullName ??
              (lead.referredByUserId === currentUser?.userId
                ? "Tôi"
                : lead.referredByUserId),
            phoneNumber: null,
          }
        : null,
    );
    setReferrerPerson(
      lead.referredByPersonId
        ? {
            personId: lead.referredByPersonId,
            fullName:
              referrersQuery.items
                .find((u) => u.userId === lead.referredByUserId)
                ?.persons?.find((p) => p.personId === lead.referredByPersonId)
                ?.fullName ?? lead.referredByPersonId,
          }
        : null,
    );
    const parsed = parseLeadNote(lead.note);
    setSelectedWishes(parsed.selectedWishes);
    setOtherSelected(parsed.otherSelected);
    setOtherWish(parsed.otherWish);
    setAcquisitionSource(lead.acquisitionSource ?? "DIRECT");
  };

  useEffect(() => {
    if (!isEditing || !detailQuery.data) return;
    if (hydratedLeadId === detailQuery.data.leadId) return;
    applyLeadSnapshot(detailQuery.data);
    setHydratedLeadId(detailQuery.data.leadId);
  }, [detailQuery.data, hydratedLeadId, isEditing]);

  const toggleWish = (wish: string) => {
    setSelectedWishes((prev) =>
      prev.includes(wish) ? prev.filter((w) => w !== wish) : [...prev, wish],
    );
  };

  const resetForm = () => {
    if (isEditing && detailQuery.data) {
      applyLeadSnapshot(detailQuery.data);
      toast.show({ message: "Đã hoàn tác thay đổi.", variant: "info" });
      return;
    }
    setFullName("");
    setBirthDate("");
    setPhoneNumber("");
    setEmail("");
    setStatus("NEW");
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
      const noteValue = buildLeadNote(selectedWishes, otherWish, otherSelected);
      if (isEditing && leadId && detailQuery.data) {
        const existing = detailQuery.data;
        await updateMutation.mutateAsync({
          leadId,
          payload: {
            fullName: trimmedName,
            birthDate: trimmedBirth,
            phoneNumber: normalizedPhone,
            email: email.trim() || null,
            status,
            assignedUserId: existing.assignedUserId,
            nextFollowUpAt: existing.nextFollowUpAt,
            lastContactedAt: existing.lastContactedAt,
            note: noteValue,
            referredByUserId: referrer?.userId ?? null,
            referredByPersonId: referrerPerson?.personId ?? null,
            convertedPersonId: existing.convertedPersonId,
            convertedAt: existing.convertedAt,
            acquisitionSource,
            marketingContentId: existing.marketingContentId,
          },
        });
        toast.show({ message: "Đã cập nhật ghi danh.", variant: "success" });
      } else {
        await createMutation.mutateAsync({
          fullName: trimmedName,
          birthDate: trimmedBirth,
          phoneNumber: normalizedPhone,
          email: email.trim() || null,
          status: "NEW",
          note: noteValue,
          referredByUserId: referrer?.userId ?? null,
          referredByPersonId: referrerPerson?.personId ?? null,
          acquisitionSource,
        });
        toast.show({ message: "Đã thêm ghi danh mới.", variant: "success" });
      }
      router.back();
    } catch (error) {
      toast.show({
        message: getApiErrorMessage(
          error,
          "Không thể lưu ghi danh. Vui lòng thử lại.",
        ),
        variant: "error",
      });
    }
  };

  return (
    <>
      <StackScreenLayout
        title={isEditing ? "Chỉnh sửa ghi danh" : "Thêm ghi danh"}
        keyboardAware
        refreshEnabled={false}
        floatingContent={
          <FloatingActionBar
            actions={[
              {
                label: "Hoàn tác",
                variant: "secondary",
                disabled:
                  isSubmitting ||
                  (isEditing && (detailQuery.isLoading || !hasChanges)),
                onPress: resetForm,
              },
              {
                label: isEditing ? "Lưu thay đổi" : "Lưu ghi danh",
                requiresNetwork: true,
                variant: "primary",
                loading: isSubmitting,
                disabled:
                  isSubmitting ||
                  (isEditing && (detailQuery.isLoading || !hasChanges)),
                onPress: () => void handleSubmit(),
              },
            ]}
          />
        }
      >
        {isEditing && detailQuery.isLoading ? (
          <View style={styles.content}>
            <LeadDetailSkeleton />
          </View>
        ) : (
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

          <AdminField
            label="Email"
            value={email}
            onChangeText={setEmail}
            placeholder="example@email.com"
            keyboardType="email-address"
          />

          {isEditing ? (
            <AdminPickerField
              label="Trạng thái"
              valueLabel={getLeadStatusBadge(status).label}
              placeholder="Chọn trạng thái"
              onPress={() => setStatusPickerOpen(true)}
            />
          ) : null}

          <ParentWishesField
            selectedWishes={selectedWishes}
            onToggleWish={toggleWish}
            otherSelected={otherSelected}
            onToggleOther={() => setOtherSelected((prev) => !prev)}
            otherWish={otherWish}
            onChangeOtherWish={setOtherWish}
          />

          <AdminPickerField
            label="Tài khoản người giới thiệu"
            valueLabel={referrer?.displayName}
            placeholder="Chọn tài khoản người giới thiệu"
            onPress={() => setReferrerPickerOpen(true)}
          />

          <AdminPickerField
            label="Hồ sơ người giới thiệu"
            valueLabel={referrerPerson?.fullName}
            placeholder={
              referrer
                ? "Chọn hồ sơ người giới thiệu"
                : "Chọn tài khoản người giới thiệu trước"
            }
            onPress={() => {
              if (!referrer) return;
              setReferrerPersonPickerOpen(true);
            }}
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
        )}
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
        title="Chọn tài khoản người giới thiệu"
        keyboardAware={false}
        onClose={() => setReferrerPickerOpen(false)}
      >
        <View style={styles.referrerSheet}>
          <AdminSearchField
            value={referrerSearch}
            onChangeText={setReferrerSearch}
            placeholder="Tìm theo tên hoặc SĐT..."
          />
          {referrersQuery.isInitialLoading ? (
            <ActivityIndicator color={Colors.light.primary} />
          ) : referrersQuery.items.length === 0 ? (
            <AdminEmptyState message="Không tìm thấy người dùng" />
          ) : (
            referrersQuery.items.map((item) => {
              const displayName =
                item.persons?.[0]?.fullName ?? item.phoneNumber;
              return (
                <AdminListRow
                  key={item.userId}
                  title={displayName}
                  subtitle={item.phoneNumber}
                  selected={referrer?.userId === item.userId}
                  onPress={() => {
                    const persons = item.persons ?? [];
                    setReferrer({
                      userId: item.userId,
                      displayName,
                      phoneNumber: item.phoneNumber,
                    });
                    setReferrerPickerOpen(false);
                    if (persons.length === 1) {
                      setReferrerPerson({
                        personId: persons[0].personId,
                        fullName: persons[0].fullName,
                      });
                    } else if (persons.length > 1) {
                      setReferrerPerson(null);
                      setReferrerPersonPickerOpen(true);
                    } else {
                      setReferrerPerson(null);
                    }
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

      <AdminPickerSheet
        visible={statusPickerOpen}
        title="Trạng thái ghi danh"
        options={LeadStatusContract.options.map((option) => ({
          value: option.code,
          label: getLeadStatusBadge(option.code).label,
        }))}
        selectedValue={status}
        onSelect={(value) => setStatus(value as LeadStatus)}
        onClose={() => setStatusPickerOpen(false)}
      />
      <AdminPickerSheet
        visible={referrerPersonPickerOpen}
        title="Chọn hồ sơ người giới thiệu"
        options={(
          referrersQuery.items.find(
            (u) => u.userId === referrer?.userId,
          )?.persons ?? []
        ).map((p) => ({
          value: p.personId,
          label: p.fullName,
        }))}
        selectedValue={referrerPerson?.personId}
        onSelect={(personId) => {
          const matched = referrersQuery.items
            .find((u) => u.userId === referrer?.userId)
            ?.persons?.find((p) => p.personId === personId);
          setReferrerPerson(
            matched
              ? { personId: matched.personId, fullName: matched.fullName }
              : null,
          );
          setReferrerPersonPickerOpen(false);
        }}
        onClose={() => setReferrerPersonPickerOpen(false)}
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
