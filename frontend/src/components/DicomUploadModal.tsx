import { useState, type ChangeEvent } from "react";
import {
  uploadDicom,
  buildViewerUrl,
  type DicomUploadResult,
} from "../api/dicom";
import type { Study } from "../api/studies";

interface Props {
  study: Study;
  onClose: () => void;
  onUploaded: (updatedStudy: Study) => void;
}

export default function DicomUploadModal({
  study,
  onClose,
  onUploaded,
}: Props) {
  const [file, setFile] = useState<File | null>(null);
  const [bodyPart, setBodyPart] = useState<string>(study.body_part ?? "");
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<DicomUploadResult | null>(null);

  function handleFileChange(e: ChangeEvent<HTMLInputElement>) {
    setError(null);
    setResult(null);
    const f = e.target.files?.[0] ?? null;
    setFile(f);
  }

  async function handleUpload() {
    if (!file) {
      setError("Please choose a DICOM file.");
      return;
    }
    setUploading(true);
    setError(null);
    try {
      const res = await uploadDicom({
        studyId: study.id,
        accessionNumber: study.accession_number,
        modality: study.modality,
        bodyPart: bodyPart || null,
        file,
      });
      setResult(res);

      // Merge the new values back into the study object
      const merged: Study = {
        ...study,
        orthanc_study_id: res.orthanc_study_id,
        study_instance_uid: res.study_instance_uid,
        body_part: bodyPart || study.body_part,
      };
      onUploaded(merged);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Upload failed. Please try again."
      );
    } finally {
      setUploading(false);
    }
  }

  function handleOpenViewer() {
    const uid = result?.study_instance_uid;
    if (!uid) return;
    window.open(buildViewerUrl(uid), "_blank", "noopener,noreferrer");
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
        style={{ width: 520, maxWidth: "94vw", zIndex: 1001 }}
        onClick={(e) => e.stopPropagation()}
      >
        <div
          className="card-header row"
          style={{ justifyContent: "space-between" }}
        >
          <span>Upload DICOM</span>
          <button className="btn btn-ghost" onClick={onClose}>
            Close
          </button>
        </div>

        <div className="card-body">
          <div className="field">
            <label className="label">Accession Number</label>
            <input
              className="input"
              value={study.accession_number}
              readOnly
            />
          </div>
          <div className="field">
            <label className="label">Modality</label>
            <input className="input" value={study.modality} readOnly />
          </div>
          <div className="field">
            <label className="label">Body Part</label>
            <input
              className="input"
              value={bodyPart}
              onChange={(e) => setBodyPart(e.target.value)}
              placeholder="e.g. Chest"
            />
          </div>
          <div className="field">
            <label className="label">DICOM File *</label>
            <input
              className="input"
              type="file"
              accept=".dcm,application/dicom,*/*"
              onChange={handleFileChange}
            />
          </div>

          {error && <div className="alert alert-error">{error}</div>}

          {result && (
            <div className="alert alert-success">
              Upload successful.
              <div style={{ marginTop: 6 }} className="text-small">
                StudyInstanceUID: <span className="mono">{result.study_instance_uid}</span>
              </div>
            </div>
          )}

          <div
            className="row"
            style={{ justifyContent: "flex-end", marginTop: 12 }}
          >
            {result ? (
              <>
                <button className="btn btn-ghost" onClick={onClose}>
                  Done
                </button>
                <button className="btn btn-primary" onClick={handleOpenViewer}>
                  Open Viewer
                </button>
              </>
            ) : (
              <>
                <button
                  className="btn btn-ghost"
                  onClick={onClose}
                  disabled={uploading}
                >
                  Cancel
                </button>
                <button
                  className="btn btn-primary"
                  onClick={handleUpload}
                  disabled={uploading || !file}
                >
                  {uploading ? "Uploading..." : "Upload"}
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
