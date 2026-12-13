export const runtime = "nodejs";
export const dynamic = "force-dynamic";

import fs from "fs/promises";
import path from "path";
import { NextResponse } from "next/server";
import { getServerSession } from "@/lib/getServerSession";

const LOGOS_DIR = path.join(process.cwd(), "public", "announcement_logos");
const ALLOWED_EXTENSIONS = new Set([".png", ".jpg", ".jpeg", ".webp", ".svg"]);
const ALLOWED_MIMES = new Set([
  "image/png",
  "image/jpeg",
  "image/jpg",
  "image/webp",
  "image/svg+xml",
]);
const MAX_LOGO_SIZE_BYTES = 2 * 1024 * 1024; // 2MB

export async function GET() {
  try {
    const session = await getServerSession();
    if (!session || session.user.user_type_id !== 1) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await fs.mkdir(LOGOS_DIR, { recursive: true });
    const entries = await fs.readdir(LOGOS_DIR, { withFileTypes: true });

    const logos = entries
      .filter((entry) => {
        if (!entry.isFile()) return false;
        const ext = path.extname(entry.name).toLowerCase();
        return ALLOWED_EXTENSIONS.has(ext);
      })
      .map((entry) => ({
        name: entry.name,
        url: `/announcement_logos/${encodeURIComponent(entry.name)}`,
      }))
      .sort((a, b) => a.name.localeCompare(b.name));

    return NextResponse.json({ logos });
  } catch (error) {
    console.error("Error listing announcement logos:", error);
    return NextResponse.json(
      { error: "Failed to load announcement logos" },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const session = await getServerSession();
    if (!session || session.user.user_type_id !== 1) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const formData = await req.formData();
    const file = formData.get("file") as File | null;

    if (!file) {
      return NextResponse.json(
        { error: "No logo file provided" },
        { status: 400 }
      );
    }

    const ext = path.extname(file.name).toLowerCase();
    if (!ALLOWED_EXTENSIONS.has(ext) || (file.type && !ALLOWED_MIMES.has(file.type))) {
      return NextResponse.json(
        { error: "Only PNG, JPG, WebP, or SVG images are allowed" },
        { status: 400 }
      );
    }

    if (file.size > MAX_LOGO_SIZE_BYTES) {
      return NextResponse.json(
        { error: "Logo file size must be 2MB or less" },
        { status: 400 }
      );
    }

    await fs.mkdir(LOGOS_DIR, { recursive: true });

    const baseName = path
      .basename(file.name, ext)
      .replace(/[^a-zA-Z0-9_-]/g, "-")
      .replace(/-+/g, "-")
      .replace(/^-|-$/g, "") || "logo";

    let finalName = `${baseName}${ext}`;
    const targetPath = path.join(LOGOS_DIR, finalName);

    try {
      await fs.access(targetPath);
      finalName = `${baseName}-${Date.now()}${ext}`;
    } catch {
      // File doesn't exist yet; safe to use original sanitized name
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    await fs.writeFile(path.join(LOGOS_DIR, finalName), buffer);

    return NextResponse.json({
      success: true,
      logo: {
        name: finalName,
        url: `/announcement_logos/${encodeURIComponent(finalName)}`,
      },
    });
  } catch (error) {
    console.error("Error uploading announcement logo:", error);
    return NextResponse.json(
      { error: "Failed to upload logo" },
      { status: 500 }
    );
  }
}
