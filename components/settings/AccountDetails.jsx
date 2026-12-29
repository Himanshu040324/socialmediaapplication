// The name and address of the account. The name can't be changed in the app.
export default function AccountDetails({ username, email, canChangeEmail }) {
  return (
    <dl className="grid grid-cols-1 gap-x-6 gap-y-1 text-sm sm:grid-cols-[auto_1fr]">
      <dt className="text-mv-muted">Username</dt>
      <dd className="mb-2 text-mv-text sm:mb-0">u/{username}</dd>
      <dt className="text-mv-muted">Email</dt>
      <dd className="text-mv-text">
        {email}
        <p className="mt-1 text-xs text-mv-muted">
          Other people can&apos;t see it.
          {!canChangeEmail && " It can't be changed yet."}
        </p>
      </dd>
    </dl>
  );
}
