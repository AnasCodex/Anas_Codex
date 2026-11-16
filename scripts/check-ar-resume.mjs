import { spawnSync } from "node:child_process";
const result = spawnSync(
  process.env.PYTHON || (process.platform === "win32" ? "python" : "python3"),
  ["scripts/check-ar-resume.py", ...process.argv.slice(2)],
  { stdio: "inherit" },
);
if (result.error)
  console.error(
    "Set PYTHON to a Python executable with pypdf and PyMuPDF installed.",
    result.error.message,
  );
process.exitCode = result.status ?? 1;
