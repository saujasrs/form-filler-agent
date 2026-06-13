import { NextResponse } from "next/server";
import { getPrisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function GET() {
  const prisma = getPrisma();
  const [profiles, targetForms, runs] = await Promise.all([
    prisma.customerProfile.findMany({ orderBy: { createdAt: "desc" } }),
    prisma.targetForm.findMany({
      orderBy: { createdAt: "asc" },
      include: { fieldMappings: { orderBy: [{ approved: "desc" }, { confidence: "desc" }] } },
    }),
    prisma.automationRun.findMany({
      orderBy: { createdAt: "desc" },
      take: 12,
      include: { customerProfile: true, targetForm: true },
    }),
  ]);

  const metrics = runs.reduce(
    (acc, run) => {
      acc.timeSavedSeconds += run.timeSavedSeconds;
      acc.fieldsFilled += run.fieldsFilled;
      acc.formsCompleted += run.formsCompleted;
      return acc;
    },
    { timeSavedSeconds: 0, fieldsFilled: 0, formsCompleted: 0 },
  );

  return NextResponse.json({ profiles, targetForms, runs, metrics });
}
