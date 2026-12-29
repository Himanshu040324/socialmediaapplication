import { createClient } from '@/utils/supabase/server'
import NotificationsClient from '@/components/NotificationsClient'
import { requireUser } from '@/lib/auth'
import { NOTIFICATION_COLUMNS, toNotification } from '@/lib/notifications'

export default async function NotificationsPage() {
  const supabase = await createClient()

  const user = await requireUser()

  // Fetch first page server-side for instant render
  const { data } = await supabase
    .from('notifications')
    .select(NOTIFICATION_COLUMNS)
    .eq('user_id', user.id)
    .order('created_at', { ascending: false })
    .limit(30)

  const initial = (data ?? []).map(toNotification)

  return <NotificationsClient userId={user.id} initialNotifications={initial} />
}