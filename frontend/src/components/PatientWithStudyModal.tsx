import { useEffect, useState, type FormEvent } from "react";
import {
  createPatientWithStudy,
  type PatientWithStudyCreate,
} from "../api/patients";
import {
  listCentres,
  type DiagnosticCentre,
} from "../api/centres";
import { ApiError, getStoredUser } from "../api/client";
import type { AuthUser } from "../api/auth";

interface Props {
  onClose: () => void;
  onCreated: (patientId: number, studyId: number) => void;
}

// UI label -> DICOM short code
const MODALITY_OPTIONS: { label: string; value: string }[] = [
  { label: "CT", value: "CT" },
  { label: "MRI", value: "MRI" },
  { label: "X-Ray", value: "X-RAY" },
  { label: "Ultrasound", value: "US" },
  { label: "Mammography", value: "MAMMOGRAPHY" },
  { label: "PET", value: "PET" },
  { label: "SPECT", value: "SPECT" },
];

const BODY_PARTS = [
  "Chest",
  "Brain",
  "Head",
  "Neck",
  "Abdomen",
  "Pelvis",
  "Spine",
  "Knee",
  "Shoulder",
  "Hip",
  "Hand",
  "Foot",
  "Other",
];

const PRIORITIES = ["ROUTINE", "URGENT", "STAT"];

export default function PatientWithStudyModal({ onClose, onCreated }: Props) {
  const me = getStoredUser() as AuthUser | null;
  const isAdmin = me?.role?.toUpperCase() === "ADMIN";

  const [centres, setCentres] = useState<DiagnosticCentre[]>([]);

  const [mrn, setMrn] = useState("");
  const [name, setName] = useState("");
  const [age, setAge] = useState<string>("");
  const [gender, setGender] = useState<string>("");
  const [phone, setPhone] = useState("");
  const [referring, setReferring] = useState("");

  const [accession, setAccession] = useState("");
  const [modality, setModality] = useState<string>("CT");
  const [bodyPart, setBodyPart] = useState<string>("");
  const [priority, setPriority] = useState<string>("ROUTINE");

  const [centreId, setCentreId] = useState<number | "">("");

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (isAdmin) {
      listCentres()
        .then((list) => {
          setCentres(list);
          if (list.length > 0 && centreId === "") setCentreId(list[0].id);
        })
        .catch(() => {
          /* ignore */
        });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSaving(true);

    const payload: PatientWithStudyCreate = {
      mrn: mrn.trim(),
      name: name.trim(),
      age: age === "" ? null : Number(age),
      gender: gender || null,
      phone: phone || null,
      referring_doctor: referring || null,
      accession_number: accession.trim(),
      modality,
      body_part: bodyPart || null,
      priority: priority as "ROUTINE" | "URGENT" | "STAT",
      diagnostic_centre_id:
        isAdmin && centreId !== "" ? Number(centreId) : null,
    };

    try {
      const res = await createPatientWithStudy(payload);
      onCreated(res.patient.id, res.study.id);
    } catch (err) {
      setError(err instanceof ApiError ? err.detail : "Failed to save.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        background: "rgba(15, 23, 42, 0.45)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        zIndex: 1000,
      }}
      onClick={onClose}
    >
      <div
        className="card"
        style={{
          width: 560,
          maxWidth: "94vw",
          maxHeight: "92vh",
          overflowY: "auto",
          zIndex: 1001,
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div
          className="card-header row"
          style={{ justifyContent: "space-between" }}
        >
          <span>New Patient + Study</span>
          <button className="btn btn-ghost" onClick={onClose}>
            Close
          </button>
        </div>

        <form className="card-body" onSubmit={handleSubmit}>
          {error && (
            <div className="alert alert-error" style={{ marginBottom: 12 }}>
              {error}
            </div>
          )}

          <div className="field">
            <label className="label">Name *</label>
            <input
              className="input"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
          </div>

          <div className="row" style={{ gap: 12 }}>
            <div className="field" style={{ flex: 1 }}>
              <label className="label">Age</label>
              <input
                className="input"
                type="number"
                min={0}
                max={130}
                value={age}
                onChange={(e) => setAge(e.target.value)}
              />
            </div>
            <div className="field" style={{ flex: 1 }}>
              <label className="label">Gender</label>
              <select
                className="select"
                value={gender}
                onChange={(e) => setGender(e.target.value)}
              >
                <option value="">--</option>
                <option value="Male">Male</option>
                <option value="Female">Female</option>
                <option value="Other">Other</option>
              </select>
            </div>
          </div>

          <div className="field">
            <label className="label">Phone</label>
            <input
              className="input"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
            />
          </div>

          <div className="field">
            <label className="label">Referring Doctor</label>
            <input
              className="input"
              value={referring}
              onChange={(e) => setReferring(e.target.value)}
            />
          </div>

          <div className="field">
            <label className="label">MRN *</label>
            <input
              className="input"
              value={mrn}
              onChange={(e) => setMrn(e.target.value)}
              required
            />
          </div>

          <hr
            style={{
              border: "none",
              borderTop: "1px solid var(--color-border)",
              margin: "16px 0",
            }}
          />

          <div className="field">
            <label className="label">Accession Number *</label>
            <input
              className="input"
              value={accession}
              onChange={(e) => setAccession(e.target.value)}
              required
            />
          </div>

          <div className="field">
            <label className="label">Modality *</label>
            <select
              className="select"
              value={modality}
              onChange={(e) => setModality(e.target.value)}
            >
              {MODALITY_OPTIONS.map((m) => (
                <option key={m.value} value={m.value}>
                  {m.label}
                </option>
              ))}
            </select>
          </div>

          <div className="row" style={{ gap: 12 }}>
            <div className="field" style={{ flex: 1 }}>
              <label className="label">Body Part</label>
              <select
                className="select"
                value={bodyPart}
                onChange={(e) => setBodyPart(e.target.value)}
              >
                <option value="">--</option>
                {BODY_PARTS.map((b) => (
                  <option key={b} value={b}>
                    {b}
                  </option>
                ))}
              </select>
            </div>
            <div className="field" style={{ flex: 1 }}>
              <label className="label">Priority</label>
              <select
                className="select"
                value={priority}
                onChange={(e) => setPriority(e.target.value)}
              >
                {PRIORITIES.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {isAdmin && (
            <div className="field">
              <label className="label">Diagnostic Centre *</label>
              <select
                className="select"
                value={centreId}
                onChange={(e) =>
                  setCentreId(
                    e.target.value === "" ? "" : Number(e.target.value)
                  )
                }
                required
              >
                <option value="">-- select centre --</option>
                {centres.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div
            className="row"
            style={{ justifyContent: "flex-end", marginTop: 16 }}
          >
            <button
              type="button"
              className="btn btn-ghost"
              onClick={onClose}
              disabled={saving}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="btn btn-primary"
              disabled={
                saving ||
                !name.trim() ||
                !mrn.trim() ||
                !accession.trim() ||
                (isAdmin && centreId === "")
              }
            >
              {saving ? "Saving..." : "Create Patient"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
