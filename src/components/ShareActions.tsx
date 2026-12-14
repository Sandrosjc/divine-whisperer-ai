const SITE = "https://www.chequetto.online";

type ShareMessage = { role: string; content: string };

function conversationText(messages: ShareMessage[]) {
  return messages
    .filter((message) => message.content?.trim())
    .map((message) => `${message.role === "user" ? "Você" : "Chequetto"}:\\n${message.content.trim()}`)
    .join("\n\n");
}

function BrandMark({ brand }: { brand: string }) {
  const common = { viewBox: "0 0 24 24", width: 17, height: 17, "aria-hidden": true as const };
  if (brand === "WhatsApp") return <svg {...common} fill="currentColor"><path d="M20.52 3.48A11.8 11.8 0 0 0 12.04 0C5.53 0 .24 5.29.24 11.8c0 2.08.54 4.11 1.57 5.9L.14 24l6.46-1.69a11.8 11.8 0 0 0 5.44 1.3h.01c6.51 0 11.8-5.29 11.8-11.8 0-3.15-1.23-6.11-3.33-8.33ZM12.05 21.6h-.01a9.8 9.8 0 0 1-4.99-1.36l-.36-.21-3.83 1 1.02-3.73-.24-.38a9.78 9.78 0 1 1 8.41 4.68Zm5.37-7.33c-.29-.15-1.72-.85-1.99-.95-.27-.1-.46-.15-.65.15-.19.29-.75.95-.92 1.14-.17.19-.34.22-.63.07-.29-.15-1.22-.45-2.32-1.44-.86-.77-1.44-1.72-1.61-2.01-.17-.29-.02-.45.13-.6.13-.13.29-.34.44-.51.15-.17.19-.29.29-.49.1-.19.05-.37-.02-.51-.07-.15-.65-1.57-.89-2.15-.23-.56-.47-.49-.65-.5h-.56c-.19 0-.51.07-.78.37-.27.29-1.02 1-1.02 2.43s1.05 2.82 1.19 3.01c.15.19 2.06 3.14 4.99 4.4.7.3 1.24.48 1.66.61.7.22 1.33.19 1.83.12.56-.08 1.72-.7 1.96-1.38.24-.68.24-1.26.17-1.38-.07-.12-.27-.19-.56-.34Z"/></svg>;
  if (brand === "Gmail") return <svg {...common} viewBox="0 0 24 24"><path fill="#4285F4" d="M3 6.5v12A1.5 1.5 0 0 0 4.5 20H7V9.3z"/><path fill="#34A853" d="M17 20h2.5a1.5 1.5 0 0 0 1.5-1.5v-12L17 9.3z"/><path fill="#EA4335" d="M3 6.5 12 13l9-6.5A2.5 2.5 0 0 0 17 4.5l-5 3.6-5-3.6A2.5 2.5 0 0 0 3 6.5Z"/><path fill="#C5221F" d="M3 6.5 7 9.4V20H4.5A1.5 1.5 0 0 1 3 18.5z"/><path fill="#188038" d="M17 9.4 21 6.5v12a1.5 1.5 0 0 1-1.5 1.5H17z"/></svg>;
  if (brand === "Telegram") return <svg {...common} fill="currentColor"><path d="M21.9 4.2 18.6 20c-.25 1.12-.91 1.4-1.84.87l-5.08-3.75-2.45 2.36c-.27.27-.5.5-1.02.5l.36-5.17 9.42-8.51c.41-.36-.09-.56-.64-.2L5.71 13.45.7 11.88c-1.09-.34-1.11-1.09.23-1.62L20.5 2.7c.9-.33 1.69.22 1.4 1.5Z"/></svg>;
  if (brand === "Facebook") return <svg {...common} viewBox="0 0 24 24" fill="currentColor"><path d="M13.5 21v-8.2h2.75l.41-3.2H13.5V7.56c0-.93.26-1.56 1.59-1.56h1.7V3.14c-.29-.04-1.3-.14-2.47-.14-2.45 0-4.12 1.5-4.12 4.25V9.6H7.44v3.2h2.76V21z"/></svg>;
  return <svg {...common} viewBox="0 0 24 24" fill="currentColor"><path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-14a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zm-9.7 7H6.2v8.8h3.1zm-1.55-4.4a1.8 1.8 0 1 0 0 3.6 1.8 1.8 0 0 0 0-3.6M18 13.5c0-2.65-1.42-3.88-3.31-3.88a2.86 2.86 0 0 0-2.58 1.42V9.99H9.02v8.8h3.1v-4.36c0-1.15.22-2.26 1.64-2.26 1.4 0 1.42 1.31 1.42 2.33v4.29H18z"/></svg>;
}

export function ShareActions({ messages }: { messages: ShareMessage[] }) {
  const conversation = conversationText(messages);


  const body = `${conversation || "Conheça a Chequetto"}\n\n— Compartilhado pela Chequetto: ${SITE}`;
  const subject = "Nossa conversa com a Chequetto";
  const encodedBody = encodeURIComponent(body);
  const encodedUrl = encodeURIComponent(SITE);
  const encodedSubject = encodeURIComponent(subject);
  const links = [
    { label: "WhatsApp", href: `https://wa.me/?text=${encodedBody}`, color: "text-[#25D366] bg-[#25D366]/[0.07] hover:bg-[#25D366]/[0.13]" },
    { label: "Gmail", href: `https://mail.google.com/mail/?view=cm&fs=1&su=${encodedSubject}&body=${encodedBody}`, color: "text-[#EA4335] bg-[#EA4335]/[0.06] hover:bg-[#EA4335]/[0.12]" },
    { label: "Telegram", href: `https://t.me/share/url?url=${encodedUrl}&text=${encodeURIComponent(conversation)}`, color: "text-[#229ED9] bg-[#229ED9]/[0.07] hover:bg-[#229ED9]/[0.13]" },
    { label: "Facebook", href: `https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`, color: "text-[#1877F2] bg-[#1877F2]/[0.07] hover:bg-[#1877F2]/[0.13]" },
    { label: "LinkedIn", href: `https://www.linkedin.com/sharing/share-offsite/?url=${encodedUrl}`, color: "text-[#0A66C2] bg-[#0A66C2]/[0.07] hover:bg-[#0A66C2]/[0.13]" },
  ];

  return (
    <div className="relative z-20 mx-auto flex min-h-10 w-full max-w-3xl shrink-0 items-center justify-center gap-3 rounded-full bg-white px-2 py-1.5" aria-label="Compartilhar conversa">
      {links.map(({ label, href, color }) => (
        <a key={label} href={href} target="_blank" rel="noopener noreferrer" aria-label={`Compartilhar pelo ${label}`} title={label} className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full transition-colors active:scale-95 ${color}`}>
          <BrandMark brand={label} />
        </a>
      ))}
    </div>
  );
}
