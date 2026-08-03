import { db } from "./src/db/index.ts";
import { users } from "./src/db/schema.ts";

async function check() {
  try {
    const result = await db.select().from(users);

    console.log("Users in PostgreSQL:", result.length);
    console.log(result);

  } catch (error) {
    console.error("Database check failed:", error);
  }

  process.exit(0);
}

check();