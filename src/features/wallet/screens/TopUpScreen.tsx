import { useEffect, useMemo, useState } from "react";
import * as ImagePicker from "expo-image-picker";
import { useRouter } from "expo-router";
import { BackHandler, Keyboard, Pressable, StyleSheet, View } from "react-native";
import { WalletDetailSkeleton } from "../components/WalletSkeletons";
import { KeyboardStickyView } from "react-native-keyboard-controller";

import { Permission, useCan } from "@/features/authorization";
import { selectCurrentPersonId, selectCurrentUserId, useAuthStore } from "@/features/authentication/store/auth.store";
import { BeltLabel, PersonStatusLabel } from "@/features/person/constants/person.constants";
import { useWalletPerson } from "../hooks/useWalletPerson";
import type { StudentRouteProps, StudentSummaryView } from "@/features/student-commerce/types";
import { getApiErrorCode, getApiErrorMessage, getHttpErrorStatus } from "@/infrastructure/http/httpError";
import type { MobileUploadFile } from "@/infrastructure/http/http.types";
import { useScreenRefresh } from "@/infrastructure/query/useScreenRefresh";
import StackScreenLayout from "@/routes/navigation/layouts/StackScreenLayout";
import { AmountSuggestionBar } from "@/shared/ui/AmountSuggestionBar";
import { ConfirmationDialog } from "@/shared/ui/ConfirmationDialog";
import { FloatingActionBar } from "@/shared/ui/FloatingActionBar";
import { ThemedText } from "@/shared/ui/ThemedText";
import { useToast } from "@/shared/ui/Toast";
import { formatVnd, formatVndInWords, parseRawNumber } from "@/shared/utils/currency";
import { Colors } from "@/theme";
import type { WalletTopUpMode, WalletTopUpRequestResponse } from "../api/wallet-top-up-request.dto";
import { TopUpAmountStep } from "../components/TopUpAmountStep";
import { TopUpProofStep } from "../components/TopUpProofStep";
import { useMyTopUpRequests, useSubmitTopUpRequest } from "../queries/walletTopUpRequestQueries";
import { useWalletByPerson } from "../queries/walletQueries";

const MAX_TOP_UP = 100_000_000;
const MAX_PROOF_BYTES = 5 * 1024 * 1024;

type TopUpScreenProps = StudentRouteProps & { mode?: WalletTopUpMode };

const statusLabel: Record<WalletTopUpRequestResponse["status"], string> = {
  DRAFT: "Bản nháp",
  PENDING: "Chờ đối soát",
  APPROVED: "Đã duyệt",
  REJECTED: "Đã từ chối",
};

