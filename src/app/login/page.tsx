import { connection } from 'next/server';
import { AuthForm } from '@/components/auth-form';

export default async function LoginPage() {
  await connection();
  return <AuthForm />;
}
