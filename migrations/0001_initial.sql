CREATE TABLE IF NOT EXISTS documents (
  id TEXT PRIMARY KEY,
  doc_type TEXT NOT NULL DEFAULT 'Quotation',
  client_name TEXT NOT NULL DEFAULT '',
  doc_date TEXT NOT NULL DEFAULT '',
  project_name TEXT NOT NULL DEFAULT '',
  total REAL NOT NULL DEFAULT 0,
  data_json TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_documents_updated_at ON documents(updated_at DESC);
CREATE INDEX IF NOT EXISTS idx_documents_client_name ON documents(client_name);

CREATE TABLE IF NOT EXISTS stored_files (
  id TEXT PRIMARY KEY,
  doc_id TEXT NOT NULL DEFAULT '',
  file_name TEXT NOT NULL,
  object_key TEXT NOT NULL UNIQUE,
  size_bytes INTEGER NOT NULL DEFAULT 0,
  uploaded_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_stored_files_uploaded_at ON stored_files(uploaded_at DESC);
