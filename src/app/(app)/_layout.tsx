import { Stack } from "expo-router";

import { AnnouncementComposerHost } from "@/features/announcement";

export default function AppLayout() {
  return (
    <>
      <Stack screenOptions={{ headerShown: false }} />
      <AnnouncementComposerHost />
    </>
  );
}
