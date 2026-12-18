import { render } from "@testing-library/react-native";

import { useAnnouncementComposerStore } from "../store/announcementComposer.store";
import { AnnouncementComposerHost } from "./AnnouncementComposerHost";

let mockScopeKey: string | null = "t1";

jest.mock("@/features/authentication/hooks/useQueryCacheScope", () => ({
  useQueryCacheScope: () => ({ scopeKey: mockScopeKey }),
}));
jest.mock("./AnnouncementComposerSheet", () => ({ AnnouncementComposerSheet: () => null }));

describe("AnnouncementComposerHost", () => {
  it("ends the composer session when the tenant/context scope changes", async () => {
    mockScopeKey = "t1";
    useAnnouncementComposerStore.getState().start({
      sourceScreen: "x",
      mode: "CONTEXTUAL",
      initialTargets: [{ type: "BRANCH", id: "1", displayName: "CS1" }],
      lockTargets: true,
    });
    const view = await render(<AnnouncementComposerHost />);
    expect(useAnnouncementComposerStore.getState().session).not.toBeNull();
    mockScopeKey = "t2";
    await view.rerender(<AnnouncementComposerHost />);
    expect(useAnnouncementComposerStore.getState().session).toBeNull();
  });
});
