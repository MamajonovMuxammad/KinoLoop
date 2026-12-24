import { createTestDb } from "../support/db";

async function main() {
  const { pool } = await createTestDb("kinoloop_e2e");
  await pool.end();
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
