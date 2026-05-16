'use client'
import { Button, message } from 'antd'
import { useRouter } from 'next/navigation'
import { createClient } from '@/config/supabase-browser-config'
import {useState} from "react";


export default function ClientLogoutButton() {
  const router = useRouter()
  const [messageApi, contextHolder] = message.useMessage()
  const [loading, setLoading] = useState(false)
  const db = createClient()
  const handleLogout = async () => {
    try {
      setLoading(true)
      const { error } = await db.auth.signOut()
      if (error) {
        throw new Error(error.message)
      } else {
        messageApi.success("Logout successful")
        router.push("/authorization")
      }
    } catch (error: any) {
      messageApi.error(error.message)
    } finally {
      setLoading(false)
    }
  }
  return (
    <>
      {contextHolder}
      <Button danger loading={loading} onClick={handleLogout}>Logout</Button>
    </>
  )
}
