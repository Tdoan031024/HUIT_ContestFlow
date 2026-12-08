import { getCurrentUser } from '@/lib/auth';
import { unauthorized } from '@/lib/api';
import { prisma } from '@/lib/prisma';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

type Progress = { submitted: number; expected: number; percent: number };

function progress(submitted: number, expected: number): Progress {
  return { submitted, expected, percent: expected ? Math.min(100, Math.round(submitted / expected * 100)) : 0 };
}

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return unauthorized();
  const isAdmin = user.systemRole === 'ADMIN';
  const competitionWhere = isAdmin
    ? { status: { not: 'ARCHIVED' as const } }
    : { status: { not: 'ARCHIVED' as const }, members: { some: { userId: user.id } } };
  const [competitions, competitionCount, contestantCount] = await Promise.all([
    prisma.competition.findMany({
      where: competitionWhere,
      orderBy: { updatedAt: 'desc' },
      take: 8,
      include: {
        _count: { select: { contestants: true } },
        rounds: { where: { sequence: 1 }, orderBy: { sequence: 'asc' }, select: { id: true, name: true, sequence: true, status: true, _count: { select: { entries: true } } } },
      },
    }),
    prisma.competition.count({ where: competitionWhere }),
    prisma.contestant.count({ where: { status: 'ACTIVE', competition: competitionWhere } }),
  ]);
  const competitionIds = competitions.map(({ id }) => id);
  const allCompetitions = await prisma.competition.findMany({ where: competitionWhere, select: { id: true, name: true } });
  const allCompetitionIds = allCompetitions.map(({ id }) => id);

  if (!isAdmin) {
    const assignments = allCompetitionIds.length ? await prisma.judgeAssignment.findMany({
      where: { userId: user.id, competitionId: { in: allCompetitionIds }, user: { isActive: true }, round: { sequence: 1 } },
      select: {
        competitionId: true,
        roundId: true,
        entryId: true,
        round: { select: { entries: { where: { status: 'ACTIVE' }, select: { id: true } } } },
      },
    }) : [];
    const taskEntries = new Map<string, Set<string>>();
    for (const assignment of assignments) {
      const key = `${assignment.competitionId}:${assignment.roundId}`;
      const set = taskEntries.get(key) ?? new Set<string>();
      for (const entry of assignment.round.entries) {
        if (!assignment.entryId || assignment.entryId === entry.id) set.add(entry.id);
      }
      taskEntries.set(key, set);
    }
    const allEntryIds = [...new Set([...taskEntries.values()].flatMap((entries) => [...entries]))];
    const ownSheets = allEntryIds.length ? await prisma.scoreSheet.findMany({
      where: { judgeId: user.id, entryId: { in: allEntryIds }, status: 'SUBMITTED' },
      select: { competitionId: true, roundId: true, entryId: true },
    }) : [];
    const submittedByRound = new Map<string, Set<string>>();
    const submittedByCompetition = new Map<string, Set<string>>();
    for (const sheet of ownSheets) {
      const roundKey = `${sheet.competitionId}:${sheet.roundId}`;
      const roundSet = submittedByRound.get(roundKey) ?? new Set<string>();
      roundSet.add(sheet.entryId);
      submittedByRound.set(roundKey, roundSet);
      const competitionSet = submittedByCompetition.get(sheet.competitionId) ?? new Set<string>();
      competitionSet.add(`${sheet.roundId}:${sheet.entryId}`);
      submittedByCompetition.set(sheet.competitionId, competitionSet);
    }
    const visibleCompetitions = competitions.flatMap((competition) => {
      const rounds = competition.rounds.flatMap((round) => {
        const key = `${competition.id}:${round.id}`;
        const entries = taskEntries.get(key);
        // Keep an assigned competition visible even while it has no active entries.
        if (!entries) return [];
        return [{ ...round, _count: { entries: entries.size, scoreSheets: submittedByRound.get(key)?.size ?? 0 } }];
      });
      if (!rounds.length) return [];
      const expected = rounds.reduce((sum, round) => sum + round._count.entries, 0);
      const submitted = submittedByCompetition.get(competition.id)?.size ?? 0;
      return [{ ...competition, _count: { ...competition._count, contestants: expected }, rounds, progress: progress(submitted, expected) }];
    });
    const visibleCompetitionIds = visibleCompetitions.map(({ id }) => id);
    const activities = visibleCompetitionIds.length ? await prisma.auditEvent.findMany({
      where: { competitionId: { in: visibleCompetitionIds }, actorId: user.id },
      orderBy: { createdAt: 'desc' }, take: 6,
      include: { actor: { select: { fullName: true } }, competition: { select: { name: true } } },
    }) : [];
    const expected = [...taskEntries.values()].reduce((sum, entries) => sum + entries.size, 0);
    const submitted = ownSheets.length;
    return Response.json({
      systemRole: user.systemRole,
      stats: { competitionCount: new Set([...taskEntries.keys()].map((key) => key.split(':', 1)[0])).size, contestantCount: expected, judgeCount: 0, ...progress(submitted, expected), submittedScores: submitted, expectedScores: expected },
      competitions: visibleCompetitions,
      activities,
    });
  }

  const [rounds, judgeAssignments, activities] = await Promise.all([
    prisma.competitionRound.findMany({
      where: { competitionId: { in: allCompetitionIds }, sequence: 1 },
      select: {
        id: true, competitionId: true, name: true, sequence: true, status: true, requiredJudgeCount: true, allowAdvanceWithGaps: true,
        session: { select: { state: true } },
        activeRubricVersion: { select: { criteria: { select: { id: true } } } },
        entries: { where: { status: 'ACTIVE' }, select: { id: true, entryCode: true, contestant: { select: { displayName: true } } } },
        assignments: { where: { user: { isActive: true, systemRole: 'JUDGE' } }, select: { userId: true, entryId: true } },
        scoreSheets: { where: { status: 'SUBMITTED', entry: { status: 'ACTIVE' } }, select: { entryId: true } },
        snapshots: { orderBy: { version: 'desc' }, take: 1, select: { version: true, published: true } },
      },
    }),
    allCompetitionIds.length ? prisma.judgeAssignment.findMany({ where: { competitionId: { in: allCompetitionIds }, user: { systemRole: 'JUDGE', isActive: true } }, distinct: ['userId'], select: { userId: true } }) : Promise.resolve([]),
    allCompetitionIds.length ? prisma.auditEvent.findMany({
      where: { competitionId: { in: allCompetitionIds } }, orderBy: { createdAt: 'desc' }, take: 6,
      include: { actor: { select: { fullName: true } }, competition: { select: { name: true } } },
    }) : Promise.resolve([]),
  ]);

  const roundByCompetition = new Map<string, typeof rounds>();
  const progressByCompetition = new Map<string, Progress>();
  const actionItems: { id: string; kind: string; title: string; detail: string; href: string }[] = [];
  for (const round of rounds) {
    const competitionRounds = roundByCompetition.get(round.competitionId) ?? [];
    competitionRounds.push(round);
    roundByCompetition.set(round.competitionId, competitionRounds);
    const competition = allCompetitions.find((item) => item.id === round.competitionId);
    if (!competition) continue;
    const href = `/competitions/${round.competitionId}/scores`;
    if (round.session?.state === 'LIVE') actionItems.push({ id: `${round.id}-live`, kind: 'live', title: 'Theo dõi phiếu chấm đang diễn ra', detail: competition.name, href });
    if (round.entries.length && !round.activeRubricVersion?.criteria.length) actionItems.push({ id: `${round.id}-rubric`, kind: 'attention', title: `Chưa có tiêu chí chấm`, detail: competition.name, href: `/competitions/${round.competitionId}/rubric` });
    const missingCoverage = round.entries.filter((entry) => {
      const assigned = new Set(round.assignments.map((item) => item.userId));
      return assigned.size < round.requiredJudgeCount;
    });
    if (missingCoverage.length) actionItems.push({ id: `${round.id}-coverage`, kind: 'attention', title: `Thiếu phân công giám khảo`, detail: `${competition.name} · ${missingCoverage.length} thí sinh chưa đủ người chấm`, href: `/competitions/${round.competitionId}/judges` });
    const submittedByEntry = new Map<string, number>();
    for (const sheet of round.scoreSheets) {
      submittedByEntry.set(sheet.entryId, (submittedByEntry.get(sheet.entryId) ?? 0) + 1);
    }
    const submitted = round.entries.reduce((sum, entry) => sum + Math.min(submittedByEntry.get(entry.id) ?? 0, round.requiredJudgeCount), 0);
    const expected = round.entries.length * round.requiredJudgeCount;
    const previous = progressByCompetition.get(round.competitionId);
    progressByCompetition.set(round.competitionId, progress((previous?.submitted ?? 0) + submitted, (previous?.expected ?? 0) + expected));
    if (round.status === 'COMPLETED' && submitted < expected) actionItems.push({ id: `${round.id}-scores`, kind: 'attention', title: `Còn thiếu phiếu chấm`, detail: `${competition.name} · ${submitted}/${expected} phiếu`, href: `/competitions/${round.competitionId}/scores` });
    if (round.status === 'COMPLETED' && round.snapshots[0] && !round.snapshots[0].published) actionItems.push({ id: `${round.id}-publish`, kind: 'publish', title: `Kết quả chờ công bố`, detail: `${competition.name} · phiên bản ${round.snapshots[0].version}`, href: `/competitions/${round.competitionId}/results` });
  }
  const totalExpected = [...progressByCompetition.values()].reduce((sum, item) => sum + item.expected, 0);
  const submittedScores = [...progressByCompetition.values()].reduce((sum, item) => sum + item.submitted, 0);
  return Response.json({
    systemRole: user.systemRole,
    stats: { competitionCount, contestantCount, judgeCount: judgeAssignments.length, ...progress(submittedScores, totalExpected), submittedScores, expectedScores: totalExpected },
    competitions: competitions.map((competition) => ({
      ...competition,
      progress: progressByCompetition.get(competition.id) ?? progress(0, 0),
      needsSetup: !(roundByCompetition.get(competition.id) ?? []).some((round) =>
        round.entries.length > 0 && Boolean(round.activeRubricVersion?.criteria.length)
        && (round.allowAdvanceWithGaps || new Set(round.assignments.map((assignment) => assignment.userId)).size >= round.requiredJudgeCount),
      ),
      rounds: (roundByCompetition.get(competition.id) ?? []).map((round) => ({ ...round, _count: { entries: round.entries.length, scoreSheets: round.scoreSheets.length, assignments: round.assignments.length } })),
    })),
    activities,
    actionItems: actionItems.slice(0, 12),
  });
}
