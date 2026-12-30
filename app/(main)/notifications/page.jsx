import { createClient } from '@/utils/supabase/server'
import NotificationsClient from '@/components/NotificationsClient'
import { requireUser } from '@/lib/auth'
import { getFirstNotificationPage } from '@/lib/notifications'
import { getNotificationsTitle, parseNotificationView } from '@/lib/notificationView'

export async function generateMetadata({ searchParams }) {
  const { show } = await searchParams
  return { title: getNotificationsTitle(parseNotificationView(show)) }
}

export default async function NotificationsPage({ searchParams }) {
  const user = await requireUser()
  const supabase = await createClient()

  const { show } = await searchParams
  const query = { userId: user.id, show: parseNotificationView(show) }

  // Fetch first page server-side for instant render
  return (
    <NotificationsClient
      query={query}
      firstPage={await getFirstNotificationPage(supabase, query)}
    />
  )
}
