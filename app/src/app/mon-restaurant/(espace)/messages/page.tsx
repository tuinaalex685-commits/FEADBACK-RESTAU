import { exigerEspace, lireMien } from "@/features/espace/lire";
import { Messages } from "@/features/espace/Messages";
import type { Message } from "@/features/espace/type";

export default async function Page() {
  const [e, messages] = await Promise.all([exigerEspace(), lireMien<Message[]>("mes_messages")]);
  return <Messages e={e} messages={messages} />;
}
