const { randomUUID } = require("node:crypto");

const schemas = {
  tasks: {
    required: ["title", "team", "status"],
    optional: ["code", "description", "assignee"],
    validate: {
      team: (value) => ["antigravity", "gemini"].includes(value),
      status: (value) => ["todo", "in_progress", "done"].includes(value),
    },
  },
  students: {
    required: ["name", "team", "role"],
    optional: ["bio", "skills", "portfolioUrl"],
    validate: {
      team: (value) => ["antigravity", "gemini"].includes(value),
      skills: (value) =>
        Array.isArray(value) && value.every((item) => typeof item === "string"),
      portfolioUrl: (value) => {
        if (value === "") return true;
        try {
          return ["http:", "https:"].includes(new URL(value).protocol);
        } catch {
          return false;
        }
      },
    },
  },
};

function validateRecord(resource, input, partial = false) {
  const schema = schemas[resource];
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    return "Body harus berupa object JSON.";
  }

  const allowed = new Set([...schema.required, ...schema.optional]);
  const keys = Object.keys(input);
  if (keys.some((key) => !allowed.has(key))) return "Field tidak dikenal.";
  if (!partial && schema.required.some((key) => !(key in input))) {
    return `Field wajib: ${schema.required.join(", ")}.`;
  }
  if (partial && keys.length === 0)
    return "Isi minimal satu field untuk diperbarui.";

  for (const key of keys) {
    const value = input[key];
    if (
      schema.required.includes(key) &&
      (typeof value !== "string" || !value.trim())
    ) {
      return `Field ${key} wajib berupa teks yang tidak kosong.`;
    }
    if (
      schema.optional.includes(key) &&
      key !== "skills" &&
      typeof value !== "string"
    ) {
      return `Field ${key} harus berupa teks.`;
    }
    if (schema.validate[key] && !schema.validate[key](value)) {
      return `Nilai field ${key} tidak valid.`;
    }
  }
  return null;
}

function canModifyRecord(existing, user) {
  if (!user) return false;
  if (user.role === "admin") return true;
  return Boolean(existing.createdBy && existing.createdBy === user.sub);
}

function createResourceController(resource, store) {
  return {
    async list(_req, res, next) {
      try {
        res.json(await store.list(resource));
      } catch (error) {
        next(error);
      }
    },
    async get(req, res, next) {
      try {
        const record = await store.get(resource, req.params.id);
        if (!record)
          return res.status(404).json({ error: "Data tidak ditemukan." });
        return res.json(record);
      } catch (error) {
        return next(error);
      }
    },
    async create(req, res, next) {
      const validationError = validateRecord(resource, req.body);
      if (validationError)
        return res.status(400).json({ error: validationError });
      try {
        const record = await store.create(resource, {
          id: randomUUID(),
          ...req.body,
          createdBy: req.user?.sub || null,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        });
        return res.status(201).json(record);
      } catch (error) {
        return next(error);
      }
    },
    async update(req, res, next) {
      const validationError = validateRecord(resource, req.body, true);
      if (validationError)
        return res.status(400).json({ error: validationError });
      try {
        const existing = await store.get(resource, req.params.id);
        if (!existing)
          return res.status(404).json({ error: "Data tidak ditemukan." });
        if (!canModifyRecord(existing, req.user))
          return res.status(403).json({
            error: "Anda tidak memiliki izin untuk mengubah data ini.",
          });
        const record = await store.update(resource, req.params.id, {
          ...req.body,
          updatedAt: new Date().toISOString(),
        });
        return res.json(record);
      } catch (error) {
        return next(error);
      }
    },
    async remove(req, res, next) {
      try {
        const existing = await store.get(resource, req.params.id);
        if (!existing)
          return res.status(404).json({ error: "Data tidak ditemukan." });
        if (!canModifyRecord(existing, req.user))
          return res.status(403).json({
            error: "Anda tidak memiliki izin untuk menghapus data ini.",
          });
        if (resource === "students") {
          const achievements = await store.list("achievements");
          if (achievements.some((item) => item.studentId === req.params.id)) {
            return res
              .status(409)
              .json({ error: "Hapus achievement siswa ini terlebih dahulu." });
          }
        }
        const record = await store.remove(resource, req.params.id);
        if (!record)
          return res.status(404).json({ error: "Data tidak ditemukan." });
        return res.json({ message: "Data berhasil dihapus.", data: record });
      } catch (error) {
        return next(error);
      }
    },
  };
}

module.exports = { createResourceController };
