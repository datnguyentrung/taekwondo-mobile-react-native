import { render } from "@testing-library/react-native";
import { Text } from "react-native";

import ChatPeerRoute from "@/app/(app)/chat/[peerId]";
import { env } from "@/config/env";

const flags = env as { aiAssistantEnabled: boolean };

jest.mock("@/config/env", () => ({ env: { aiAssistantEnabled: false } }));
jest.mock("expo-router", () => ({
  Redirect: ({ href }: { href: string }) => {
    const { Text: MockText } = jest.requireActual("react-native");
    return <MockText>{`redirect:${href}`}</MockText>;
  },
  useLocalSearchParams: () => ({ peerId: "tbot" }),
}));
const mockChatScreen = jest.fn(() => <Text>chat</Text>);
jest.mock("@/features/chat", () => ({ ChatScreen: () => mockChatScreen() }));

beforeEach(() => jest.clearAllMocks());

it("redirects home and never mounts the chat while the assistant is off", async () => {
  flags.aiAssistantEnabled = false;
  const view = await render(<ChatPeerRoute />);
  expect(view.getByText("redirect:/")).toBeTruthy();
  expect(mockChatScreen).not.toHaveBeenCalled();
});

it("opens the chat again once the flag is on", async () => {
  flags.aiAssistantEnabled = true;
  const view = await render(<ChatPeerRoute />);
  expect(view.getByText("chat")).toBeTruthy();
});
