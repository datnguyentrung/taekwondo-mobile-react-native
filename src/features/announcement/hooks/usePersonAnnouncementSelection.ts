import { useCallback, useMemo, useRef } from "react";

import { useToast } from "@/shared/ui/Toast";

import { personTarget } from "../domain/announcementContextTargets";
import type { AnnouncementSelectedTarget } from "../domain/announcement.types";
import { openAnnouncementComposer } from "../navigation/openAnnouncementComposer";
import { useAnnouncementAccess } from "./useAnnouncementAccess";
import { useAnnouncementLimits } from "./useAnnouncementLimits";
import { useAnnouncementSelection } from "./useAnnouncementSelection";
import { useAnnouncementTargetAccess } from "./useAnnouncementTargetAccess";

export type SelectablePerson = {
  personId: string;
  fullName: string;
  personCode?: string | null;
};

/**
 * Multi-select of PERSON targets for list screens (students, course roster).
 *  - Selection is bounded by `capabilities.limits.maxTargets` (no "select all").
 *  - Only the selected persons are validated, in ONE batched call.
 *  - Selection is dropped when the tenant/user/person scope changes.
 */
export function usePersonAnnouncementSelection(sourceScreen: string) {
  const toast = useToast();
  const { canSend, capabilities } = useAnnouncementAccess();
  const { maxTargets } = useAnnouncementLimits();
  const selection = useAnnouncementSelection();
  const people = useRef(new Map<string, SelectablePerson>());

  const canSelect =
    canSend && Boolean(capabilities?.allowedTargetTypes.includes("PERSON"));

  const refs = useMemo(
    () => selection.ids.map((id) => ({ type: "PERSON" as const, id })),
    [selection.ids],
  );
  const validation = useAnnouncementTargetAccess(
    refs,
    canSelect && selection.selecting && refs.length > 0,
  );

  const toggle = useCallback(
    (person: SelectablePerson) => {
      people.current.set(person.personId, person);
      const result = selection.toggle(person.personId, maxTargets);
      if (result.rejected) {
        toast.show({
          message: `Chỉ chọn tối đa ${maxTargets} học viên.`,
          variant: "error",
        });
      }
    },
    [maxTargets, selection, toast],
  );

  const send = useCallback(() => {
    if (selection.ids.length === 0) return;
    if (validation.isLoading) return;
    if (!validation.canSend) {
      toast.show({
        message: "Bạn không có quyền gửi thông báo cho một số học viên đã chọn.",
        variant: "error",
      });
      return;
    }
    const targets: AnnouncementSelectedTarget[] = selection.ids.map((id) => {
      const person = people.current.get(id);
      return personTarget({
        personId: id,
        fullName: person?.fullName,
        studentCode: person?.personCode,
      });
    });
    openAnnouncementComposer({
      sourceScreen,
      mode: "CONTEXTUAL",
      initialTargets: targets,
      lockTargets: true,
    });
    selection.setSelecting(false);
  }, [selection, sourceScreen, toast, validation.canSend, validation.isLoading]);

  return {
    canSelect,
    selecting: selection.selecting && canSelect,
    start: () => selection.setSelecting(true),
    cancel: () => selection.setSelecting(false),
    ids: selection.ids,
    maxTargets,
    toggle,
    send,
    sendDisabled: selection.ids.length === 0 || validation.isLoading,
  };
}
