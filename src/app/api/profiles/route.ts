import { NextRequest, NextResponse } from "next/server";
import { getPrisma } from "@/lib/prisma";
import { customerProfileSchema } from "@/lib/validation";

export async function POST(request: NextRequest) {
  const body = await request.json();
  const parsed = customerProfileSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  const prisma = getPrisma();
  const profile = await prisma.customerProfile.create({
    data: {
      ...parsed.data,
      dateOfBirth: new Date(parsed.data.dateOfBirth),
    },
  });

  return NextResponse.json(profile, { status: 201 });
}
