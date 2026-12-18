jest.mock("react-native-safe-area-context", () => ({
  ...jest.requireActual("react-native-safe-area-context"),
  useSafeAreaInsets: () => ({top:0,right:0,bottom:0,left:0}),
}));
import React from "react";
import { fireEvent, render } from "@testing-library/react-native";

import { CourseCatalogScreen } from "./CourseScreen";
jest.mock("react-native-reanimated", () => {
  const { View } = require("react-native");
  return {
    __esModule: true,
    default: {
      View,
      createAnimatedComponent: (component: unknown) => component,
    },
    useSharedValue: (initial: number) => ({
      value: initial,
      set: jest.fn(),
    }),
    useAnimatedStyle: (fn: () => object) => fn(),
    withRepeat: (val: unknown) => val,
    withTiming: (val: unknown) => val,
    cancelAnimation: jest.fn(),
    useReducedMotion: () => false,
    Easing: {
      inOut: (fn: unknown) => fn,
      ease: (t: number) => t,
    },
  };
});
jest.mock("react-native-gesture-handler", () => ({
  GestureDetector: ({ children }: { children: React.ReactNode }) => children,
}));
jest.mock("@/shared/hooks/useFloatingActionButtonDrag", () => ({
  useFloatingActionButtonDrag: () => ({ ref: null, gesture: {}, animatedStyle: {} }),
}));

const mockPush = jest.fn();
const mockSetQueryData = jest.fn();
const mockInvalidateQueries = jest.fn();
let mockCanCreateCourse = false;

jest.mock("expo-network", () => ({
  useNetworkState: () => ({ isConnected: true, isInternetReachable: true }),
}));

jest.mock("@/infrastructure/database/database", () => ({
  initializeDatabase: jest.fn(async () => undefined),
  db: {},
}));

jest.mock("@/infrastructure/database/repositories/appMetadataRepository", () => ({
  appMetadataRepository: {
    getByKey: jest.fn(async () => null),
    upsert: jest.fn(async () => undefined),
  },
}));

jest.mock("expo-router", () => ({
  useRouter: () => ({ push: mockPush }),
  useFocusEffect: jest.fn(),
}));

let mockInfiniteQueryState = {
  data: { pages: [{ content: [], last: true, totalPages: 1 }] } as unknown,
  isPending: false,
  isLoading: false,
  isFetching: false,
  isError: false,
  hasNextPage: false,
  isFetchingNextPage: false,
  isFetchNextPageError: false,
  fetchNextPage: jest.fn(),
  refetch: jest.fn(),
};

jest.mock("@tanstack/react-query", () => ({
  useQuery: () => ({
    data: { content: [] },
    isPending: false,
    isLoading: false,
    isFetching: false,
    isRefetching: false,
    isError: false,
    refetch: jest.fn(),
  }),
  useInfiniteQuery: () => mockInfiniteQueryState,
  useQueryClient: () => ({
    getQueryData: jest.fn(() => ({ pages: [{ content: [] }], pageParams: [0] })),
    setQueryData: mockSetQueryData,
    invalidateQueries: mockInvalidateQueries,
    cancelQueries: jest.fn(),
  }),
}));

jest.mock("@/routes/navigation/components/DefaultHeaderActions", () => ({
  DefaultHeaderActions: () => null,
}));

jest.mock("@/routes/navigation/components/HeaderActionButton", () => {
  const React = require("react");
  const { Pressable, Text } = require("react-native");
  return {
    HeaderActionButton: ({
      label,
      onPress,
    }: {
      label: string;
      onPress?: () => void;
    }) =>
      React.createElement(
        Pressable,
        { accessibilityLabel: label, onPress },
        React.createElement(Text, null, label),
      ),
  };
});

jest.mock("@/shared/ui/BottomSheetWindow", () => {
  const React = require("react");
  const { View } = require("react-native");
  return {
    BottomSheetWindow: ({ children }: { children?: React.ReactNode }) =>
      React.createElement(View, null, children),
  };
});

jest.mock("@/features/authentication", () => ({
  useAuthSession: () => ({ activeContext: { personId: "person-1" } }),
}));

jest.mock("@/features/authorization", () => ({
  Permission: {
    COURSE_CREATE: "COURSE_CREATE",
    COURSE_UPDATE: "COURSE_UPDATE",
    COURSE_DELETE: "COURSE_DELETE",
  },
  useCan: () => mockCanCreateCourse,
}));

