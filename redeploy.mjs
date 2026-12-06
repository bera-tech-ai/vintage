const { getCreds } = await import("/home/hatch/workspace/agent-bera-setup/creds.js");
const { bhApiKey } = await getCreds();
const API = "https://berahost-gbyspbc3.manus.space/api";
const H = { "x-api-key": bhApiKey, "Content-Type": "application/json" };
const id = 73;
const get = async () => { const r = await fetch(`${API}/web-deployments/${id}`, { headers: H }); const t = await r.text(); try { const j = JSON.parse(t); return j.deployment || j; } catch { return { status: "unparsable" }; } };
await fetch(`${API}/web-deployments/${id}/stop`, { method: "POST", headers: H });
for (let i = 0; i < 12; i++) { await new Promise((s) => setTimeout(s, 2500)); const d = await get(); if (!d.pid && d.status !== "running") break; }
let r = await fetch(`${API}/web-deployments/${id}/start`, { method: "POST", headers: H });
console.log("start:", r.status);
if (r.status >= 500) { await new Promise((s) => setTimeout(s, 20000)); r = await fetch(`${API}/web-deployments/${id}/start`, { method: "POST", headers: H }); console.log("start retry:", r.status); }
for (let i = 0; i < 30; i++) { await new Promise((s) => setTimeout(s, 4000)); const d = await get(); console.log(`poll ${i + 1}: status=${d.status} pid=${d.pid ?? "?"}`); if (d.status === "running" && d.pid) break; }
