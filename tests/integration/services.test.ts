import { test, expect } from "bun:test";
import amqplib from "amqplib";
import { Client } from "pg";

const isIntegration = process.env.NODE_ENV === "integration";
const databaseUrl = process.env.DATABASE_URL;
const rabbitUrl = process.env.RABBIT_URL;

const it = isIntegration ? test : test.skip;

it("connects to Postgres and runs a simple query", async () => {
  expect(databaseUrl, "DATABASE_URL must be set for integration tests").toBeTruthy();

  const client = new Client({ connectionString: databaseUrl });
  await client.connect();
  try {
    const result = await client.query("SELECT 1 AS ok");
    expect(result.rows[0].ok).toBe(1);
  } finally {
    await client.end();
  }
}, 15000);

it("connects to RabbitMQ and declares a queue", async () => {
  expect(rabbitUrl, "RABBIT_URL must be set for integration tests").toBeTruthy();

  const connection = await amqplib.connect(rabbitUrl!);
  const channel = await connection.createChannel();
  try {
    const queue = "integration-test-queue";
    const assertResult = await channel.assertQueue(queue, { durable: false });
    expect(assertResult.queue).toBe(queue);
  } finally {
    await channel.close();
    await connection.close();
  }
}, 15000);

it("can insert into a temp Postgres table", async () => {
  expect(databaseUrl, "DATABASE_URL must be set for integration tests").toBeTruthy();

  const client = new Client({ connectionString: databaseUrl });
  await client.connect();
  try {
    await client.query("CREATE TEMP TABLE IF NOT EXISTS temp_integration(id SERIAL PRIMARY KEY, name TEXT)");
    await client.query("INSERT INTO temp_integration(name) VALUES ($1)", ["hello"]);
    const result = await client.query("SELECT name FROM temp_integration");
    expect(result.rows.map(r => r.name)).toContain("hello");
  } finally {
    await client.end();
  }
}, 15000);

it("can publish/consume a RabbitMQ message", async () => {
  expect(rabbitUrl, "RABBIT_URL must be set for integration tests").toBeTruthy();

  const connection = await amqplib.connect(rabbitUrl!);
  const channel = await connection.createChannel();
  const queue = "integration-test-queue-consume";

  try {
    await channel.assertQueue(queue, { durable: false });
    const payload = Buffer.from("ping");
    await channel.sendToQueue(queue, payload);

    const consumed: Buffer[] = [];
    await channel.consume(
      queue,
      (msg) => {
        if (msg) {
          consumed.push(msg.content);
          channel.ack(msg);
        }
      },
      { noAck: false }
    );

    await new Promise((resolve) => setTimeout(resolve, 200));
    expect(consumed.map((b) => b.toString())).toContain("ping");
  } finally {
    await channel.close();
    await connection.close();
  }
}, 15000);
