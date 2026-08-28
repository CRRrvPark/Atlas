import { mintDeviceToken } from "../src/lib/devices";
import { PUBLIC_DESK_URL, containsPersonalGmail } from "../src/lib/park";

function arg(name: string, fallback = "") {
  const index = process.argv.indexOf(`--${name}`);
  if (index === -1) return fallback;
  return process.argv[index + 1] || fallback;
}

const label = arg("label", "iPhone");
const identity = arg("identity", "iphone");

if (containsPersonalGmail(label) || containsPersonalGmail(identity)) {
  console.error("Personal Gmail is not allowed in Atlas.");
  process.exit(1);
}

try {
  const minted = mintDeviceToken({ label, identity });
  console.log("Atlas device token (shown once — store it on the iPhone, not in git):");
  console.log(minted.token);
  console.log("");
  console.log(`id: ${minted.id}`);
  console.log(`label: ${minted.label}`);
  console.log(`identity: ${minted.identity}`);
  console.log(`office URL: ${PUBLIC_DESK_URL}`);
  console.log("The token hash is in local SQLite. XAI_API_KEY stays in atlas.env on this machine.");
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
}
