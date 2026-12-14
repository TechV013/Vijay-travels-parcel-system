/**
 * Seeds the Vijay Travels Neon database with the first accounts and the one
 * parcel row carried over from the old Supabase project.
 *
 * Usage: node seed.js
 * Reads DATABASE_URL from .env.local, falls back to the local dev connection.
 */
const fs = require("node:fs");
const path = require("node:path");
const { Pool } = require("pg");
const bcrypt = require("bcryptjs");

function readDatabaseUrl() {
  if (process.env.DATABASE_URL) return process.env.DATABASE_URL;

  const envPath = path.join(__dirname, ".env.local");
  if (fs.existsSync(envPath)) {
    const line = fs
      .readFileSync(envPath, "utf8")
      .split(/\r?\n/)
      .find((row) => row.startsWith("DATABASE_URL="));
    if (line) {
      return line.slice("DATABASE_URL=".length).trim().replace(/^"|"$/g, "");
    }
  }

  throw new Error("DATABASE_URL is not configured.");
}

const ACCOUNTS = [
  {
    email: "admin@vijaytravels.in",
    full_name: "Vijay (Owner)",
    role: "admin",
    password: "VijayTravels@1234",
  },
  {
    email: "operator@vijaytravels.in",
    full_name: "Register Operator",
    role: "operator",
    password: "Operator@1234",
  },
];

const pool = new Pool({ connectionString: readDatabaseUrl() });

async function upsertAccount(client, account) {
  const passwordHash = await bcrypt.hash(account.password, 10);

  const { rows } = await client.query(
    `INSERT INTO public.profiles (email, full_name, role, password_hash, is_active)
     VALUES ($1, $2, $3, $4, true)
     ON CONFLICT (email) DO UPDATE
       SET full_name = EXCLUDED.full_name,
           role = EXCLUDED.role,
           password_hash = EXCLUDED.password_hash,
           is_active = true
     RETURNING id, email, role`,
    [account.email, account.full_name, account.role, passwordHash],
  );

  return rows[0];
}

(async () => {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");

    const admin = await upsertAccount(client, ACCOUNTS[0]);
    const operator = await upsertAccount(client, ACCOUNTS[1]);
    console.log("OK: accounts", admin.email, admin.role, "|", operator.email, operator.role);

    // Attribute the seeded row to the owner so the audit trigger and the
    // created_by policy see a real actor.
    await client.query("SELECT set_config('app.current_user_id', $1, true)", [
      admin.id,
    ]);

    const existing = await client.query(
      "SELECT id FROM public.parcels WHERE parcel_number = 'VT-000001'",
    );

    if (existing.rowCount === 0) {
      await client.query(
        `INSERT INTO public.parcels (
           parcel_number, booking_date, sender_name, sender_phone,
           receiver_name, receiver_phone, origin, destination,
           goods_description, collection_amount, driver_payable,
           payment_status, notes, created_by, updated_by
         ) VALUES (
           'VT-000001',
           (now() AT TIME ZONE 'Asia/Kolkata')::date,
           'Unknown sender', '0000000000',
           'Unknown receiver', '0000000000',
           'Sikar', 'Sikar',
           'Parcel (details to confirm)', 1200, 500,
           'pending',
           'Imported from the old Supabase register. Sender and receiver details were not included in the export.',
           $1, $1
         )`,
        [admin.id],
      );
      console.log("OK: parcel VT-000001 inserted");
    } else {
      console.log("SKIP: parcel VT-000001 already exists");
    }

    // Keep parcel numbering continuous with the imported register.
    await client.query("SELECT setval('public.parcel_number_seq', 1, true)");
    console.log("OK: parcel_number_seq set to 1");

    await client.query("COMMIT");

    const summary = await client.query(
      "SELECT (SELECT count(*) FROM public.profiles) AS profiles, (SELECT count(*) FROM public.parcels) AS parcels, (SELECT count(*) FROM public.expenses) AS expenses, (SELECT count(*) FROM public.activity_log) AS activity",
    );
    console.log("SUMMARY", summary.rows[0]);
    console.log(
      "LOGIN:",
      ACCOUNTS.map((a) => `${a.email} / ${a.password}`).join("  |  "),
    );
  } catch (error) {
    await client.query("ROLLBACK").catch(() => {});
    console.error("ERROR", error.message);
    process.exitCode = 1;
  } finally {
    client.release();
    await pool.end();
  }
})();
