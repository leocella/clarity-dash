import { NextRequest, NextResponse } from "next/server";
import { getCampaignInsights } from "@/lib/meta-api";
import type { DatePreset } from "@/lib/types";

// GET /api/meta/insights?period=last_30d
// Útil para debug ou para consumir os dados fora da dashboard.
export async function GET(req: NextRequest) {
  const period =
    (req.nextUrl.searchParams.get("period") as DatePreset) || "last_30d";

  try {
    const data = await getCampaignInsights(period);
    return NextResponse.json({ data });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
