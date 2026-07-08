import { existsSync, readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";

function read(path) {
  if (!existsSync(path)) {
    throw new Error(`Missing required file: ${path}`);
  }
  return readFileSync(path, "utf8");
}

function assertIncludes(text, needle, message) {
  if (!text.includes(needle)) {
    throw new Error(message);
  }
}

function assertNoTrackedMatches(pattern, message) {
  const files = execFileSync("git", ["ls-files"], { encoding: "utf8" }).split("\n").filter(Boolean);
  if (files.some((file) => new RegExp(pattern).test(file))) {
    throw new Error(message);
  }
}

const vercelConfig = read("vercel.json");
const vercelBuild = read("scripts/vercel-build.mjs");
const demo = read("lib/demo.ts");
const email = read("lib/email.ts");
const line = read("lib/line.ts");
const calendar = read("lib/calendar.ts");
const schema = read("prisma/schema.prisma");

assertIncludes(vercelConfig, "\"buildCommand\": \"node scripts/vercel-build.mjs\"", "Vercel build must use the environment-aware build script.");
assertIncludes(vercelBuild, "vercelEnv === \"production\"", "Only production Vercel builds should run migrations.");
assertIncludes(vercelBuild, "run(\"npm\", [\"run\", \"prisma:deploy\"])", "Production build must keep prisma migrate deploy.");
assertIncludes(vercelBuild, "Skipping Prisma migrations", "Preview builds must skip Prisma migrations.");
assertIncludes(vercelBuild, "run(\"npm\", [\"run\", \"prisma:generate\"]);", "All builds must generate Prisma Client.");
assertIncludes(vercelBuild, "run(\"npm\", [\"run\", \"build\"]);", "All builds must run Next.js build.");

assertIncludes(demo, "shouldMockExternalServices", "Demo sandbox must expose external service mock guard.");
assertIncludes(email, "shouldMockExternalServices()", "Email delivery must respect demo sandbox mock mode.");
assertIncludes(line, "shouldMockExternalServices()", "LINE delivery must respect demo sandbox mock mode.");
assertIncludes(calendar, "shouldMockExternalServices()", "Google Calendar must respect demo sandbox mock mode.");
assertIncludes(schema, "appointmentId String?", "Notification logs must be linkable to appointments.");

assertNoTrackedMatches("(^|/)\\.env($|\\.local|\\.production|\\.preview|\\.development)|(^|/)\\.vercel/|HANDOFF|deployment-context|codex-handoff", "Tracked files must not include env, Vercel local state, handoff, or private deployment docs.");

console.log("Static QA checks passed.");
