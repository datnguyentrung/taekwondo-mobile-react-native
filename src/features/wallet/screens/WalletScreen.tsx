import { useMemo } from "react";
import { Layers, NoteText } from "reicon-react-native";
import { type Href, useRouter } from "expo-router";
import { StyleSheet, View } from "react-native";
import { WalletDetailSkeleton } from "../components/WalletSkeletons";

import { Permission, useCan, useCanAny } from "@/features/authorization";
import { BeltLabel, PersonStatusLabel } from "@/features/person";
import { WalletBalanceCard, type StudentSummaryView } from "@/features/student-commerce";
import { useIsReadOnly } from "@/infrastructure/query/connectivity";
import { useScreenRefresh } from "@/infrastructure/query/useScreenRefresh";
import StackScreenLayout from "@/routes/navigation/layouts/StackScreenLayout";
import { ThemedText } from "@/shared/ui/ThemedText";
import { Colors } from "@/theme";

import { NavigationMenu, NavigationMenuItem } from "@/shared/ui/NavigationMenu";

import { useWalletPerson } from "../hooks/useWalletPerson";
import { useWalletByPerson } from "../queries/walletQueries";

type StudentRouteProps = {
  studentCode?: string;
};

function asHref(path: string) {
  return path as Href;
}

type WalletOverviewProps = StudentRouteProps & {
  context: "admin-student" | "account";
};

function WalletOverview({ studentCode, context }: WalletOverviewProps) {
  const router = useRouter();
  const canReadWallet = useCan(Permission.WALLET_READ);
  const canReadTransactions = useCan(Permission.WALLET_TRANSACTION_READ);
  const canReadPendingTopUps = useCanAny([
    Permission.WALLET_TOP_UP_REQUEST_READ,
    Permission.WALLET_TOP_UP_REVIEW,
  ]);
  const canTopUp = useCanAny([
    Permission.WALLET_TOP_UP_REQUEST_CREATE,
    Permission.WALLET_TOP_UP_CREATE,
    Permission.WALLET_TOP_UP_DIRECT_CREATE,
  ]);
  const isReadOnly = useIsReadOnly();
  const isAccount = context === "account";
  const personQuery = useWalletPerson(studentCode, context);
  const walletQuery = useWalletByPerson(
    canReadWallet ? personQuery.data?.personId : undefined,
  );
  const { refreshing, onRefresh } = useScreenRefresh(isAccount
    ? (personQuery.personIdentifier ? personQuery : null)
    : [personQuery.personIdentifier ? personQuery : null, personQuery.data ? walletQuery : null]);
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
    };
  }, [personQuery.data]);
  const routeStudentCode = studentCode ?? student?.personCode;

  const courseListPath = isAccount
    ? "/account/courses"
    : `/students/${routeStudentCode}/courses`;
  const transactionListPath = isAccount
    ? "/account/wallet/transactions"
    : `/students/${routeStudentCode}/wallet/transactions`;
  const topUpPath = isAccount
    ? "/account/top-up"
    : `/students/${routeStudentCode}/top-up`;
  const pendingRequestsPath = isAccount
    ? "/account/wallet/pending-requests"
    : `/students/${routeStudentCode}/wallet/pending-requests`;

  if (personQuery.isLoading || walletQuery.isLoading) {
    return (
      <StackScreenLayout
        title="Số dư học phí"
        refreshing={refreshing}
        onRefresh={onRefresh}
      >
        <View style={styles.content}>
          <WalletDetailSkeleton />
        </View>
      </StackScreenLayout>
    );
  }

  if (!student || !walletQuery.data || personQuery.isError || walletQuery.isError) {
    return (
      <StackScreenLayout
        title="Số dư học phí"
        refreshing={refreshing}
        onRefresh={onRefresh}
      >
        <View style={styles.center}>
          <ThemedText type="bodySmall" style={styles.errorText}>
            Không thể tải số dư học phí học viên.
          </ThemedText>
        </View>
      </StackScreenLayout>
    );
  }

  return (
    <StackScreenLayout
      title="Số dư học phí"
      refreshing={refreshing}
      onRefresh={onRefresh}
    >
      <View style={styles.content}>
        <WalletBalanceCard
          student={student}
          balance={walletQuery.data.balance}
          actionLabel={
            canTopUp
              ? isReadOnly
                ? "Nạp tiền (Ngoại tuyến)"
                : "Nạp tiền"
              : "Khóa học tham gia"
          }
          onActionPress={() => {
            if (!canTopUp) {
              router.push(asHref(courseListPath));
              return;
            }
            if (isReadOnly) return;
            router.push(asHref(topUpPath));
          }}
        />

        <NavigationMenu>
          {canReadTransactions ? (
            <NavigationMenuItem
              icon={<NoteText />}
              title="Giao dịch gần đây"
              subtitle="Xem lịch sử thu chi của số dư"
              onPress={() => router.push(asHref(transactionListPath))}
            />
          ) : null}
          {canReadPendingTopUps ? (
            <NavigationMenuItem
              icon={<NoteText />}
              title="Xem yêu cầu chờ duyệt"
              subtitle="Xem yêu cầu nạp tiền đang chờ duyệt"
              onPress={() => router.push(asHref(pendingRequestsPath))}
            />
          ) : null}
          <NavigationMenuItem
            icon={<Layers weight="Filled" />}
            title="Khóa học tham gia"
            subtitle="Xem danh sách khóa học hiện tại"
            onPress={() => router.push(asHref(courseListPath))}
          />
        </NavigationMenu>
      </View>
    </StackScreenLayout>
  );
}

export function WalletScreen({
  studentCode,
  context = "admin-student",
}: StudentRouteProps & { context?: "admin-student" | "account" }) {
  return <WalletOverview studentCode={studentCode} context={context} />;
}

export function AccountWalletScreen() {
  return <WalletOverview context="account" />;
}

const styles = StyleSheet.create({
  content: {
    gap: 20,
    paddingTop: 16,
    paddingHorizontal: 20,
    paddingBottom: 24,
  },
  center: {
    alignItems: "center",
    justifyContent: "center",
    minHeight: 200,
    paddingHorizontal: 16,
    paddingVertical: 16,
  },
  errorText: {
    color: Colors.light.text,
  },
});
