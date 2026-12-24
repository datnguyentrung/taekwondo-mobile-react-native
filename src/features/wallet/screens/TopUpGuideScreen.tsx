import { StyleSheet, View } from "react-native";

import StackScreenLayout from "@/routes/navigation/layouts/StackScreenLayout";
import { ThemedText } from "@/shared/ui/ThemedText";
import { Colors } from "@/theme";

import { InfoRow, SurfaceCard } from "@/shared/ui/commerce/CommercePrimitives";

export function TopUpGuideScreen() {
  return (
    <StackScreenLayout title="Hướng dẫn nạp tiền">
      <View style={styles.content}>
        <SurfaceCard>
          <ThemedText type="title" style={styles.blackText}>
            Hướng dẫn chuyển khoản
          </ThemedText>
          <ThemedText type="bodySmall" style={styles.blackText}>
            Vui lòng chuyển khoản theo thông tin trung tâm cung cấp, sau đó gửi
            ảnh giao dịch cho quản trị viên để được cộng vào số dư học phí.
          </ThemedText>
        </SurfaceCard>
        <SurfaceCard soft>
          <InfoRow label="Nội dung" value="Mã học viên và họ tên" />
          <InfoRow label="Trạng thái" value="Chờ xác nhận thủ công" />
        </SurfaceCard>
      </View>
    </StackScreenLayout>
  );
}

const styles = StyleSheet.create({
  content: {
    gap: 20,
    paddingTop: 16,
    paddingHorizontal: 20,
    paddingBottom: 24,
  },
  blackText: {
    color: Colors.light.text,
  },
});
