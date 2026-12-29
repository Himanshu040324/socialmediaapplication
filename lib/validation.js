const NAME_MIN_LENGTH = 3;
const NAME_MAX_LENGTH = 30;
const NAME_PATTERN = /^[a-zA-Z0-9_]+$/;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PASSWORD_MIN_LENGTH = 8;
export const BAN_REASON_MAX_LENGTH = 300;
const UUID_PATTERN = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

export function isUuid(value) {
  return typeof value === "string" && UUID_PATTERN.test(value);
}

// Empty reasons are saved as null.
export function parseBanReason(input) {
  const reason = typeof input === "string" ? input.trim() : "";

  if (reason.length > BAN_REASON_MAX_LENGTH) {
    return {
      reason: null,
      error: `The reason must be ${BAN_REASON_MAX_LENGTH} characters or less.`,
    };
  }
  return { reason: reason || null, error: null };
}

// The rule for names used in URLs: /u/[username] and /c/[name].
// Returns an error message, or null when the name is fine.
export function getNameError(name, label = "Name") {
  if (name.length < NAME_MIN_LENGTH) {
    return `${label} must be at least ${NAME_MIN_LENGTH} characters.`;
  }
  if (name.length > NAME_MAX_LENGTH) {
    return `${label} must be ${NAME_MAX_LENGTH} characters or less.`;
  }
  if (!NAME_PATTERN.test(name)) {
    return `${label} can only contain letters, numbers, and underscores.`;
  }
  return null;
}

function readField(formData, field) {
  return String(formData.get(field) ?? "");
}

function getUsernameError(username) {
  if (!username) return "Username is required.";
  return getNameError(username, "Username");
}

function getTermsError(formData) {
  if (formData.has("terms")) return null;
  return "You must agree to the Terms of Service and Privacy Policy.";
}

function getEmailError(email) {
  return EMAIL_PATTERN.test(email) ? null : "Enter a valid email address.";
}

function getPasswordError(password, confirm) {
  if (password.length < PASSWORD_MIN_LENGTH) {
    return `Password must be at least ${PASSWORD_MIN_LENGTH} characters.`;
  }
  if (password !== confirm) return "Passwords do not match.";
  return null;
}

// The pages use these for quick feedback, and the server actions use them
// because the pages' own checks can be skipped.
export function parseSignupForm(formData) {
  const values = {
    username: readField(formData, "username").trim(),
    email: readField(formData, "email").trim(),
    password: readField(formData, "password"),
  };

  const error =
    getUsernameError(values.username) ??
    getEmailError(values.email) ??
    getPasswordError(values.password, readField(formData, "confirm")) ??
    getTermsError(formData);

  return { values, error };
}

// For Google and GitHub accounts, which already have an email address.
export function parseUsernameForm(formData) {
  const username = readField(formData, "username").trim();
  const error = getUsernameError(username) ?? getTermsError(formData);

  return { username, error };
}

// For asking for a password reset link.
export function parseEmailForm(formData) {
  const email = readField(formData, "email").trim();

  return { email, error: getEmailError(email) };
}

export function parseNewPasswordForm(formData) {
  const password = readField(formData, "password");
  const error = getPasswordError(password, readField(formData, "confirm"));

  return { password, error };
}
