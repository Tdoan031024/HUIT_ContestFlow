import { connection } from 'next/server';
import { PasswordRecoveryForm } from '@/components/password-recovery-form';

export const metadata = { title: 'Khôi phục mật khẩu | HUIT ContestFlow' };

export default async function ForgotPasswordPage() {
  await connection();
  return <PasswordRecoveryForm mode="request" />;
}
