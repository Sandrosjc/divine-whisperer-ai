export function canResumeAccount(user: { id: string; is_anonymous?: boolean } | null): boolean {
  return Boolean(user?.id) && user?.is_anonymous !== true;
}