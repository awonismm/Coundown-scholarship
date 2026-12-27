import { writeFileSync } from "node:fs";

const TOKEN = process.env.NOTION_TOKEN;
const SOURCE = "4436524e-9d3a-8130-8a72-000bac20a370"; // database Tanggal Penting

async function api(path, body) {
  const res = await fetch("https://api.notion.com/v1/" + path, {
    method: body ? "POST" : "GET",
    headers: {
      Authorization: "Bearer " + TOKEN,
      "Notion-Version": "2025-09-03",
      "Content-Type": "application/json",
    },
    body: body && JSON.stringify(body),
  });
  if (!res.ok) throw new Error(res.status + " " + (await res.text()));
  return res.json();
}

const text = (p) => (p.title || p.rich_text || []).map((t) => t.plain_text).join("");

const out = [];
let cursor;
do {
  const res = await api(`data_sources/${SOURCE}/query`, {
    page_size: 100,
    ...(cursor && { start_cursor: cursor }),
  });
  for (const { properties: p } of res.results) {
    const date = p.Tanggal.date;
    if (!date || p.Status.status?.name === "Selesai") continue;
    let country = "", link = "";
    const rel = p.Beasiswa.relation[0];
    if (rel) {
      const s = (await api("pages/" + rel.id)).properties;
      country = text(s["Country / Region"]);
      link = s["Website Resmi"].url || "";
    }
    out.push([(date.end || date.start).slice(0, 10), text(p.Agenda), country, link]);
  }
  cursor = res.has_more ? res.next_cursor : undefined;
} while (cursor);

out.sort((a, b) => a[0].localeCompare(b[0]) || a[1].localeCompare(b[1]));
writeFileSync("data.json", JSON.stringify(out));
console.log(out.length, "jadwal");
