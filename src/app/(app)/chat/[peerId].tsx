import { Redirect, useLocalSearchParams } from "expo-router";

import { env } from "@/config/env";
import { ChatScreen } from "@/features/chat";

export default function ChatPeerRoute() {
  const { peerId, name } = useLocalSearchParams<{
    peerId?: string;
    name?: string;
  }>();

  // Covers in-app navigation, deep links and push links while the assistant is off.
  if (!env.aiAssistantEnabled) return <Redirect href="/" />;

  return <ChatScreen peerId={peerId} peerName={name} />;
}
