type AuthMetadataUser = {
  app_metadata?: Record<string, unknown> | null;
  user_metadata?: Record<string, unknown> | null;
} | null | undefined;

export function mustChangePassword(user: AuthMetadataUser): boolean {
  return user?.app_metadata?.must_change_password === true;
}
