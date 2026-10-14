/**
 * The ?callbackUrl= to return to after login/sign-up, limited to paths on this
 * site, so a crafted link can't bounce a freshly signed-in user to another domain.
 */
export function safeCallbackUrl(value: string | null | undefined): string {
  if (!value || !value.startsWith("/") || value.startsWith("//") || value.startsWith("/\\")) return "/";
  return value;
}
