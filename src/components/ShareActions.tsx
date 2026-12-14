import { Facebook, Linkedin, Mail, MessageCircle, Send } from "lucide-react";

const SITE = "https://www.chequetto.online";

type ShareMessage = { role: string; content: string };

function conversationText(messages: ShareMessage[]) {
  return messages
    .filter((message) => message.content?.trim())
    .map((message) => `${message.role === "user" ? "Você" : "Chequetto"}:\n${message.content.trim()}`)
    .join("\n\n");
}

export function ShareActions({ messages }: { messages: ShareMessage[] }) {
  const conversation = conversationText(messages);
  if (!conversation) return null;

  const body = `${conversation}\n\n— Compartilhado pela Chequetto: ${SITE}`;
  const subject = "Nossa conversa com a Chequetto";
  const encodedBody = encodeURIComponent(body);
  const encodedUrl = encodeURIComponent(SITE);
  const encodedSubject = encodeURIComponent(subject);

  const links = [
    { label: "WhatsApp", icon: MessageCircle, href: `https://wa.me/?text=${encodedBody}`, color: "text-[#25D366] bg-[#25D366]/[0.08] hover:bg-[#25D366]/[0.14]" },
    { label: "Gmail", icon: Mail, href: `https://mail.google.com/mail/?view=cm&fs=1&su=${encodedSubject}&body=${encodedBody}`, color: "text-[#EA4335] bg-[#EA4335]/[0.07] hover:bg-[#EA4335]/[0.13]" },
    { label: "Telegram", icon: Send, href: `https://t.me/share/url?url=${encodedUrl}&text=${encodeURIComponent(conversation)}`, color: "text-[#229ED9] bg-[#229ED9]/[0.08] hover:bg-[#229ED9]/[0.14]" },
    { label: "Facebook", icon: Facebook, href: `https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`, color: "text-[#1877F2] bg-[#1877F2]/[0.08] hover:bg-[#1877F2]/[0.14]" },
    { label: "LinkedIn", icon: Linkedin, href: `https://www.linkedin.com/sharing/share-offsite/?url=${encodedUrl}`, color: "text-[#0A66C2] bg-[#0A66C2]/[0.08] hover:bg-[#0A66C2]/[0.14]" },
  ];

  return (
    <div className="mx-auto flex w-full max-w-3xl items-center justify-center gap-2 px-1 pb-2 pt-1" aria-label="Compartilhar conversa">
      <span className="mr-1 hidden text-[11px] text-muted-foreground sm:inline">Compartilhar conversa</span>
      {links.map(({ label, icon: Icon, href, color }) => (
        <a
          key={label}
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`Compartilhar pelo ${label}`}
          title={label}
          className={`inline-flex h-8 w-8 items-center justify-center rounded-full transition-colors active:scale-95 ${color}`}
        >
          <Icon className="h-4 w-4" />
        </a>
      ))}
    </div>
  );
}
