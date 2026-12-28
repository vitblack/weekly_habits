import type { Prisma } from '../generated/prisma/client.js';

/**
 * A parent is about to leave the family, by choice or by deleting their account: the other
 * parent takes over what they made for the rest of the family, so none of it goes with them.
 * Returns that parent's id, or null when there is no other one.
 */
export async function handOverFamily(
  tx: Prisma.TransactionClient,
  familyId: string,
  leaverId: string,
): Promise<string | null> {
  const heir = await tx.familyMember.findFirst({
    where: { familyId, userId: { not: leaverId }, role: { in: ['OWNER', 'PARENT'] } },
    orderBy: { createdAt: 'asc' },
  });
  if (!heir) return null;

  const leaver = await tx.familyMember.findUnique({ where: { userId: leaverId } });
  if (leaver?.role === 'OWNER' && heir.role !== 'OWNER') {
    await tx.familyMember.update({ where: { userId: heir.userId }, data: { role: 'OWNER' } });
  }
  await tx.habit.updateMany({
    where: { createdById: leaverId, assignees: { some: { userId: { not: leaverId } } } },
    data: { createdById: heir.userId },
  });
  await tx.habitLog.updateMany({
    where: { loggedById: leaverId, userId: { not: leaverId } },
    data: { loggedById: heir.userId },
  });
  return heir.userId;
}

/**
 * Habits a parent shares with the children become two: the family keeps one, and the parent
 * leaves with their own copy and their own check-ins. Only its assignees' managers can edit
 * a habit, so a shared one would be stuck once they are no longer in the same family.
 */
export async function splitSharedHabits(
  tx: Prisma.TransactionClient,
  leaverId: string,
): Promise<void> {
  const shared = await tx.habit.findMany({
    where: {
      AND: [
        { assignees: { some: { userId: leaverId } } },
        { assignees: { some: { userId: { not: leaverId } } } },
      ],
    },
    include: { reminders: true },
  });
  for (const { id, reminders, ...habit } of shared) {
    const copy = await tx.habit.create({
      data: {
        ...habit,
        createdById: leaverId,
        assignees: { create: { userId: leaverId } },
        reminders: { create: reminders.map(({ time }) => ({ time })) },
      },
    });
    await tx.habitLog.updateMany({
      where: { habitId: id, userId: leaverId },
      data: { habitId: copy.id },
    });
    await tx.habitAssignee.delete({ where: { habitId_userId: { habitId: id, userId: leaverId } } });
  }
}
