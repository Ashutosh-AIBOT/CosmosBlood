export const OAUTH_ERROR_MAP: Record<string, string> = {
  invalid_credentials: 'Invalid email/username or password.',
  check_email_or_password: 'Invalid email/username or password.',
  email_already_registered: 'An account with this email already exists.',
  registration_closed: 'Registration is closed. Ask an owner for an invite.',
  invite_required: 'Registration is closed. Ask an owner for an invite.',
  email_or_identifier_required: 'Please enter your username or email and password.',
  email_and_password_required: 'Please enter a valid email address and password.',
  validation_failed: 'Please check your input and try again.',
  internal: 'Unexpected error. Please try again.',
  InternalError: 'Unexpected error. Please try again.',
};

export function humanErrorMessage(code: string | null, message: string | null): string {
  if (message && !OAUTH_ERROR_MAP[message ?? '']) return message;
  if (code && OAUTH_ERROR_MAP[code]) return OAUTH_ERROR_MAP[code];
  return message ?? 'Authentication failed. Please try again.';
}