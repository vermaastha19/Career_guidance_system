"use server";

import { db } from "@/lib/prisma";
import { auth } from "@clerk/nextjs/server";
import { revalidatePath } from "next/cache";

/**
 * Update user profile
 */
export async function updateUser(data) {
  try {
    const { userId } = await auth();
    if (!userId) throw new Error("Unauthorized");

    // Fetch the user
    const user = await db.user.findUnique({
      where: { clerkUserId: userId },
    });
    if (!user) throw new Error("User not found");

    // ✅ Ensure industry exists first in industryInsight table
    await db.industryInsight.upsert({
      where: { industry: data.industry },
      update: {},
      create: {
        industry: data.industry,
        salaryRanges: [],
        growthRate: 50.0, // ✅ Float value
        demandLevel: "Medium",
        topSkills: [],
        marketOutlook: "Stable",
        keyTrends: [],
        recommendedSkills: [],
        nextUpdate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      },
    });

    // Convert skills string to array safely
    const skillsArray =
      data.skills && typeof data.skills === "string"
        ? data.skills.split(",").map((s) => s.trim())
        : [];

    // Update user profile
    const updatedUser = await db.user.update({
      where: { id: user.id },
      data: {
        industry: data.industry,
        experience: data.experience,
        bio: data.bio,
        skills: skillsArray,
      },
    });

    revalidatePath("/"); // Refresh Next.js cache
    return updatedUser;
  } catch (error) {
    console.error("UpdateUser Failed:", error);
    throw new Error("Failed to update profile: " + error.message);
  }
}

/**
 * Check if user completed onboarding
 */
export async function getUserOnboardingStatus() {
  const { userId } = await auth();
  if (!userId) throw new Error("Unauthorized");

  const user = await db.user.findUnique({
    where: { clerkUserId: userId },
    select: { industry: true },
  });

  return { isOnboarded: !!user?.industry };
}

