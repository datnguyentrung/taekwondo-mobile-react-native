import { render } from "@testing-library/react-native";

import ConnectRoute from "@/app/(app)/marketing/social-accounts/connect";
import CreateRoute from "@/app/(app)/marketing/social-accounts/create";
import * as socialTokenEntry from "./constants/socialTokenEntry";

jest.mock("expo-router", () => {
  const { Text } = jest.requireActual("react-native");
  return { Redirect: ({ href }: { href: string }) => <Text>{`redirect:${href}`}</Text> };
});
jest.mock("@/features/authorization", () => ({
  Permission: { MARKETING_SOCIAL_ACCOUNT_CREATE: "MARKETING_SOCIAL_ACCOUNT_CREATE" },
}));
jest.mock("@/routes/navigation/RequirePermission", () => ({
  RequirePermission: ({ children }: { children: React.ReactNode }) => children,
}));
jest.mock("@/features/marketing/screens/ConnectSocialAccountTokenScreen", () => {
  const { Text } = jest.requireActual("react-native");
  return { ConnectSocialAccountTokenScreen: () => <Text>token form</Text> };
});
jest.mock("@/features/marketing/screens/CreateSocialAccountInfoScreen", () => {
  const { Text } = jest.requireActual("react-native");
  return { CreateSocialAccountInfoScreen: () => <Text>token form</Text> };
});
jest.mock("./constants/socialTokenEntry", () => ({
  __esModule: true,
  SOCIAL_TOKEN_ENTRY_ENABLED: false,
}));

const flag = socialTokenEntry as { SOCIAL_TOKEN_ENTRY_ENABLED: boolean };

describe.each([
  ["create", CreateRoute],
  ["connect", ConnectRoute],
])("social account %s route", (_name, Route) => {
  it("redirects to the channel list where token entry is disabled", async () => {
    flag.SOCIAL_TOKEN_ENTRY_ENABLED = false;
    const screen = await render(<Route />);
    expect(screen.getByText("redirect:/marketing/social-accounts")).toBeTruthy();
    expect(screen.queryByText("token form")).toBeNull();
  });

  it("keeps the form where token entry is enabled", async () => {
    flag.SOCIAL_TOKEN_ENTRY_ENABLED = true;
    const screen = await render(<Route />);
    expect(screen.getByText("token form")).toBeTruthy();
  });
});
