import { NextRequest, NextResponse } from "next/server";
import fs from "fs";
import path from "path";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  const file = request.nextUrl.searchParams.get("file");
  if (!file) {
    return NextResponse.json({ error: "Missing file parameter" }, { status: 400 });
  }

  const safeName = path.basename(file);
  const filePath = path.join(
    process.cwd(),
    "public",
    "uploads",
    "billing-slips",
    safeName
  );

  if (!fs.existsSync(filePath)) {
    return NextResponse.json({ error: "Slip file not found" }, { status: 404 });
  }

  const buffer = fs.readFileSync(filePath);
  const lower = safeName.toLowerCase();
  const contentType = lower.endsWith(".pdf")
    ? "application/pdf"
    : lower.endsWith(".png")
    ? "image/png"
    : "image/jpeg";

  return new NextResponse(buffer, {
    status: 200,
    headers: {
      "Content-Type": contentType,
      "Content-Disposition": `inline; filename="${safeName}"`,
      "Cache-Control": "private, max-age=3600",
    },
  });
}
