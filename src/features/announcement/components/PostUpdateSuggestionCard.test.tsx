import { fireEvent, render } from "@testing-library/react-native";

import { branchTarget } from "../domain/announcementContextTargets";
import { buildPostUpdateSuggestion, diffFields } from "../domain/postUpdateSuggestion";
import { useAnnouncementComposerStore } from "../store/announcementComposer.store";
import { PostUpdateSuggestionCard } from "./PostUpdateSuggestionCard";
jest.mock("@/shared/ui/admin/AdministrationPrimitives", () => {
  const { Pressable, Text, View } = require("react-native");
  return {
    AdminCard: ({ children }: { children: unknown }) => <View>{children}</View>,
    AdminButton: ({ label, onPress }: { label: string; onPress: () => void }) => (
      <Pressable onPress={onPress}><Text>{label}</Text></Pressable>
    ),
  };
});

let mockCanSend = true;
jest.mock("../hooks/useAnnouncementAction", () => {
  const actual = jest.requireActual("../navigation/openAnnouncementComposer");
  return {
    useAnnouncementAction: (opts: {
      sourceScreen: string;
      targets: never[];
      initialTitle?: string;
      initialBody?: string;
    }) => ({
      canSend: mockCanSend,
      isLoading: false,
      open: () =>
        actual.openAnnouncementComposer({
          sourceScreen: opts.sourceScreen,
          mode: "CONTEXTUAL",
          initialTargets: opts.targets,
          lockTargets: true,
          initialTitle: opts.initialTitle,
          initialBody: opts.initialBody,
        }),
    }),
  };
});

const suggestion = buildPostUpdateSuggestion({
  sourceScreen: "branch-detail",
  entityLabel: "cơ sở",
  entityName: "CS1",
  target: branchTarget({ branchId: 1, name: "CS1" }),
  changes: diffFields([{ label: "Địa chỉ", before: "A", after: "B" }]),
});

describe("PostUpdateSuggestionCard", () => {
  beforeEach(() => {
    mockCanSend = true;
    useAnnouncementComposerStore.getState().end();
  });

  it("renders nothing without a suggestion (failed update) or without access", async () => {
    const none = await render(<PostUpdateSuggestionCard suggestion={null} onDismiss={jest.fn()} />);
    expect(none.queryByText("Soạn thông báo")).toBeNull();
    mockCanSend = false;
    const denied = await render(<PostUpdateSuggestionCard suggestion={suggestion} onDismiss={jest.fn()} />);
    expect(denied.queryByText("Soạn thông báo")).toBeNull();
  });

  it("'Không gửi' only dismisses; nothing is composed or sent", async () => {
    const onDismiss = jest.fn();
    const view = await render(<PostUpdateSuggestionCard suggestion={suggestion} onDismiss={onDismiss} />);
    await fireEvent.press(view.getByText("Không gửi"));
    expect(onDismiss).toHaveBeenCalled();
    expect(useAnnouncementComposerStore.getState().session).toBeNull();
  });

  it("'Soạn thông báo' opens a prefilled composer with the target locked", async () => {
    const view = await render(<PostUpdateSuggestionCard suggestion={suggestion} onDismiss={jest.fn()} />);
    await fireEvent.press(view.getByText("Soạn thông báo"));
    const session = useAnnouncementComposerStore.getState().session;
    expect(session?.context.lockTargets).toBe(true);
    expect(session?.draft.targets[0]).toMatchObject({ type: "BRANCH", id: "1" });
    expect(session?.draft.title).toBe("Cập nhật cơ sở CS1");
    expect(session?.draft.body).toContain("A → B");
    expect(session?.result).toBeNull();
  });
});
