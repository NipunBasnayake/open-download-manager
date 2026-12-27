export type MediaAuthorization = 'user-authorized' | 'creator-owned';

export function isAuthorizationClaim(value: unknown): value is MediaAuthorization {
  return value === 'user-authorized' || value === 'creator-owned';
}

export function authorizationMessage(claim?: MediaAuthorization): string {
  if (claim === 'creator-owned') return 'Creator-owned original source supplied by the user.';
  if (claim === 'user-authorized')
    return 'Downloaded from a source the user is authorized to access.';
  return 'Only download media you own or are authorized to access.';
}
