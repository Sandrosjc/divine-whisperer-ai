/**
 * Proteção: chaves secretas coladas no chat.
 * No Chequetto a mensagem é gravada no histórico e enviada às IAs ANTES de qualquer outra coisa,
 * então uma chave colada ali ficaria guardada em texto aberto. Quem detecta, interrompe antes.
 * Só reconhece formatos com prefixo conhecido (não adivinha chaves sem prefixo).
 */
const SECRET =
  /(?<![A-Za-z0-9_-])(AIza[0-9A-Za-z_-]{30,}|gsk_[0-9A-Za-z]{30,}|sk-or-v1-[0-9a-f]{20,}|sk-[A-Za-z0-9_-]{30,}|xai-[0-9A-Za-z]{30,}|ghp_[0-9A-Za-z]{30,}|github_pat_[0-9A-Za-z_]{30,}|eyJ[A-Za-z0-9_-]{20,}\.[A-Za-z0-9_-]{20,}\.[A-Za-z0-9_-]{10,})/;

export const looksLikeSecret = (text: string): boolean => SECRET.test(text);

export const SECRET_REPLY =
  "Parece que você colou uma chave secreta aqui. Por segurança eu não enviei nem guardei essa mensagem. Não precisa de chave nenhuma para estudar comigo: seu histórico fica na sua conta. Se essa chave for sua e já apareceu em algum lugar público, gere uma nova no site do provedor.";
