import {
  AdminAddIconButton,
  AdminSearchField,
} from "@/shared/ui/admin/AdministrationPrimitives";
import type { CourseCatalogTab } from "@/features/course/domain/course.types";
import { StyleSheet, View } from "react-native";

import { getCourseSearchPlaceholder } from "../utils/courseCatalogViewModel";

export function CourseCatalogSearchField({
  tab,
  value,
  onChangeText,
  onCreatePress,
}: {
  tab: CourseCatalogTab;
  value: string;
  onChangeText: (value: string) => void;
  onCreatePress?: () => void;
}) {
  return (
    <View style={styles.row}>
      <View style={styles.field}>
        <AdminSearchField
          accessibilityLabel="Tìm kiếm khóa học"
          value={value}
          onChangeText={onChangeText}
          placeholder={getCourseSearchPlaceholder(tab)}
          clearButtonMode="while-editing"
        />
      </View>
      {onCreatePress ? (
        <AdminAddIconButton
          accessibilityLabel="Tạo khóa học"
          onPress={onCreatePress}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  field: {
    flex: 1,
  },
});
