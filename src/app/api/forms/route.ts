import { NextRequest, NextResponse } from "next/server";
import { getPrisma } from "@/lib/prisma";
import { targetFormSchema } from "@/lib/validation";

export async function POST(request: NextRequest) {
  const body = await request.json();
  const parsed = targetFormSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  const prisma = getPrisma();
  const form = await prisma.targetForm.create({
    data: {
      name: parsed.data.name,
      url: parsed.data.url,
      description: parsed.data.description,
      submitMode: "STOP_BEFORE_SUBMIT",
    },
    include: { fieldMappings: true },
  });

  return NextResponse.json(form, { status: 201 });
}
