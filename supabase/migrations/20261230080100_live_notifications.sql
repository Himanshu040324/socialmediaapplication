-- Tells a person's open pages that there is a new notification, so that the bell changes
-- without a reload.
--
-- The message is empty on purpose; Supabase only adds a random id of its own. The page then
-- loads its notifications the usual way, with the rules and column rights of the table, so
-- nothing private is sent here. Supabase deletes the messages after three days.
--
-- The table itself is not in the publication `supabase_realtime`. Realtime would hide the
-- column `actor_id` there, but it would tell everyone who listens which rows were deleted,
-- and signed-out visitors that there is a new row (not what is in it).

create function public.announce_notification()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  -- The last value makes the channel private, which means that the rule below applies.
  perform realtime.send('{}', 'new', 'notifications:' || new.user_id, true);
  return null;
end;
$$;

create trigger announce_notification after insert on public.notifications
  for each row execute function public.announce_notification();

-- Everyone can listen to their own channel and to no other one. Without a rule for insert,
-- nobody can send messages there.
create policy "People listen to their own notifications" on realtime.messages
  for select to authenticated
  using (
    extension = 'broadcast'
    and (select realtime.topic()) = 'notifications:' || (select auth.uid())
  );
