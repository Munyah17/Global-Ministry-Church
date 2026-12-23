type AuthMetadataUser = {
  app_metadata?: Record<string, unknown> | null;
  user_metadata?: Record<string, unknown> | null;
} | null | undefined;

/** True while a temporary-password account still needs its one-time password change. */
export function mustChangePassword(user: AuthMetadataUser): boolean {
  return (
    user?.app_metadata?.must_change_password === true ||
    user?.user_metadata?.must_change_password === true
  );
}
