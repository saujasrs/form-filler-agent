import { NextRequest, NextResponse } from "next/server";
import { runAutomation } from "@/lib/automation";
import { getBaseUrl } from "@/lib/url";
import { runAutomationSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function POST(request: NextRequest) {
  const body = await request.json();
  const parsed = runAutomationSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  const run = await runAutomation({
    ...parsed.data,
    baseUrl: getBaseUrl(request),
  });

  return NextResponse.json(run);
}
