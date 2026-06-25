const fs = require("fs");
const path = require("path");
const { execSync } = require("child_process");

const nextDir = path.join(process.cwd(), ".next");

if (fs.existsSync(nextDir)) {
  fs.rmSync(nextDir, { recursive: true, force: true });
  console.log("Removed .next cache");
}

if (process.platform === "win32") {
  try {
    execSync(
      'powershell -NoProfile -Command "Get-NetTCPConnection -LocalPort 3000,3001,3002 -ErrorAction SilentlyContinue | ForEach-Object { Stop-Process -Id $_.OwningProcess -Force -ErrorAction SilentlyContinue }"',
      { stdio: "ignore" }
    );
    console.log("Stopped processes on ports 3000-3002");
  } catch {
    // ignore
  }
}

console.log("Ready. Run: npm run dev");
