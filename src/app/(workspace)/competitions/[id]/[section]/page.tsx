import { CompetitionWorkspace } from '@/components/competition-workspace';
import { redirect } from 'next/navigation';
import { requireSignedInPage } from '@/lib/page-auth';

export async function generateMetadata({ params }: { params: Promise<{ section: string }> }) {
  const { section } = await params;
  const titles: Record<string, string> = {
    contestants: 'Thí sinh', judges: 'Giám khảo', rubric: 'Tiêu chí chấm',
    live: 'Điều phối trực tiếp', scores: 'Phiếu chấm', results: 'Kết quả', activity: 'Nhật ký',
  };
  return { title: `${titles[section] ?? 'Cuộc thi'} | HUIT ContestFlow` };
}

export default async function CompetitionSectionPage({ params }: { params: Promise<{ id: string; section: string }> }) {
  const user = await requireSignedInPage();
  const { id, section } = await params;
  const allowedSections = ['contestants', 'judges', 'rubric', 'live', 'scores', 'results', 'activity'];
  if (!allowedSections.includes(section)) redirect('/competitions');
  if (user.systemRole !== 'ADMIN' && section !== 'results') redirect('/judge');
  return <CompetitionWorkspace id={id} section={section} />;
}
