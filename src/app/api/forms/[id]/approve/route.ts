import { NextRequest, NextResponse } from "next/server";
import { getPrisma } from "@/lib/prisma";
import { approveMappingsSchema } from "@/lib/validation";

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  const body = await request.json();
  const parsed = approveMappingsSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  const prisma = getPrisma();

  await prisma.$transaction(
    parsed.data.mappings.map((mapping) =>
      prisma.fieldMapping.upsert({
        where: {
          targetFormId_masterField_targetField: {
            targetFormId: id,
            masterField: mapping.masterField,
            targetField: mapping.targetField,
          },
        },
        update: {
          targetLabel: mapping.targetLabel,
          confidence: mapping.confidence,
          approved: true,
        },
        create: {
          targetFormId: id,
          masterField: mapping.masterField,
          targetField: mapping.targetField,
          targetLabel: mapping.targetLabel,
          confidence: mapping.confidence,
          approved: true,
          source: "approved",
        },
      }),
    ),
  );

  const targetForm = await prisma.targetForm.findUnique({
    where: { id },
    include: { fieldMappings: { orderBy: [{ approved: "desc" }, { confidence: "desc" }] } },
  });

  return NextResponse.json(targetForm);
}
