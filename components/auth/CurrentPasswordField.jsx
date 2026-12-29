import PasswordField from "@/components/auth/PasswordField";

// For proving that it's you. The hidden field tells password managers which account the
// password belongs to.
export default function CurrentPasswordField({ email, ...inputProps }) {
  return (
    <>
      <input type="email" name="email" autoComplete="username" value={email} readOnly hidden />
      <PasswordField
        name="current"
        label="Current password"
        mark={<circle cx="8" cy="10.5" r="1" fill="currentColor" />}
        autoComplete="current-password"
        {...inputProps}
      />
    </>
  );
}
