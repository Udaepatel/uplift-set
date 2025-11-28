import { prisma } from "../config/db.config";

/**
 * Helper: Get database User ID from Clerk ID
 *
 * This utility function maps Clerk user IDs to internal database User IDs.
 * Used across multiple controllers for OAuth flows and user operations.
 *
 * @param clerkId - The Clerk user ID
 * @returns The database User ID, or null if not found
 */
export async function getDatabaseUserId(
  clerkId: string
): Promise<string | null> {
  const user = await prisma.user.findUnique({
    where: {
      clerkId: clerkId,
    },
    select: {
      id: true,
    },
  });
  return user?.id || null;
}
