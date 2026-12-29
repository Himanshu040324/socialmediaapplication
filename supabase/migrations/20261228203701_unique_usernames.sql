-- Two accounts can't share a username, even with different capitals (John / john).
-- Sign-up depends on this rule to refuse a taken name: app/(auth)/signup/action.js
create unique index if not exists profiles_username_unique
  on public.profiles (lower(username));
