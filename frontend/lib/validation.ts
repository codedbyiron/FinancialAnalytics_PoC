const EMAIL_REGEX = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;

export function validateEmail(email: string): string | null {
  const trimmed = email.trim();

  if (!trimmed) {
    return "Email is required";
  }

  if (trimmed.length > 254) {
    return "Email is too long";
  }

  if (!EMAIL_REGEX.test(trimmed)) {
    return "Enter a valid email address";
  }

  return null;
}

export function validatePassword(password: string, minLength = 8): string | null {
  if (!password) {
    return "Password is required";
  }

  if (password.length < minLength) {
    return `Password must be at least ${minLength} characters`;
  }

  return null;
}
