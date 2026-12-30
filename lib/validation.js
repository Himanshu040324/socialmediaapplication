import { getTextFromHtml } from "@/lib/htmlText";

const NAME_MIN_LENGTH = 3;
const NAME_MAX_LENGTH = 30;
const NAME_PATTERN = /^[a-zA-Z0-9_]+$/;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PASSWORD_MIN_LENGTH = 8;
export const BAN_REASON_MAX_LENGTH = 300;
export const REPORT_NOTE_MAX_LENGTH = 500;
const COMMENT_MAX_LENGTH = 10000;
const POST_BODY_MAX_LENGTH = 40000;
const LINK_MAX_LENGTH = 2048;
const LINK_PATTERN = /^https?:\/\/[^\s/]/i;
const UUID_PATTERN = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

export function isUuid(value) {
  return typeof value === "string" && UUID_PATTERN.test(value);
}

// Returns an error message, or null when the text is short enough.
function getLengthError(text, maxLength, label) {
  if (text.length <= maxLength) return null;
  return `${label} must be ${maxLength.toLocaleString("en-US")} characters or less.`;
}

// Text that people may leave out. An empty one is saved as null.
function parseOptionalText(input, maxLength, label) {
  const text = typeof input === "string" ? input.trim() : "";
  const error = getLengthError(text, maxLength, label);

  return { text: error ? null : text || null, error };
}

export function parseBanReason(input) {
  const { text, error } = parseOptionalText(input, BAN_REASON_MAX_LENGTH, "The reason");
  return { reason: text, error };
}

export function parseReportNote(input) {
  const { text, error } = parseOptionalText(input, REPORT_NOTE_MAX_LENGTH, "The note");
  return { note: text, error };
}

export function getCommentError(body) {
  if (!body.trim()) return "Comment cannot be empty";
  return getLengthError(body, COMMENT_MAX_LENGTH, "Comments");
}

// `html` is the post as the editor saves it, so its formatting counts too.
export function getPostBodyError(html) {
  if (!getTextFromHtml(html)) return "Body cannot be empty";
  return getLengthError(html, POST_BODY_MAX_LENGTH, "The post, including its formatting,");
}

// For the link of a post. Without the https:// in front, it would open a page of this site.
export function getLinkError(link) {
  if (!link) return "Link URL is required";
  if (!LINK_PATTERN.test(link)) return "Enter the full link, starting with https://";
  return getLengthError(link, LINK_MAX_LENGTH, "The link");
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

export function parseCurrentPassword(formData) {
  const currentPassword = readField(formData, "current");
  return { currentPassword, error: currentPassword ? null : "Enter your current password." };
}

// The form asks for the new address twice, because a typing mistake can lock someone out.
export function parseChangeEmailForm(formData) {
  const newEmail = readField(formData, "newEmail").trim();
  const repeatedEmail = readField(formData, "repeatedEmail").trim();
  const { currentPassword, error: currentError } = parseCurrentPassword(formData);
  const repeatedError =
    newEmail === repeatedEmail ? null : "The two email addresses do not match.";

  return {
    newEmail,
    currentPassword,
    error: getEmailError(newEmail) ?? repeatedError ?? currentError,
  };
}

// `email` says which account the page was about.
export function parseDeleteAccountForm(formData) {
  return {
    email: readField(formData, "email"),
    error: formData.has("understood") ? null : "Tick the box to confirm that you understand this.",
  };
}

export function parseChangePasswordForm(formData) {
  const { currentPassword, error: currentError } = parseCurrentPassword(formData);
  const { password, error: newError } = parseNewPasswordForm(formData);

  return { currentPassword, password, error: currentError ?? newError };
}
