const json = (data, status=200) => new Response(JSON.stringify(data), {
  status,
  headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" }
});

function safeName(name) {
  return String(name || "AYN-document.pdf").replace(/[\\/:*?"<>|]/g, "_").slice(0, 180);
}
function sameSecret(a, b) {
  if (!a || !b || a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

export async function onRequest({ request, env }) {
  const url = new URL(request.url);
  const path = url.pathname.replace(/^\/api\/?/, "").split("/").filter(Boolean);
  if (path[0] === "health" && request.method === "GET") {
    return json({ ok: true, service: "AYN Shared Storage API" });
  }

  const supplied = request.headers.get("X-AYN-Key") || "";
  if (!env.AYN_SHARED_KEY || !sameSecret(supplied, env.AYN_SHARED_KEY)) {
    return json({ error: "Unauthorized: Shared Access Key မမှန်ပါ။" }, 401);
  }
  if (!env.DB || !env.FILES) {
    return json({ error: "Cloudflare D1 / R2 binding မတွေ့ပါ။ wrangler.toml ကို စစ်ဆေးပါ။" }, 500);
  }

  try {
    // Shared quotation / invoice records
    if (path[0] === "docs" && path.length === 1 && request.method === "GET") {
      const { results } = await env.DB.prepare(
        "SELECT data_json FROM documents ORDER BY updated_at DESC LIMIT 500"
      ).all();
      const documents = (results || []).map(row => {
        try { return JSON.parse(row.data_json); } catch { return null; }
      }).filter(Boolean);
      return json({ documents });
    }

    if (path[0] === "docs" && path.length === 1 && request.method === "POST") {
      const body = await request.json();
      const doc = body?.document;
      const id = String(doc?.docInfo?.id || doc?.uid || "").trim();
      if (!id || id.length > 120) return json({ error: "Document ID မမှန်ပါ။" }, 400);
      const serialized = JSON.stringify({ ...doc, uid: id });
      if (new TextEncoder().encode(serialized).length > 1_800_000) {
        return json({ error: "Document သည် D1 row size limit ထက်ကြီးနေပါသည်။" }, 413);
      }
      const info = doc.docInfo || {};
      const total = (doc.sections || []).reduce((sum, section) =>
        sum + (section.items || []).reduce((sub, item) =>
          sub + (Number(item.qty) || 0) * (Number(item.price) || 0), 0), 0) - (Number(doc.discount) || 0);
      const updatedAt = new Date().toISOString();
      await env.DB.prepare(`
        INSERT INTO documents (id, doc_type, client_name, doc_date, project_name, total, data_json, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT(id) DO UPDATE SET
          doc_type=excluded.doc_type, client_name=excluded.client_name,
          doc_date=excluded.doc_date, project_name=excluded.project_name,
          total=excluded.total, data_json=excluded.data_json, updated_at=excluded.updated_at
      `).bind(
        id, String(info.type || "Quotation"), String(info.clientName || ""),
        String(info.date || ""), String(info.projectName || ""),
        Math.max(0, total), serialized, updatedAt
      ).run();
      return json({ ok: true, id, updatedAt });
    }

    if (path[0] === "docs" && path.length === 2 && request.method === "DELETE") {
      const id = decodeURIComponent(path[1]);
      await env.DB.prepare("DELETE FROM documents WHERE id = ?").bind(id).run();
      return json({ ok: true, id });
    }

    // PDF files stored in private R2 bucket
    if (path[0] === "files" && path.length === 1 && request.method === "GET") {
      const { results } = await env.DB.prepare(
        "SELECT id, doc_id, file_name, size_bytes, uploaded_at FROM stored_files ORDER BY uploaded_at DESC LIMIT 300"
      ).all();
      return json({ files: (results || []).map(r => ({
        id: r.id, docId: r.doc_id, fileName: r.file_name,
        size: r.size_bytes, uploadedAt: r.uploaded_at
      })) });
    }

    if (path[0] === "files" && path.length === 1 && request.method === "POST") {
      const form = await request.formData();
      const file = form.get("file");
      const docId = String(form.get("docId") || "").slice(0, 120);
      if (!file || typeof file.arrayBuffer !== "function") return json({ error: "PDF file မတွေ့ပါ။" }, 400);
      if (file.type !== "application/pdf" && !String(file.name || "").toLowerCase().endsWith(".pdf")) {
        return json({ error: "PDF ဖိုင်သာ Upload လုပ်နိုင်ပါသည်။" }, 415);
      }
      if (file.size > 15 * 1024 * 1024) return json({ error: "PDF တစ်ဖိုင်လျှင် 15 MB အောက်သာ Upload လုပ်နိုင်ပါသည်။" }, 413);
      const id = crypto.randomUUID();
      const key = `pdf/${new Date().toISOString().slice(0, 10)}/${id}.pdf`;
      const fileName = safeName(file.name);
      await env.FILES.put(key, await file.arrayBuffer(), {
        httpMetadata: { contentType: "application/pdf" },
        customMetadata: { fileName, docId }
      });
      const uploadedAt = new Date().toISOString();
      await env.DB.prepare(
        "INSERT INTO stored_files (id, doc_id, file_name, object_key, size_bytes, uploaded_at) VALUES (?, ?, ?, ?, ?, ?)"
      ).bind(id, docId, fileName, key, file.size, uploadedAt).run();
      return json({ ok: true, id, fileName, size: file.size, uploadedAt });
    }

    if (path[0] === "files" && path.length === 2 && request.method === "GET") {
      const id = decodeURIComponent(path[1]);
      const record = await env.DB.prepare(
        "SELECT file_name, object_key FROM stored_files WHERE id = ?"
      ).bind(id).first();
      if (!record) return json({ error: "ဖိုင်မတွေ့ပါ။" }, 404);
      const object = await env.FILES.get(record.object_key);
      if (!object) return json({ error: "R2 ထဲတွင် ဖိုင်မတွေ့ပါ။" }, 404);
      return new Response(object.body, {
        headers: {
          "Content-Type": "application/pdf",
          "Content-Disposition": `attachment; filename="${safeName(record.file_name)}"`,
          "Cache-Control": "private, no-store"
        }
      });
    }

    return json({ error: "API endpoint မတွေ့ပါ။" }, 404);
  } catch (error) {
    return json({ error: error?.message || "Server error" }, 500);
  }
}
