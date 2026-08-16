import fs from "fs";
import path from "path";
import { execSync } from "child_process";

console.log("Step 1: Generating Prisma client...");
execSync("npx prisma generate --schema=backend/prisma/schema.prisma", { stdio: "inherit" });

console.log("Step 2: Preparing public output directory...");
if (fs.existsSync("public")) {
  fs.rmSync("public", { recursive: true, force: true });
}
fs.mkdirSync("public", { recursive: true });

const rootFiles = fs.readdirSync(".");
for (const file of rootFiles) {
  if (file.endsWith(".html") || file.endsWith(".ico") || file.endsWith(".png") || file.endsWith(".svg")) {
    fs.copyFileSync(file, path.join("public", file));
  }
}

for (const dir of ["css", "js", "admin"]) {
  if (fs.existsSync(dir)) {
    fs.cpSync(dir, path.join("public", dir), { recursive: true });
  }
}

console.log("✅ Build complete! All static assets copied to public/.");
