import { prisma } from './prisma';

/**
 * Validates the ABC ID format (must be 12 digits)
 * In a real implementation, this would call the National Academic Depository (NAD) API.
 */
export const verifyAbcId = async (abcId: string): Promise<boolean> => {
  // Simulate network delay
  await new Promise(resolve => setTimeout(resolve, 800));
  
  const isValidFormat = /^\d{12}$/.test(abcId);
  if (!isValidFormat) return false;

  // Stub NAD validation (let's say 123456789012 is always valid if format is correct for MVP)
  return true;
};

/**
 * Syncs a Credit Award to the student's ABC account.
 * Updates the abcSyncStatus field of the CreditAward.
 */
export const syncCreditToAbc = async (creditAwardId: string) => {
  try {
    const award = await prisma.creditAward.findUnique({
      where: { id: creditAwardId },
      include: {
        user: { include: { studentProfile: true } }
      }
    });

    if (!award) throw new Error('CreditAward not found');
    if (award.abcSyncStatus === 'SYNCED') return; // Already synced

    // Only attempt sync if student has a verified ABC ID
    const abcIdVerified = award.user.studentProfile?.abcIdVerified;
    if (!abcIdVerified) {
      // We can fail it if they don't have an ID linked, or just leave it pending
      await prisma.creditAward.update({
        where: { id: creditAwardId },
        data: { abcSyncStatus: 'FAILED' }
      });
      return;
    }

    // Simulate external API call to NAD
    // We'll introduce a 20% random failure rate to test the retry mechanism
    const isSuccess = Math.random() > 0.2;

    if (isSuccess) {
      await prisma.creditAward.update({
        where: { id: creditAwardId },
        data: { abcSyncStatus: 'SYNCED' }
      });
    } else {
      await prisma.creditAward.update({
        where: { id: creditAwardId },
        data: { abcSyncStatus: 'FAILED' }
      });
    }
  } catch (error) {
    console.error(`Error in syncCreditToAbc for award ${creditAwardId}:`, error);
    await prisma.creditAward.update({
      where: { id: creditAwardId },
      data: { abcSyncStatus: 'FAILED' }
    });
  }
};
