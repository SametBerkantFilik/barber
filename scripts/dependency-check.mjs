import fs from "node:fs/promises";

const pkg = JSON.parse(await fs.readFile(new URL("../package.json", import.meta.url), "utf8"));
const lock = JSON.parse(await fs.readFile(new URL("../package-lock.json", import.meta.url), "utf8"));

const failures = [];
const expectDeclared = (label, actual, expected) => {
  if (String(actual ?? "") !== expected) failures.push(`${label}: ${actual ?? "yok"} (beklenen ${expected})`);
};

expectDeclared("next", pkg.dependencies?.next, "16.5.3");
expectDeclared("eslint-config-next", pkg.devDependencies?.["eslint-config-next"], "16.5.3");
expectDeclared("react", pkg.dependencies?.react, "19.2.8");
expectDeclared("react-dom", pkg.dependencies?.["react-dom"], "19.2.8");
expectDeclared("nodemailer", pkg.dependencies?.nodemailer, "11.4.1");
expectDeclared("override postcss", pkg.overrides?.postcss, "8.5.23");
expectDeclared("override nanoid", pkg.overrides?.nanoid, "3.3.18");
expectDeclared("override sharp", pkg.overrides?.sharp, "0.35.5");

const packages = lock.packages ?? {};
const lockedVersion = (path) => String(packages[path]?.version ?? "");
expectDeclared("lock next", lockedVersion("node_modules/next"), "16.5.3");
expectDeclared("lock eslint-config-next", lockedVersion("node_modules/eslint-config-next"), "16.5.3");
expectDeclared("lock react", lockedVersion("node_modules/react"), "19.2.8");
expectDeclared("lock react-dom", lockedVersion("node_modules/react-dom"), "19.2.8");
expectDeclared("lock nodemailer", lockedVersion("node_modules/nodemailer"), "11.4.1");

const expectedTransitives = new Map([
  ["postcss", "8.5.23"],
  ["nanoid", "3.3.18"],
  ["sharp", "0.35.5"],
]);

for (const [name, expected] of expectedTransitives) {
  const found = Object.entries(packages)
    .filter(([path]) => path === `node_modules/${name}` || path.endsWith(`/node_modules/${name}`))
    .map(([path, meta]) => ({ path, version: String(meta?.version ?? "") }));

  if (!found.length) {
    failures.push(`${name}: package-lock içinde bulunamadı`);
    continue;
  }

  for (const item of found) {
    if (item.version !== expected) failures.push(`${item.path}: ${item.version} (beklenen ${expected})`);
  }
}

if (failures.length) {
  console.error("Dependency güvenlik kontrolü başarısız:");
  for (const failure of failures) console.error(`- ${failure}`);
  console.error("\nÖnce npm install çalıştırın; sorun sürerse package-lock/node_modules temiz çözümlemesi gerekir.");
  process.exit(1);
}

console.log("✓ Dependency sürümleri tutarlı ve güvenlik override'ları uygulanmış:");
console.log("  Next.js 16.5.3");
console.log("  React / React DOM 19.2.8");
console.log("  Nodemailer 11.4.1");
console.log("  PostCSS 8.5.23");
console.log("  Nano ID 3.3.18");
console.log("  sharp 0.35.5");
