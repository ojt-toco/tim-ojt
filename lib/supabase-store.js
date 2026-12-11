const fs = require('node:fs/promises');
const path = require('node:path');
const { createClient } = require('@supabase/supabase-js');

const META_FILE = path.join(process.cwd(), 'data', 'supabase-meta.json');
const EXTRA_FIELDS = ['code', 'createdBy'];

async function readMeta() {
  try {
    const raw = await fs.readFile(META_FILE, 'utf8');
    return JSON.parse(raw) || {};
  } catch {
    return {};
  }
}

async function writeMeta(meta) {
  await fs.mkdir(path.dirname(META_FILE), { recursive: true });
  await fs.writeFile(META_FILE, JSON.stringify(meta, null, 2));
}

function extractExtra(record) {
  const extra = {};
  for (const key of EXTRA_FIELDS) {
    if (record[key] !== undefined) extra[key] = record[key];
  }
  return extra;
}

function mergeExtra(resource, record, meta) {
  if (!record) return null;
  const extra = meta?.[resource]?.[record.id];
  return extra ? { ...extra, ...record } : record;
}

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const TABLES = {
  tasks: {
    toDb: {
      id: 'id',
      title: 'title',
      team: 'team',
      status: 'status',
      description: 'description',
      assignee: 'assignee',
      createdAt: 'created_at',
      updatedAt: 'updated_at',
    },
    nullableFields: ['description', 'assignee'],
  },
  students: {
    toDb: {
      id: 'id',
      name: 'name',
      team: 'team',
      role: 'role',
      bio: 'bio',
      skills: 'skills',
      portfolioUrl: 'portfolio_url',
      createdAt: 'created_at',
      updatedAt: 'updated_at',
    },
    nullableFields: ['bio', 'skills', 'portfolioUrl'],
  },
  achievements: {
    toDb: {
      id: 'id',
      studentId: 'student_id',
      title: 'title',
      completedAt: 'completed_at',
      description: 'description',
      evidenceUrl: 'evidence_url',
      createdAt: 'created_at',
      updatedAt: 'updated_at',
    },
    nullableFields: ['description', 'evidenceUrl'],
  },
  users: {
    toDb: {
      id: 'id',
      email: 'email',
      name: 'name',
      passwordHash: 'password_hash',
      role: 'role',
      createdAt: 'created_at',
      updatedAt: 'updated_at',
    },
    nullableFields: [],
  },
};

function getTableConfig(resource) {
  const config = TABLES[resource];
  if (!config) throw new Error(`Resource tidak dikenal: ${resource}`);
  return config;
}

function toRow(resource, record, { replace = false } = {}) {
  const { toDb, nullableFields } = getTableConfig(resource);
  const row = {};
  for (const [jsKey, dbCol] of Object.entries(toDb)) {
    if (record[jsKey] !== undefined) {
      row[dbCol] = record[jsKey];
    } else if (replace && nullableFields.includes(jsKey)) {
      row[dbCol] = null;
    }
  }
  return row;
}

function fromRow(resource, row) {
  if (!row) return null;
  const { toDb } = getTableConfig(resource);
  const record = {};
  for (const [jsKey, dbCol] of Object.entries(toDb)) {
    if (row[dbCol] !== null && row[dbCol] !== undefined) {
      record[jsKey] = row[dbCol];
    }
  }
  return record;
}

function isUuid(value) {
  return typeof value === 'string' && UUID_REGEX.test(value);
}

function assertNoError(resource, error) {
  if (error) {
    throw new Error(`Supabase ${resource} error: ${error.message}`);
  }
}

async function createSupabaseStore({ url, key }) {
  if (!url || !key) {
    throw new Error('SUPABASE_URL dan SUPABASE_SECRET_KEY wajib diisi.');
  }

  const supabase = createClient(url, key, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });

  return {
    async list(resource) {
      getTableConfig(resource);
      const { data, error } = await supabase
        .from(resource)
        .select('*')
        .order('created_at', { ascending: true });
      assertNoError(resource, error);
      const meta = await readMeta();
      return (data || []).map((row) => mergeExtra(resource, fromRow(resource, row), meta));
    },

    async get(resource, id) {
      getTableConfig(resource);
      if (!isUuid(id)) return null;
      const { data, error } = await supabase
        .from(resource)
        .select('*')
        .eq('id', id)
        .maybeSingle();
      assertNoError(resource, error);
      const meta = await readMeta();
      return mergeExtra(resource, fromRow(resource, data), meta);
    },

    async create(resource, record) {
      const row = toRow(resource, record);
      const { data, error } = await supabase
        .from(resource)
        .insert(row)
        .select('*')
        .single();
      assertNoError(resource, error);
      const created = fromRow(resource, data);
      const extra = extractExtra(record);
      if (Object.keys(extra).length > 0) {
        const meta = await readMeta();
        meta[resource] = meta[resource] || {};
        meta[resource][created.id] = extra;
        await writeMeta(meta);
        return { ...extra, ...created };
      }
      return created;
    },

    async update(resource, id, changes) {
      getTableConfig(resource);
      if (!isUuid(id)) return null;
      const row = toRow(resource, changes);
      let data;
      if (Object.keys(row).length > 0) {
        const res = await supabase
          .from(resource)
          .update(row)
          .eq('id', id)
          .select('*')
          .maybeSingle();
        assertNoError(resource, res.error);
        data = res.data;
      } else {
        const res = await supabase
          .from(resource)
          .select('*')
          .eq('id', id)
          .maybeSingle();
        assertNoError(resource, res.error);
        data = res.data;
      }
      if (!data) return null;
      const updated = fromRow(resource, data);
      const extra = extractExtra(changes);
      const meta = await readMeta();
      if (Object.keys(extra).length > 0) {
        meta[resource] = meta[resource] || {};
        meta[resource][id] = { ...(meta[resource][id] || {}), ...extra };
        await writeMeta(meta);
      }
      return mergeExtra(resource, updated, meta);
    },

    async replace(resource, id, record) {
      getTableConfig(resource);
      if (!isUuid(id)) return null;
      const row = toRow(resource, record, { replace: true });
      const { data, error } = await supabase
        .from(resource)
        .update(row)
        .eq('id', id)
        .select('*')
        .maybeSingle();
      assertNoError(resource, error);
      if (!data) return null;
      const replaced = fromRow(resource, data);
      const extra = extractExtra(record);
      const meta = await readMeta();
      meta[resource] = meta[resource] || {};
      meta[resource][id] = extra;
      await writeMeta(meta);
      return mergeExtra(resource, replaced, meta);
    },

    async remove(resource, id) {
      getTableConfig(resource);
      if (!isUuid(id)) return null;
      const { data, error } = await supabase
        .from(resource)
        .delete()
        .eq('id', id)
        .select('*')
        .maybeSingle();
      assertNoError(resource, error);
      const meta = await readMeta();
      if (meta[resource]?.[id]) {
        delete meta[resource][id];
        await writeMeta(meta);
      }
      return fromRow(resource, data);
    },

    async findByEmail(email) {
      const normalized = email.trim().toLowerCase();
      const { data, error } = await supabase
        .from('users')
        .select('*')
        .eq('email', normalized)
        .maybeSingle();
      assertNoError('users', error);
      return fromRow('users', data);
    },
  };
}

module.exports = { createSupabaseStore };