export function TopUpScreen({ studentCode, mode = "GUARDIAN_REQUEST" }: TopUpScreenProps) {
  const router = useRouter();
  const toast = useToast();
  const currentUserId = useAuthStore(selectCurrentUserId);
  const activePersonId = useAuthStore(selectCurrentPersonId);
  const targetPersonId = studentCode ?? activePersonId ?? undefined;
  const isDirect = mode === "STAFF_DIRECT";
  const canCreate = useCan(isDirect ? Permission.WALLET_TOP_UP_DIRECT_CREATE : Permission.WALLET_TOP_UP_REQUEST_CREATE);
  const personQuery = useWalletPerson(studentCode, studentCode ? "admin-student" : "account", canCreate);
  const walletQuery = useWalletByPerson(canCreate ? personQuery.data?.personId : undefined);
  const myRequests = useMyTopUpRequests(!isDirect && canCreate);
  const submitTopUp = useSubmitTopUpRequest();
  const { refreshing, onRefresh } = useScreenRefresh([
    personQuery.personIdentifier ? personQuery : null,
    ...(studentCode && personQuery.data ? [walletQuery] : []),
    ...(!isDirect ? [myRequests] : []),
  ]);

  const [step, setStep] = useState<1 | 2>(1);
  const [amountInput, setAmountInput] = useState("");
  const [isAmountFocused, setIsAmountFocused] = useState(false);
  const [note, setNote] = useState("");
  const [transferImage, setTransferImage] = useState<ImagePicker.ImagePickerAsset>();
  const [confirmVisible, setConfirmVisible] = useState(false);
  const [lastResult, setLastResult] = useState<WalletTopUpRequestResponse | null>(null);

  useEffect(() => {
    if (step !== 2) return undefined;
    const subscription = BackHandler.addEventListener("hardwareBackPress", () => {
      setStep(1);
      return true;
    });
    return () => subscription.remove();
  }, [step]);

  const student = useMemo<StudentSummaryView | null>(() => {
    const person = personQuery.data;
    if (!person) return null;
    return {
      personId: person.personId,
      personCode: person.personCode || person.personId.substring(0, 8).toUpperCase(),
      fullName: person.fullName,
      birthDate: person.birthDate,
      beltLabel: BeltLabel[person.currentBelt] || person.currentBelt || "Chưa có đai",
      statusLabel: PersonStatusLabel[person.status] || person.status || "Đang hoạt động",
      faceImagePath: person.faceImagePath,
      gender: person.gender,
    };
  }, [personQuery.data]);

  const balance = walletQuery.data?.balance ?? 0;
  const amount = parseRawNumber(amountInput);
  const amountInWords = useMemo(() => formatVndInWords(amount), [amount]);
  const isLoading = personQuery.isLoading || walletQuery.isLoading;
  const hasLoadError = personQuery.isError || walletQuery.isError;
  const isActiveStudent = personQuery.data?.status === "ACTIVE";
  const latestRequest = useMemo(
    () => myRequests.data?.content.find((request) => request.personId === targetPersonId) ?? lastResult,
    [lastResult, myRequests.data?.content, targetPersonId],
  );

  const pickTransferImage = async () => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      toast.show({ message: "Vui lòng cấp quyền thư viện để chọn ảnh chuyển khoản.", variant: "warning" });
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      allowsEditing: false,
      quality: 0.8,
    });
    const asset = result.canceled ? undefined : result.assets[0];
    if (!asset) return;
    if (asset.fileSize && asset.fileSize > MAX_PROOF_BYTES) {
      toast.show({ message: "Ảnh chứng từ không được vượt quá 5 MB.", variant: "warning" });
      return;
    }
    if (asset.mimeType && asset.mimeType !== "image/jpeg" && asset.mimeType !== "image/png") {
      toast.show({ message: "Chỉ chấp nhận ảnh JPG hoặc PNG.", variant: "warning" });
      return;
    }
    setTransferImage(asset);
  };

  const submit = async () => {
    if (!student || !currentUserId || !transferImage || amount <= 0 || amount > MAX_TOP_UP) return;
    const mimeType = transferImage.mimeType === "image/png" ? "image/png" : "image/jpeg";
    const proof: MobileUploadFile = {
      uri: transferImage.uri,
      name: transferImage.fileName || `chung-tu.${mimeType === "image/png" ? "png" : "jpg"}`,
      type: mimeType,
    };
    try {
      const result = await submitTopUp.mutateAsync({
        userId: currentUserId,
        personId: student.personId,
        mode,
        amount,
        note: note.trim(),
        proof,
      });
      setLastResult(result);
      toast.show({
        message: result.status === "APPROVED"
          ? "Đã nạp tiền vào ví học viên."
          : "Đã gửi yêu cầu nạp tiền để đối soát.",
        variant: "success",
      });
      setAmountInput("");
      setNote("");
      setTransferImage(undefined);
      setStep(1);
    } catch (error) {
      const status = getHttpErrorStatus(error);
      const errorCode = getApiErrorCode(error);
      const proofUploadFailed = errorCode === "SUPABASE_STORAGE_UPLOAD_FAILED"
        || errorCode === "SUPABASE_STORAGE_UNAVAILABLE"
        || errorCode === "SUPABASE_STORAGE_NOT_CONFIGURED";
      toast.show({
        message: proofUploadFailed
          ? "Không thể tải ảnh chứng từ lên hệ thống. Yêu cầu đang ở bản nháp, chưa cộng tiền vào ví. Vui lòng thử lại."
          : status === null
          ? "Chưa xác định được kết quả. Yêu cầu đã được lưu để kiểm tra và thử lại cùng mã."
          : getApiErrorMessage(error, "Không thể gửi yêu cầu nạp tiền."),
        variant: proofUploadFailed || status === null ? "warning" : "error",
      });
    } finally {
      setConfirmVisible(false);
    }
  };

  if (!canCreate) {
    return (
      <StackScreenLayout title="Nạp tiền" contentContainerStyle={styles.scrollCenter}>
        <View style={styles.center}>
          <ThemedText type="bodySmall" style={styles.blackText}>
            Bạn không có quyền thực hiện tính năng nạp tiền.
          </ThemedText>
        </View>
      </StackScreenLayout>
    );
  }

  if (isLoading) {
    return (
      <StackScreenLayout title="Nạp tiền">
        <View style={styles.content}>
          <WalletDetailSkeleton />
        </View>
      </StackScreenLayout>
    );
  }

  if (hasLoadError || !student || !walletQuery.data) {
    return (
      <StackScreenLayout title="Nạp tiền" contentContainerStyle={styles.scrollCenter}>
        <View style={styles.center}>
          <ThemedText type="bodySmall" style={styles.blackText}>
            Không thể tải thông tin ví học viên.
          </ThemedText>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Tải lại thông tin ví"
            onPress={() => {
              if (personQuery.personIdentifier) void personQuery.refetch();
              if (studentCode && personQuery.data) void walletQuery.refetch();
            }}
          >
            <ThemedText type="action" style={styles.primaryText}>
              Thử lại
            </ThemedText>
          </Pressable>
        </View>
      </StackScreenLayout>
    );
  }

  const exitScreen = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.push("/");
    }
  };

  return (
    <StackScreenLayout
      title={step === 1 ? "Nạp tiền" : "Xác nhận nạp tiền"}
      keyboardAware={step === 1}
      keyboardBottomOffset={isAmountFocused ? 290 : 140}
      refreshing={refreshing}
      onRefresh={onRefresh}
      onBackPress={step === 2 ? () => setStep(1) : undefined}
      floatingContent={
        step === 1 ? (
          <KeyboardStickyView offset={{ closed: 0, opened: 0 }} style={styles.stickyDock}>
            <FloatingActionBar
              placement="screen"
              containerStyle={styles.dockedActionBar}
              includeBottomSafeArea={!isAmountFocused}
              minBottomInset={isAmountFocused ? 8 : 16}
              actions={[
                {
                  key: "back",
                  label: "Quay lại",
                  variant: "outline",
                  flex: 1,
                  onPress: exitScreen,
                },
                {
                  key: "continue",
                  label: "Tiếp tục",
                  variant: "primary",
                  flex: 1.3,
                  disabled: !amount || amount > MAX_TOP_UP,
                  onPress: () => {
                    Keyboard.dismiss();
                    setIsAmountFocused(false);
                    setStep(2);
                  },
                },
              ]}
            />
            <AmountSuggestionBar
              sticky={false}
              visible={isAmountFocused}
              amount={amount}
              max={MAX_TOP_UP}
              onSelectAmount={(selected) => setAmountInput(String(selected))}
            />
          </KeyboardStickyView>
        ) : (
          <FloatingActionBar
            placement="screen"
            actions={[
              {
                key: "back",
                label: "Quay lại",
                variant: "outline",
                flex: 1,
                onPress: () => setStep(1),
              },
              {
                key: "submit",
                label: isDirect ? "Xác nhận nạp tiền" : "Gửi yêu cầu nạp tiền",
                requiresNetwork: true,
                variant: "primary",
                flex: 1.3,
                loading: submitTopUp.isPending,
                disabled: !amount || amount > MAX_TOP_UP || !transferImage || !currentUserId,
                onPress: () => setConfirmVisible(true),
              },
            ]}
          />
        )
      }
    >
      <View style={styles.content}>
        {step === 1 ? (
          <TopUpAmountStep
            student={student}
            isActiveStudent={isActiveStudent}
            balance={balance}
            amountInput={amountInput}
            amount={amount}
            amountInWords={amountInWords}
            isAmountFocused={isAmountFocused}
            note={note}
            onAmountChange={(value) => {
              const digits = value.replace(/\D/g, "");
              const parsed = digits ? Number(digits) : 0;
              setAmountInput(parsed > 0 ? String(Math.min(parsed, MAX_TOP_UP)) : "");
            }}
            onAmountFocusChange={setIsAmountFocused}
            onClearAmount={() => setAmountInput("")}
            onNoteChange={setNote}
          />
        ) : (
          <TopUpProofStep
            student={student}
            isActiveStudent={isActiveStudent}
            balance={balance}
            amount={amount}
            amountInWords={amountInWords}
            note={note}
            isDirect={isDirect}
            transferImage={transferImage}
            latestRequest={latestRequest}
            statusLabel={statusLabel}
            onPickImage={() => void pickTransferImage()}
            onRemoveImage={() => setTransferImage(undefined)}
          />
        )}

        <ConfirmationDialog requiresNetwork
          visible={confirmVisible}
          title={isDirect ? "Xác nhận đã đối soát" : "Gửi yêu cầu nạp tiền"}
          description={isDirect
            ? `Xác nhận đã nhận ${formatVnd(amount)} và cộng tiền vào ví ${student.fullName}.`
            : `Gửi chứng từ ${formatVnd(amount)} để nhân viên tài chính đối soát. Số dư chưa thay đổi ở bước này.`}
          confirmLabel={isDirect ? "Đã đối soát" : "Gửi yêu cầu"}
          pending={submitTopUp.isPending}
          onCancel={() => setConfirmVisible(false)}
          onConfirm={() => void submit()}
        />
      </View>
    </StackScreenLayout>
  );
}

const styles = StyleSheet.create({
  content: {
    gap: 14,
    paddingTop: 12,
    paddingHorizontal: 16,
    paddingBottom: 200,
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
  scrollCenter: {
    flexGrow: 1,
  },
  center: {
    flexGrow: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 16,
    paddingHorizontal: 16,
    paddingVertical: 16,
  },
  primaryText: {
    color: Colors.light.primary,
  },
  blackText: {
    color: Colors.light.text,
  },
});
