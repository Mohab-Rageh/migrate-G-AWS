import { spawn } from "child_process";
import fs from "fs";
import path from "path";
import dotenv from "dotenv";

dotenv.config();

const {
  GOOGLE_DATABASE_URL,
  AWS_DATABASE_URL,
  DUMP_FILE = "db.dump",
} = process.env;

if (!GOOGLE_DATABASE_URL || !AWS_DATABASE_URL) {
  console.error("❌ Missing DATABASE_URLs");
  process.exit(1);
}

function getUniqueDumpPath(baseDumpFile) {
  let dumpPath = path.resolve(baseDumpFile);

  if (fs.existsSync(dumpPath)) {
    const dir = path.dirname(dumpPath);
    const ext = path.extname(dumpPath);
    const name = path.basename(dumpPath, ext);
    const timestamp = new Date()
      .toISOString()
      .replace(/[:.]/g, "-")
      .slice(0, -5);
    const newName = `${name}-${timestamp}${ext}`;
    dumpPath = path.join(dir, newName);
    console.log(
      `⚠️  Original dump file exists, using new filename: ${path.basename(
        dumpPath
      )}`
    );
  }

  return dumpPath;
}

const dumpPath = getUniqueDumpPath(DUMP_FILE);

function run(command, args) {
  return new Promise((resolve, reject) => {
    const proc = spawn(command, args, {
      stdio: "inherit",
    });

    proc.on("error", (err) => {
      if (err.code === "ENOENT") {
        reject(
          new Error(
            `Command "${command}" not found. Please install PostgreSQL client tools and ensure they are in your PATH.\n` +
              `On Windows, install PostgreSQL from https://www.postgresql.org/download/windows/ or add the bin directory to PATH.`
          )
        );
      } else {
        reject(err);
      }
    });

    proc.on("close", (code) => {
      if (code === 0) resolve();
      else reject(new Error(`${command} exited with code ${code}`));
    });
  });
}

async function dumpGoogleDB() {
  console.log("📦 Dumping Google database...");

  await run("pg_dump", ["-Fc", GOOGLE_DATABASE_URL, "-f", dumpPath]);

  console.log("✅ Dump created:", dumpPath);
}

async function restoreToAWS() {
  console.log("🚀 Restoring into AWS database...");

  // Ignore ownership/privilege statements because source roles don't exist in target.
  await run("pg_restore", [
    "--clean",
    "--if-exists",
    "--no-owner",
    "--no-privileges",
    "-j",
    "4",
    "-d",
    AWS_DATABASE_URL,
    dumpPath,
  ]);

  console.log("✅ Restore completed");
}

async function main() {
  try {
    await dumpGoogleDB();
    await restoreToAWS();
    console.log("🎉 Migration finished successfully");
  } catch (err) {
    console.error("❌ Migration failed:", err.message);
    process.exit(1);
  }
}

main();
