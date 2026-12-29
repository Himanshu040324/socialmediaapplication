import { createClient } from '@/utils/supabase/server'
import { getHomePath } from '@/lib/homePath'
import { redirect } from 'next/navigation'

export default async function AuthLayout({ children }) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (user) redirect(await getHomePath(supabase, user.id))

  return <>{children}</>
}