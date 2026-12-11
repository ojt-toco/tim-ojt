import { useEffect, useState } from "react";
import { FiArrowLeft, FiSave } from "react-icons/fi";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import { studentsApi } from "../services/api.js";
import {
  extractSingleStudent,
  normalizeApiStudent,
  normalizeSkills,
  toApiStudentTeam,
} from "../utils/studentMapper.js";

export default function SiswaFormPage({ onShowToast }) {
  const { id } = useParams();
  const isEditMode = Boolean(id);
  const navigate = useNavigate();
  const location = useLocation();
  const initialStudent = location.state?.student;

  const [formData, setFormData] = useState(() => ({
    team: initialStudent?.team || "a",
    name: initialStudent?.name || "",
    role: initialStudent?.role || "",
    bio: initialStudent?.bio || "",
    skillsText: Array.isArray(initialStudent?.skills)
      ? initialStudent.skills.join(", ")
      : "",
    cvUrl: initialStudent?.cvUrl || "",
  }));
  const [isLoading, setIsLoading] = useState(isEditMode && !initialStudent);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!isEditMode || initialStudent) return undefined;

    let ignore = false;
    const loadStudent = async () => {
      setIsLoading(true);
      setError("");
      try {
        const res = await studentsApi.getById(id);
        if (ignore) return;
        const normalized = normalizeApiStudent(extractSingleStudent(res));
        setFormData({
          team: normalized.team,
          name: normalized.name,
          role: normalized.role,
          bio: normalized.bio,
          skillsText: normalized.skills.join(", "),
          cvUrl: normalized.cvUrl,
        });
      } catch (err) {
        if (ignore) return;
        if (!initialStudent) {
          setError(
            err.response?.data?.error ||
              err.response?.data?.message ||
              "Gagal memuat detail siswa dari server.",
          );
        }
      } finally {
        if (!ignore) setIsLoading(false);
      }
    };

    loadStudent();
    return () => {
      ignore = true;
    };
  }, [id, isEditMode, initialStudent]);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    const trimmedName = formData.name.trim();
    const trimmedRole = formData.role.trim();
    const trimmedBio = formData.bio.trim();
    const rawCvUrl = formData.cvUrl.trim();
    const trimmedCvUrl =
      rawCvUrl && !/^https?:\/\//i.test(rawCvUrl)
        ? `https://${rawCvUrl}`
        : rawCvUrl;
    const skills = normalizeSkills(formData.skillsText);

    if (!trimmedName) {
      setError("Nama siswa wajib diisi.");
      return;
    }
    if (!trimmedRole) {
      setError("Peran / Role siswa wajib diisi.");
      return;
    }

    setError("");
    setIsSubmitting(true);

    const payload = {
      team: toApiStudentTeam(formData.team),
      name: trimmedName,
      role: trimmedRole,
      bio: trimmedBio,
      skills,
      portfolioUrl: trimmedCvUrl,
    };

    try {
      if (isEditMode) {
        await studentsApi.update(id, payload);
        onShowToast?.(`Data siswa "${trimmedName}" berhasil diperbarui`);
      } else {
        await studentsApi.create(payload);
        onShowToast?.(`Siswa "${trimmedName}" berhasil ditambahkan`);
      }
      navigate("/siswa");
    } catch (err) {
      const message =
        err.response?.data?.error ||
        err.response?.data?.message ||
        (isEditMode ? "Gagal memperbarui data siswa." : "Gagal menambahkan siswa.");
      setError(message);
      onShowToast?.(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <section className="page on" id="p-siswa-form">
      <div className="hero">
        <div className="w">
          <div className="eyebrow">
            DAFTAR SISWA / {isEditMode ? "UBAH SISWA" : "TAMBAH SISWA"}
          </div>
          <h1>{isEditMode ? "Edit data siswa." : "Tambah siswa baru."}</h1>
          <p className="lead">
            {isEditMode
              ? "Perbarui profil, peran, keahlian, atau tautan CV online siswa."
              : "Tambahkan data siswa baru ke dalam Daftar siswa."}
          </p>
          <div style={{ marginTop: 20 }}>
            <Link className="btn" to="/siswa">
              <FiArrowLeft size={16} /> Kembali ke Daftar siswa
            </Link>
          </div>
        </div>
      </div>

      <div className="sec" style={{ paddingTop: 32 }}>
        <div className="w">
          <div className="card task-form-card">
            {isLoading ? (
              <p className="mut sm">Memuat data siswa...</p>
            ) : (
              <form className="login-form" onSubmit={handleSubmit}>
                <div className="form-grid">
                  <div className="field">
                    <label htmlFor="student-name">Nama Lengkap *</label>
                    <input
                      id="student-name"
                      className="input"
                      name="name"
                      type="text"
                      placeholder="Contoh: Radhin Arya Wijaya"
                      value={formData.name}
                      onChange={handleChange}
                      required
                    />
                  </div>

                  <div className="field">
                    <label htmlFor="student-team">Tim</label>
                    <select
                      id="student-team"
                      className="input"
                      name="team"
                      value={formData.team}
                      onChange={handleChange}
                    >
                      <option value="a">Team Antigravity</option>
                      <option value="g">Team Gemini</option>
                    </select>
                  </div>
                </div>

                <div className="form-grid">
                  <div className="field">
                    <label htmlFor="student-role">Peran / Role *</label>
                    <input
                      id="student-role"
                      className="input"
                      name="role"
                      type="text"
                      placeholder="Contoh: UI/UX Designer"
                      value={formData.role}
                      onChange={handleChange}
                      required
                    />
                  </div>

                  <div className="field">
                    <label htmlFor="student-cv">Tautan CV Online</label>
                    <input
                      id="student-cv"
                      className="input"
                      name="cvUrl"
                      type="text"
                      placeholder="https://contoh-cv.vercel.app/"
                      value={formData.cvUrl}
                      onChange={handleChange}
                    />
                  </div>
                </div>

                <div className="field">
                  <label htmlFor="student-skills">
                    Keahlian (pisahkan dengan koma)
                  </label>
                  <input
                    id="student-skills"
                    className="input"
                    name="skillsText"
                    type="text"
                    placeholder="Contoh: UI Design, React, Testing"
                    value={formData.skillsText}
                    onChange={handleChange}
                  />
                </div>

                <div className="field">
                  <label htmlFor="student-bio">Deskripsi Singkat</label>
                  <textarea
                    id="student-bio"
                    className="input"
                    name="bio"
                    rows={3}
                    placeholder="Ceritakan singkat tentang fokus atau keahlian siswa..."
                    value={formData.bio}
                    onChange={handleChange}
                  />
                </div>

                {error && <div className="login-err">{error}</div>}

                <div className="form-actions">
                  <Link className="btn" to="/siswa">
                    Batal
                  </Link>
                  <button
                    className="btn p"
                    type="submit"
                    disabled={isSubmitting}
                  >
                    <FiSave size={15} />
                    {isSubmitting
                      ? "Menyimpan..."
                      : isEditMode
                        ? "Simpan Perubahan"
                        : "Tambah Siswa"}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
