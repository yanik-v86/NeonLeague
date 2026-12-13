import type { Metadata } from 'next'
import { LoginForm } from '@/components/admin/login-form'

export const metadata: Metadata = {
  title: 'Вход в админ-панель'
}

export default function AdminLoginPage() {
  return <LoginForm />
}
