// POST /payments with an Idempotency-Key header, on PostgreSQL.
import { createServer } from "node:http";
import { createHash, randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import pg from "pg";

const db = new pg.Pool({ connectionString: process.env.DATABASE_URL });
await db.query(`
  CREATE TABLE IF NOT EXISTS idempotency_keys (
    key text PRIMARY KEY,
    request_hash text NOT NULL,
    response jsonb
  );
  CREATE TABLE IF NOT EXISTS payments (
    id text PRIMARY KEY,
    order_id text NOT NULL,
    amount int NOT NULL
  );`);

async function pay(key, body) {
  const hash = createHash("sha256").update(JSON.stringify(body)).digest("hex");
  const client = await db.connect();
  try {
    await client.query("BEGIN");
    // Claim the key. A second request with the same key waits here until the first commits.
    const claimed = await client.query(
      "INSERT INTO idempotency_keys (key, request_hash) VALUES ($1, $2) ON CONFLICT DO NOTHING RETURNING key",
      [key, hash],
    );
    if (claimed.rowCount === 0) {
      await client.query("ROLLBACK");
      const { rows } = await db.query("SELECT request_hash, response FROM idempotency_keys WHERE key = $1", [key]);
      if (rows[0].request_hash !== hash) return [422, { error: "key reused with a different body" }];
      return [200, rows[0].response]; // the saved result of the first request
    }
    // The charge and the saved result commit together, or not at all.
    const payment = { id: randomUUID(), orderId: body.orderId, amount: body.amount };
    await client.query("INSERT INTO payments VALUES ($1, $2, $3)", [payment.id, body.orderId, body.amount]);
    await client.query("UPDATE idempotency_keys SET response = $2 WHERE key = $1", [key, payment]);
    await client.query("COMMIT");
    return [201, payment];
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

// The checkout page and its assets, from public/.
const pages = { "/": "index.html", "/styles.css": "styles.css", "/app.js": "app.js" };
const types = { html: "text/html", css: "text/css", js: "text/javascript" };

createServer(async (req, res) => {
  if (req.method === "GET" && pages[req.url]) {
    const file = pages[req.url];
    const body = await readFile(new URL(`./public/${file}`, import.meta.url));
    res.writeHead(200, { "content-type": `${types[file.split(".").pop()]}; charset=utf-8` }).end(body);
    return;
  }
  const key = req.headers["idempotency-key"];
  if (req.method !== "POST" || req.url !== "/payments" || !key) {
    res.writeHead(400).end();
    return;
  }
  let raw = "";
  for await (const chunk of req) raw += chunk;
  const [status, payload] = await pay(key, JSON.parse(raw));
  res.writeHead(status, { "content-type": "application/json" }).end(JSON.stringify(payload));
}).listen(3000, () => console.log("listening on 3000"));
