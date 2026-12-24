import { Chat, Mailbox, Phone } from "reicon-react-native";

import { NavigationMenu, NavigationMenuItem } from "@/shared/ui/NavigationMenu";
import { useToast } from "@/shared/ui/Toast";
import { openSupportContact, supportContacts } from "@/shared/utils/openSupportContact";

/** Các kênh liên hệ thật của TaekLink: gọi điện, email và Zalo. */
export function SupportContactMenu() {
  const toast = useToast();
  return (
    <NavigationMenu>
      <NavigationMenuItem
        icon={<Phone />}
        title="Gọi điện"
        subtitle={supportContacts.phone.label}
        onPress={() => void openSupportContact("phone", toast)}
      />
      <NavigationMenuItem
        icon={<Mailbox />}
        title="Gửi email"
        subtitle={supportContacts.email.label}
        onPress={() => void openSupportContact("email", toast)}
      />
      <NavigationMenuItem
        icon={<Chat />}
        title="Nhắn Zalo"
        subtitle={supportContacts.zalo.label}
        onPress={() => void openSupportContact("zalo", toast)}
      />
    </NavigationMenu>
  );
}
