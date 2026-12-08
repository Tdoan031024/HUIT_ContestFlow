import { connection } from 'next/server';
import { AuthForm } from '@/components/auth-form';

export const metadata = { title: 'Đăng nhập | HUIT ContestFlow' };

export default async function LoginPage() {
  await connection();
  return <AuthForm />;
}
