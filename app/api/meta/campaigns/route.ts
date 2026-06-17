import { NextResponse } from "next/server";
import { getCampaigns } from "@/lib/meta-api";

// GET /api/meta/campaigns
// Lista as campanhas com status, objetivo e orçamento.
export async function GET() {
  try {
    const data = await getCampaigns();
    return NextResponse.json({ data });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