jest.mock("@/infrastructure/query/useScreenRefresh", () => ({
  useScreenRefresh: () => ({ refreshing: false, onRefresh: jest.fn() }),
}));

jest.mock("@/features/student-commerce/utils/studentCommerceUtils", () => ({
  asHref: (value: string) => value,
  getCommerceState: () => ({ courses: [] }),
}));

jest.mock("@/shared/ui/commerce/CommercePrimitives", () => {
  const React = require("react");
  const { Text, TextInput, View } = require("react-native");
  return {
    FormField: ({ label, ...props }: { label: string }) =>
      React.createElement(
        View,
        null,
        React.createElement(Text, null, label),
        React.createElement(TextInput, {
          accessibilityLabel: label,
          ...props,
        }),
      ),
    SegmentedTabs: () =>
      React.createElement(View, { accessibilityLabel: "Course tabs" }),
  };
});

jest.mock("@/routes/navigation/layouts/StackScreenLayout", () => {
  const React = require("react");
  const { View } = require("react-native");
  return {
    __esModule: true,
    default: ({ children }: { children: React.ReactNode }) =>
      React.createElement(View, null, children),
  };
});

jest.mock("@/features/course/components/CourseCatalogList", () => {
  const React = require("react");
  const { View } = require("react-native");
  return {
    CourseCatalogList: () =>
      React.createElement(View, { accessibilityLabel: "Course list" }),
  };
});

jest.mock("@/features/course/components/CourseCreateSheet", () => {
  const React = require("react");
  const { Pressable, Text, View } = require("react-native");
  return {
    CourseCreateSheet: ({
      visible,
      onSuccess,
    }: {
      visible: boolean;
      onSuccess: (course: {
        courseId: string;
        name: string;
      }) => void;
    }) =>
      visible
        ? React.createElement(
            View,
            { accessibilityLabel: "Course create sheet" },
            React.createElement(
              Pressable,
              {
                accessibilityRole: "button",
                accessibilityLabel: "Complete create",
                onPress: () =>
                  onSuccess({ courseId: "created-id", name: "Created" }),
              },
              React.createElement(Text, null, "Complete"),
            ),
          )
        : null,
  };
});

jest.mock("@/shared/ui/AppIcon", () => {
  const React = require("react");
  const { View } = require("react-native");
  return {
    AppIcon: () => React.createElement(View, null),
  };
});

describe("CourseCatalogScreen create flow", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockCanCreateCourse = false;
    mockInfiniteQueryState = {
      data: { pages: [{ content: [], last: true, totalPages: 1 }] },
      isPending: false,
      isLoading: false,
      isFetching: false,
      isError: false,
      hasNextPage: false,
      isFetchingNextPage: false,
      isFetchNextPageError: false,
      fetchNextPage: jest.fn(),
      refetch: jest.fn(),
    };
  });

  it("renders CourseCatalogListSkeleton during initial loading while keeping search visible", async () => {
    mockCanCreateCourse = true;
    mockInfiniteQueryState = {
      ...mockInfiniteQueryState,
      data: undefined,
      isPending: true,
      isLoading: true,
      isFetching: true,
    };
    const screen = await render(<CourseCatalogScreen />);
    expect(screen.getByLabelText("Đang tải danh sách khóa học")).toBeTruthy();
    expect(screen.getByLabelText("Tạo khóa học")).toBeTruthy();
  });

  it("hides the create action without COURSE_CREATE", async () => {
    const screen = await render(<CourseCatalogScreen />);
    expect(screen.queryByLabelText("Tạo khóa học")).toBeNull();
  });

  it("opens create sheet and handles the created course", async () => {
    mockCanCreateCourse = true;
    const screen = await render(<CourseCatalogScreen />);

    await fireEvent.press(screen.getByLabelText("Tạo khóa học"));
    expect(screen.getByLabelText("Course create sheet")).toBeTruthy();

    await fireEvent.press(screen.getByLabelText("Complete create"));

    expect(mockSetQueryData).toHaveBeenCalledWith(
      ["courses", "created-id"],
      { courseId: "created-id", name: "Created" },
    );
    expect(mockInvalidateQueries).toHaveBeenCalledWith({
      queryKey: ["courses"],
    });
    expect(mockPush).toHaveBeenCalledWith("/courses/created-id");
  });
});
