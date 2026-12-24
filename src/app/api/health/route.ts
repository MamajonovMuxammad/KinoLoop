import { connection } from "next/server";
import { getDb } from "@/db/client";
import { isDatabaseAlive } from "@/db/health";

export async function GET() {
  await connection();
  const alive = await isDatabaseAlive(getDb());
  return Response.json({ status: alive ? "ok" : "error" }, { status: alive ? 200 : 503 });
}
