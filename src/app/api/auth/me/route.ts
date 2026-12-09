import { NextResponse } from "next/server";
import { requireOrganization } from "@/lib/auth";

export async function GET() {
  const organization = await requireOrganization();
  if (!organization) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  return NextResponse.json({ organization });
}
