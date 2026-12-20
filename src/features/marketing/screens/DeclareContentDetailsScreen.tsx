import { contentPeople } from "../domain/contentPeople";
import { toApiContentType } from "../domain/contentType";
import { CONTENT_TITLE_MAX_LENGTH, limitContentTitle } from "../domain/contentTitle";
import { useEffect, useMemo, useRef, useState } from "react";
import { Keyboard, Pressable, StyleSheet, TextInput, View } from "react-native";
import { Plus, Trash } from "reicon-react-native";
import { useRouter } from "expo-router";
import { KeyboardStickyView } from "react-native-keyboard-controller";

import { useAuthStore } from "@/features/authentication/store/auth.store";
import type { PersonSimpleResponse } from "@/features/person";
import { userApi, type UserSimpleResponse } from "@/features/user";
import StackScreenLayout from "@/routes/navigation/layouts/StackScreenLayout";
import { AppIcon } from "@/shared/ui/AppIcon";
import { FloatingActionBar } from "@/shared/ui/FloatingActionBar";
import { ThemedText } from "@/shared/ui/ThemedText";
import { useToast } from "@/shared/ui/Toast";
import {
  AdminButton,
  AdminEmptyState,
  AdminInfoBanner,
  AdminPickerField,
  AdminPickerSheet,
  type PickerOption,
} from "@/shared/ui/admin/AdministrationPrimitives";
import { Colors, activeEffect, hexToRgba, radii, typography } from "@/theme";
import { SocialPlatformBadge } from "../components/SocialPlatformBadge";
import { CONTENT_TYPE_OPTIONS } from "../constants/marketing.constants";
import type { ContentType } from "../domain/marketing.types";
import { useCreateMarketingContent } from "../queries/socialAccountQueries";
import { useDeclareContentDraftStore } from "../store/declareContentDraft.store";

interface ParticipantDraft {
  draftId: string;
  userId: string;
  userLabel: string;
  personId: string;
  personLabel: string;
  persons: PersonSimpleResponse[];
  loadingPersons: boolean;
  personsError: string | null;
}

type UserPickerTarget =
  | { kind: "owner" }
  | { kind: "participant"; draftId: string }
  | null;

function formatUserOption(user: UserSimpleResponse): PickerOption {
  const fullName = user.persons?.[0]?.fullName?.trim();
  const label = fullName || user.phoneNumber || user.userId;
  const description = fullName && user.phoneNumber ? user.phoneNumber : undefined;
  return {
    value: user.userId,
    label,
    description,
  };
}

function formatPersonOption(person: PersonSimpleResponse): PickerOption {
  const description = [person.personCode, person.position?.name]
    .filter(Boolean)
    .join(" · ");
  return {
    value: person.personId,
    label: person.fullName?.trim() || person.personId,
    description: description || undefined,
  };
}

