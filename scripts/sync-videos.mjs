import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const assetVideosDir = path.join(root, "public", "assets", "exercises");
const legacyVideosDir = path.join(root, "public", "videos");
const outFile = path.join(root, "src", "lib", "uploadedVideos.generated.json");

for (const dir of [assetVideosDir, legacyVideosDir]) {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
}

const allowedVideoExts = new Set([".mp4", ".webm", ".mov"]);
const allowedPosterExts = new Set([".jpg", ".jpeg", ".png", ".webp"]);
const manifest = {};

function scanDir(dirPath, publicPrefix) {
  for (const entry of fs.readdirSync(dirPath, { withFileTypes: true })) {
    if (!entry.isFile()) continue;
    const ext = path.extname(entry.name).toLowerCase();
    const slug = path.basename(entry.name, ext).toLowerCase();
    if (allowedVideoExts.has(ext) && !manifest[slug]) {
      manifest[slug] = `${publicPrefix}/${entry.name}`;
    } else if (allowedPosterExts.has(ext) && !manifest[`poster:${slug}`]) {
      manifest[`poster:${slug}`] = `${publicPrefix}/${entry.name}`;
    }
  }
}

// Priority: /public/assets/exercises/<slug>.mp4 first, fallback to /public/videos/<slug>.mp4
scanDir(assetVideosDir, "/assets/exercises");
scanDir(legacyVideosDir, "/videos");

fs.writeFileSync(outFile, JSON.stringify(manifest, null, 2) + "\n", "utf8");
console.log(`[sync-videos] Indexed ${Object.keys(manifest).length} exercise media file(s).`);
