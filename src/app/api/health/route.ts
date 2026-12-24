import { sql } from "drizzle-orm";
import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";

export async function GET() {
  const timestamp = new Date().toISOString();

  if (!process.env.DATABASE_URL) {
    return NextResponse.json(
      {
        status: "degraded",
        database: "unconfigured",
        timestamp,
      },
      { status: 503 },
    );
  }

  try {
    const db = getDb();
    await db.execute(sql`SELECT 1`);

    return NextResponse.json({
      status: "ok",
      database: "connected",
      timestamp,
    });
  } catch {
    return NextResponse.json(
      {
        status: "error",
        database: "unreachable",
        timestamp,
      },
      { status: 503 },
    );
  }
}