export function DeclareContentDetailsScreen() {
  const router = useRouter();
  const toast = useToast();
  const draft = useDeclareContentDraftStore((s) => s.draft);
  const resetDraft = useDeclareContentDraftStore((s) => s.resetDraft);

  const currentUserId = useAuthStore((s) => s.user?.userId ?? "");
  const currentUserPhone = useAuthStore((s) => s.user?.phoneNumber ?? "");
  const creation = useCreateMarketingContent();

  const [title, setTitle] = useState(limitContentTitle(draft.resolved?.title ?? ""));
  const [ownerId, setOwnerId] = useState(currentUserId);
  const [ownerPersonId, setOwnerPersonId] = useState("");
  const [ownerProfile, setOwnerProfile] = useState<{userId: string; persons: PersonSimpleResponse[]; error?: string} | null>(null);
  const [ownerPersonPickerOpen, setOwnerPersonPickerOpen] = useState(false);
  const [ownerRetry, setOwnerRetry] = useState(0);
  const ownerPersons = ownerProfile?.userId === ownerId ? ownerProfile.persons : [];
  const ownerLoading = !!ownerId && ownerProfile?.userId !== ownerId;
  const ownerPerson = ownerPersons.find(person => person.personId === ownerPersonId);
  useEffect(() => {
    if (!ownerId) return;
    let active = true;
    userApi.get(ownerId).then(detail => {
      if (!active) return;
      const persons = Array.isArray(detail.persons) ? detail.persons : [];
      setOwnerProfile({userId: ownerId, persons});
      setOwnerPersonId(persons.length === 1 ? persons[0].personId : "");
      if (persons.length > 1) setOwnerPersonPickerOpen(true);
    }).catch(() => {
      if (active) setOwnerProfile({userId: ownerId, persons: [], error: "Không thể tải hồ sơ người phụ trách."});
    });
    return () => { active = false; };
  }, [ownerId, ownerRetry]);
  const [ownerLabel, setOwnerLabel] = useState(
    currentUserPhone ? `Tôi (${currentUserPhone})` : "Tôi",
  );
  const [participants, setParticipants] = useState<ParticipantDraft[]>([]);
  const [contentType, setContentType] = useState<ContentType>("reel_shorts");
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const [isInputFocused, setIsInputFocused] = useState(false);

  const [users, setUsers] = useState<UserSimpleResponse[]>([]);
  const [userSearch, setUserSearch] = useState("");
  const [isLoadingUsers, setIsLoadingUsers] = useState(false);
  const [activeUserPickerTarget, setActiveUserPickerTarget] =
    useState<UserPickerTarget>(null);
  const [activePersonPickerDraftId, setActivePersonPickerDraftId] = useState<
    string | null
  >(null);

  const participantCounter = useRef(0);
  const participantsRef = useRef(participants);
  useEffect(() => { participantsRef.current = participants; }, [participants]);

  useEffect(() => {
    let isMounted = true;
    const timer = setTimeout(() => {
      setIsLoadingUsers(true);
      userApi
        .list({
          page: 0,
          size: 50,
          search: userSearch.trim() || undefined,
        })
        .then((res) => {
          if (!isMounted) return;
          setUsers(Array.isArray(res?.content) ? res.content : []);
        })
        .catch(() => {
          if (!isMounted) return;
        })
        .finally(() => {
          if (isMounted) setIsLoadingUsers(false);
        });
    }, 250);

    return () => {
      isMounted = false;
      clearTimeout(timer);
    };
  }, [userSearch]);

  const userOptions = useMemo<PickerOption[]>(() => {
    if (activeUserPickerTarget?.kind === "participant") {
      const targetDraftId = activeUserPickerTarget.draftId;
      const usedByOthers = new Set(
        participants
          .filter((p) => p.draftId !== targetDraftId && p.userId)
          .map((p) => p.userId),
      );
      return users
        .filter((u) => u.userId !== ownerId && !usedByOthers.has(u.userId))
        .map(formatUserOption);
    }
    return users.map(formatUserOption);
  }, [activeUserPickerTarget, ownerId, participants, users]);

  const activePersonDraft = useMemo(
    () =>
      participants.find((p) => p.draftId === activePersonPickerDraftId) ?? null,
    [activePersonPickerDraftId, participants],
  );

  const activePersonOptions = useMemo<PickerOption[]>(
    () => (activePersonDraft ? activePersonDraft.persons.map(formatPersonOption) : []),
    [activePersonDraft],
  );

  const addParticipant = () => {
    participantCounter.current += 1;
    setParticipants((prev) => [
      ...prev,
      {
        draftId: `participant-${participantCounter.current}`,
        userId: "",
        userLabel: "",
        personId: "",
        personLabel: "",
        persons: [],
        loadingPersons: false,
        personsError: null,
      },
    ]);
  };

  const removeParticipant = (draftId: string) => {
    setParticipants((prev) => prev.filter((p) => p.draftId !== draftId));
    if (activePersonPickerDraftId === draftId) {
      setActivePersonPickerDraftId(null);
    }
  };

  const handleSelectParticipantUser = (draftId: string, selectedUserId: string) => {
    const matched = users.find((u) => u.userId === selectedUserId);
    const label = matched
      ? formatUserOption(matched).label
      : selectedUserId;

    setParticipants((prev) =>
      prev.map((p) =>
        p.draftId === draftId
          ? {
              ...p,
              userId: selectedUserId,
              userLabel: label,
              personId: "",
              personLabel: "",
              persons: [],
              loadingPersons: true,
              personsError: null,
            }
          : p,
      ),
    );

    userApi
      .get(selectedUserId)
      .then((detail) => {
        const currentRow = participantsRef.current.find(
          (p) => p.draftId === draftId && p.userId === selectedUserId,
        );
        if (!currentRow) return;

        const persons = Array.isArray(detail?.persons) ? detail.persons : [];
        const single = persons.length === 1 ? persons[0] : null;

        setParticipants((prev) =>
          prev.map((p) =>
            p.draftId === draftId && p.userId === selectedUserId
              ? {
                  ...p,
                  persons,
                  loadingPersons: false,
                  personId: single ? single.personId : "",
                  personLabel: single
                    ? single.fullName?.trim() || single.personId
                    : "",
                }
              : p,
          ),
        );

        if (persons.length >= 2) {
          setActivePersonPickerDraftId(draftId);
        }
      })
      .catch((err) => {
        setParticipants((prev) =>
          prev.map((p) =>
            p.draftId === draftId && p.userId === selectedUserId
              ? {
                  ...p,
                  loadingPersons: false,
                  personsError:
                    err instanceof Error
                      ? err.message
                      : "Không thể tải danh sách hồ sơ cá nhân.",
                }
              : p,
          ),
        );
      });
  };

  const handleSelectParticipantPerson = (draftId: string, personId: string) => {
    setParticipants((prev) =>
      prev.map((p) => {
        if (p.draftId !== draftId) return p;
        const found = p.persons.find((item) => item.personId === personId);
        return {
          ...p,
          personId,
          personLabel: found?.fullName?.trim() || personId,
        };
      }),
    );
  };

  const canSave = Boolean(
    draft.resolved &&
      title.length <= CONTENT_TITLE_MAX_LENGTH &&
      draft.accountId &&
      draft.teamId &&
      ownerId && ownerPerson && !ownerLoading &&
      participants.every(p => p.userId && p.personId && !p.loadingPersons && !p.personsError && p.personId !== ownerPersonId) &&
      new Set(participants.map(p => p.personId)).size === participants.length &&
      !creation.isPending,
  );

  const handleSave = async () => {
    if (!canSave || !draft.resolved) return;
    setError("");
    const people = contentPeople(ownerId, ownerPersonId, participants);
    if (!people) return;
    try {
      await creation.mutateAsync({
        canonicalUrl: draft.resolved.canonicalUrl,
        externalPostId: draft.resolved.externalPostId,
        title: title.trim() || undefined,
        publishedAt: draft.resolved.publishedAt,
        contentType: toApiContentType(contentType),
        marketingTeamId: draft.teamId,
        marketingSocialAccountId: draft.accountId,
        ...people,
        note: note.trim() || undefined,
      });
      toast.show({ message: "Đã lưu nội dung", variant: "success" });
      resetDraft();
      router.dismiss(2);
    } catch {
      setError(
        "Không thể lưu bài. Kiểm tra nhóm, người phụ trách hoặc bài đã được khai báo.",
      );
    }
  };

  if (!draft.resolved) {
    return (
      <StackScreenLayout title="Thông tin nội dung">
        <View style={styles.emptyWrap}>
          <AdminEmptyState message="Chưa có thông tin bài viết. Vui lòng quay lại bước lấy thông tin bài." />
          <AdminButton
            label="Quay lại"
            variant="secondary"
            onPress={() => router.back()}
          />
        </View>
      </StackScreenLayout>
    );
  }

  return (
    <>
      <StackScreenLayout
        keyboardAware
        keyboardBottomOffset={140}
        contentContainerStyle={styles.screenContent}
        title="Thông tin nội dung"
        onBackPress={creation.isPending ? () => {} : () => router.back()}
        floatingContent={
          <KeyboardStickyView
            offset={{ closed: 0, opened: 0 }}
            style={styles.stickyDock}
          >
            <FloatingActionBar
              placement="screen"
              containerStyle={styles.dockedActionBar}
              includeBottomSafeArea={!isInputFocused}
              minBottomInset={isInputFocused ? 8 : 16}
              actions={[
                {
                  label: "Lưu nội dung",
                  requiresNetwork: true,
                  variant: "primary",
                  disabled: !canSave,
                  onPress: () => void handleSave(),
                  loading: creation.isPending,
                },
              ]}
            />
          </KeyboardStickyView>
        }
      >
        <View style={styles.form}>
          {/* Tóm tắt bài đã lấy thông tin */}
          <View style={styles.resolvedCard}>
            <View style={styles.resolvedHeader}>
              {draft.accountPlatform ? (
                <SocialPlatformBadge
                  platform={draft.accountPlatform}
                  shape="rounded"
                  size={38}
                />
              ) : null}
              <View style={styles.resolvedCopy}>
                <ThemedText type="featureLabel" numberOfLines={1}>
                  {draft.accountName || "Kênh đã chọn"}
                </ThemedText>
                <ThemedText type="caption" style={styles.mutedText} numberOfLines={1}>
                  Nhóm: {draft.teamName} · Ngày đăng:{" "}
                  {draft.resolved.publishedAt?.slice(0, 10) || "—"}
                </ThemedText>
              </View>
            </View>
            <ThemedText type="caption" style={styles.mutedText} numberOfLines={2}>
              {draft.resolved.canonicalUrl}
            </ThemedText>
          </View>

          {error ? <AdminInfoBanner tone="warning">{error}</AdminInfoBanner> : null}

          <View style={styles.fieldGroup}>
            <ThemedText type="featureLabel" style={styles.label}>
              Tiêu đề nội dung
            </ThemedText>
            <TextInput
              value={title}
              accessibilityLabel="Tiêu đề nội dung"
              maxLength={CONTENT_TITLE_MAX_LENGTH}
              onChangeText={(value) => setTitle(limitContentTitle(value))}
              onFocus={() => setIsInputFocused(true)}
              onBlur={() => setIsInputFocused(false)}
              placeholder="Nhập tiêu đề nếu cần bổ sung..."
              placeholderTextColor={Colors.light.textSecondary}
              multiline
              scrollEnabled={false}
              textAlignVertical="top"
              style={styles.autoGrowInput}
            />
            <ThemedText type="caption" style={styles.mutedText}>
              {title.length}/{CONTENT_TITLE_MAX_LENGTH} ký tự
            </ThemedText>
          </View>

          <AdminPickerField
            label="Người chịu trách nhiệm chính *"
            valueLabel={ownerLabel}
            placeholder="Chọn người phụ trách"
            onPress={() => {
              Keyboard.dismiss();
              setActiveUserPickerTarget({ kind: "owner" });
            }}
          />

          {ownerId ? <>
            <AdminPickerField label="Hồ sơ người phụ trách chính *"
              valueLabel={ownerLoading ? "Đang tải hồ sơ…" : ownerPerson?.fullName}
              placeholder="Chọn hồ sơ cá nhân"
              onPress={() => { Keyboard.dismiss(); if (!ownerLoading && ownerPersons.length) setOwnerPersonPickerOpen(true); }} />
            {ownerProfile?.userId === ownerId && ownerProfile.error ? <AdminInfoBanner tone="warning">{ownerProfile.error}</AdminInfoBanner> : null}
            {!ownerLoading && !ownerPersons.length ? <AdminInfoBanner tone="warning">Tài khoản chưa có hồ sơ để chọn.</AdminInfoBanner> : null}
            {ownerProfile?.error ? <AdminButton label="Tải lại hồ sơ" onPress={() => { setOwnerProfile(null); setOwnerRetry(n => n + 1); }} /> : null}
          </> : null}
          {/* Người tham gia động giống Lịch học */}
          <View style={styles.participantsHeader}>
            <View style={styles.participantsHeaderCopy}>
              <ThemedText type="title">Người tham gia</ThemedText>
              <ThemedText type="bodySmall" style={styles.mutedText}>
                Thêm thành viên cùng thực hiện nội dung (tùy chọn).
              </ThemedText>
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Thêm người tham gia"
              hitSlop={8}
              onPress={addParticipant}
              style={({ pressed }) => [
                styles.addParticipantButton,
                activeEffect(pressed, "pressedScale"),
              ]}
            >
              <AppIcon icon={<Plus />} size={18} color={Colors.light.primary} />
              <ThemedText type="featureLabel" style={styles.addParticipantText}>
                Thêm người
              </ThemedText>
            </Pressable>
          </View>

          {participants.map((item, index) => (
            <View key={item.draftId} style={styles.participantCard}>
              <View style={styles.participantCardHeader}>
                <ThemedText type="featureLabel">
                  Người tham gia {index + 1}
                </ThemedText>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Xóa người tham gia ${index + 1}`}
                  hitSlop={8}
                  onPress={() => removeParticipant(item.draftId)}
                  style={({ pressed }) => [
                    styles.removeButton,
                    activeEffect(pressed, "pressed"),
                  ]}
                >
                  <AppIcon icon={<Trash />} size={18} color={Colors.light.error} />
                </Pressable>
              </View>

              <AdminPickerField
                label="Tài khoản *"
                valueLabel={item.userLabel || undefined}
                placeholder="Chọn tài khoản"
                onPress={() => {
                  Keyboard.dismiss();
                  setActiveUserPickerTarget({
                    kind: "participant",
                    draftId: item.draftId,
                  });
                }}
              />

              {item.userId ? (
                <>
                  {item.personsError ? (
                    <AdminInfoBanner tone="warning">
                      {item.personsError}
                    </AdminInfoBanner>
                  ) : !item.loadingPersons && item.persons.length === 0 ? (
                    <AdminInfoBanner tone="warning">
                      Tài khoản này chưa liên kết hồ sơ cá nhân nào.
                    </AdminInfoBanner>
                  ) : null}

                  <AdminPickerField
                    label="Hồ sơ cá nhân *"
                    valueLabel={
                      item.loadingPersons
                        ? "Đang tải hồ sơ cá nhân..."
                        : item.personLabel || undefined
                    }
                    placeholder="Chọn hồ sơ cá nhân"
                    onPress={() => {
                      if (!item.loadingPersons && item.persons.length > 0) {
                        setActivePersonPickerDraftId(item.draftId);
                      }
                    }}
                  />
                </>
              ) : null}
            </View>
          ))}

          <View style={styles.fieldGroup}>
            <ThemedText type="featureLabel" style={styles.label}>
              Loại nội dung
            </ThemedText>
            <View style={styles.chipsWrap}>
              {CONTENT_TYPE_OPTIONS.map((option) => {
                const selected = option.value === contentType;
                return (
                  <Pressable
                    key={option.value}
                    accessibilityRole="button"
                    accessibilityState={{ selected }}
                    onPress={() => setContentType(option.value)}
                    style={({ pressed }) => [
                      styles.typeChip,
                      selected && styles.typeChipSelected,
                      activeEffect(pressed, "pressedScale"),
                    ]}
                  >
                    <ThemedText
                      type="bodySmall"
                      style={
                        selected
                          ? styles.typeChipTextSelected
                          : styles.typeChipText
                      }
                    >
                      {option.label}
                    </ThemedText>
                  </Pressable>
                );
              })}
            </View>
          </View>

          <View style={styles.fieldGroup}>
            <ThemedText type="featureLabel" style={styles.label}>
              Ghi chú (không bắt buộc)
            </ThemedText>
            <TextInput
              value={note}
              onChangeText={setNote}
              onFocus={() => setIsInputFocused(true)}
              onBlur={() => setIsInputFocused(false)}
              placeholder="Thông tin bổ sung..."
              placeholderTextColor={Colors.light.textSecondary}
              multiline
              scrollEnabled={false}
              textAlignVertical="top"
              style={[styles.autoGrowInput, styles.multilineMinHeight]}
            />
          </View>
        </View>
      </StackScreenLayout>

      <AdminPickerSheet
        visible={activeUserPickerTarget !== null}
        title={
          activeUserPickerTarget?.kind === "owner"
            ? "Người chịu trách nhiệm chính"
            : "Chọn tài khoản tham gia"
        }
        options={userOptions}
        selectedValue={
          activeUserPickerTarget?.kind === "owner"
            ? ownerId
            : participants.find(
                (p) => p.draftId === activeUserPickerTarget?.draftId,
              )?.userId
        }
        searchable
        searchPlaceholder="Tìm theo tên hoặc số điện thoại..."
        searchValue={userSearch}
        onSearchChange={setUserSearch}
        loading={isLoadingUsers}
        onSelect={(value) => {
          if (activeUserPickerTarget?.kind === "owner") {
            const found = users.find((u) => u.userId === value);
            setOwnerId(value);
            setOwnerPersonId("");
            setOwnerProfile(null);
            setOwnerLabel(found ? formatUserOption(found).label : value);
            setParticipants((prev) => prev.filter((p) => p.userId !== value));
          } else if (activeUserPickerTarget?.kind === "participant") {
            handleSelectParticipantUser(activeUserPickerTarget.draftId, value);
          }
        }}
        onClose={() => setActiveUserPickerTarget(null)}
      />

      <AdminPickerSheet visible={ownerPersonPickerOpen} title="Hồ sơ người phụ trách chính"
        options={ownerPersons.map(formatPersonOption)} selectedValue={ownerPersonId}
        onSelect={value => { setOwnerPersonId(value); setParticipants(rows => rows.filter(row => row.personId !== value)); }}
        onClose={() => setOwnerPersonPickerOpen(false)} />
      <AdminPickerSheet
        visible={activePersonPickerDraftId !== null}
        title="Chọn hồ sơ cá nhân"
        options={activePersonOptions}
        selectedValue={activePersonDraft?.personId}
        loading={activePersonDraft?.loadingPersons}
        onSelect={(value) => {
          if (activePersonPickerDraftId) {
            handleSelectParticipantPerson(activePersonPickerDraftId, value);
          }
        }}
        onClose={() => setActivePersonPickerDraftId(null)}
      />
    </>
  );
}

const styles = StyleSheet.create({
  screenContent: {
    paddingTop: 12,
    paddingHorizontal: 16,
    paddingBottom: 140,
  },
  emptyWrap: {
    padding: 16,
    gap: 12,
  },
  stickyDock: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 20,
  },
  dockedActionBar: {
    position: "relative",
  },
  form: {
    gap: 16,
  },
  resolvedCard: {
    backgroundColor: Colors.light.surface,
    borderRadius: radii.lg,
    borderCurve: "continuous",
    borderWidth: 1,
    borderColor: hexToRgba(Colors.light.divider, 0.7),
    padding: 14,
    gap: 8,
  },
  resolvedHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  resolvedCopy: {
    flex: 1,
    gap: 2,
  },
  mutedText: {
    color: Colors.light.textSecondary,
  },
  fieldGroup: {
    gap: 8,
  },
  label: {
    color: Colors.light.text,
  },
  autoGrowInput: {
    minHeight: 46,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: hexToRgba(Colors.light.divider, 0.9),
    backgroundColor: Colors.light.surface,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontFamily: typography.bodySmall.fontFamily,
    fontSize: 14,
    lineHeight: 20,
    color: Colors.light.text,
  },
  multilineMinHeight: {
    minHeight: 86,
  },
  participantsHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },
  participantsHeaderCopy: {
    flex: 1,
    gap: 2,
  },
  addParticipantButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: radii.pill,
    backgroundColor: hexToRgba(Colors.light.primary, 0.08),
  },
  addParticipantText: {
    color: Colors.light.primary,
  },
  participantCard: {
    backgroundColor: Colors.light.surface,
    borderRadius: radii.lg,
    borderCurve: "continuous",
    borderWidth: 1,
    borderColor: hexToRgba(Colors.light.divider, 0.75),
    padding: 14,
    gap: 12,
  },
  participantCardHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  removeButton: {
    padding: 6,
  },
  chipsWrap: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  typeChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: hexToRgba(Colors.light.divider, 0.9),
    backgroundColor: Colors.light.surface,
  },
  typeChipSelected: {
    borderColor: Colors.light.primary,
    backgroundColor: hexToRgba(Colors.light.primary, 0.08),
  },
  typeChipText: {
    color: Colors.light.text,
  },
  typeChipTextSelected: {
    color: Colors.light.primary,
    fontWeight: "600",
  },
});
