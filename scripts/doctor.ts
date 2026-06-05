/* Preflight: node version + which env keys are set. Run: pnpm doctor */
const need = ["DATABASE_URL", "DATABASE_URL_UNPOOLED", "OPENAI_API_KEY"];
const major = Number(process.versions.node.split(".")[0]);
console.log(`node ${process.versions.node} ${major >= 20 ? "OK" : "FAIL (need >=20)"}`);
for (const k of need) console.log(`${k}: ${process.env[k] ? "set" : "MISSING"}`);
console.log("(missing keys are fine for the skeleton; needed before DB/LLM features)");
