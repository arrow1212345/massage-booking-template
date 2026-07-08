import { spawnSync } from "node:child_process";

function run(command, args) {
  const result = spawnSync(command, args, { stdio: "inherit", shell: false });
  if (result.status !== 0) {
    process.exit(result.status ?? 1);
  }
}

const vercelEnv = process.env.VERCEL_ENV;

if (vercelEnv === "production") {
  run("npm", ["run", "prisma:deploy"]);
} else {
  console.log(`Skipping Prisma migrations for VERCEL_ENV=${vercelEnv || "local"}.`);
}

run("npm", ["run", "prisma:generate"]);
run("npm", ["run", "build"]);
