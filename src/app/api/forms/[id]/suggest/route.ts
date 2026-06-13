import { NextRequest, NextResponse } from "next/server";
import { extractInputFields } from "@/lib/automation";
import { suggestMappings } from "@/lib/ai-mapping";
import { getPrisma } from "@/lib/prisma";
import { getBaseUrl, resolveTargetUrl } from "@/lib/url";

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  const prisma = getPrisma();
  const form = await prisma.targetForm.findUnique({ where: { id } });

  if (!form) {
    return NextResponse.json({ error: "Target form not found" }, { status: 404 });
  }

  const targetUrl = resolveTargetUrl(form.url, getBaseUrl(request));
  const fields = await extractInputFields(targetUrl);
  const suggestions = await suggestMappings(fields);

  for (const suggestion of suggestions) {
    await prisma.fieldMapping.upsert({
      where: {
        targetFormId_masterField_targetField: {
          targetFormId: id,
          masterField: suggestion.masterField,
          targetField: suggestion.targetField,
        },
      },
      update: {
        targetLabel: suggestion.targetLabel,
        confidence: suggestion.confidence,
        source: process.env.OPENAI_API_KEY ? "openai" : "heuristic",
      },
      create: {
        targetFormId: id,
        masterField: suggestion.masterField,
        targetField: suggestion.targetField,
        targetLabel: suggestion.targetLabel,
        confidence: suggestion.confidence,
        approved: false,
        source: process.env.OPENAI_API_KEY ? "openai" : "heuristic",
      },
    });
  }

  const updatedForm = await prisma.targetForm.findUnique({
    where: { id },
    include: { fieldMappings: { orderBy: [{ approved: "desc" }, { confidence: "desc" }] } },
  });

  return NextResponse.json({
    fields,
    suggestions,
    targetForm: updatedForm,
    usedOpenAI: Boolean(process.env.OPENAI_API_KEY),
  });
}
