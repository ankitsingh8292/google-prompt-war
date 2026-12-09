import { useRef } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Database,
  Download,
  FileSpreadsheet,
  RotateCcw,
  Upload,
  X,
} from 'lucide-react';
import { downloadSampleCsv } from '../../utils/csvParser';

export function CsvUploadControls({
  onFileSelected,
  onResetData,
  isCustomUpload,
  uploadedFileName,
  studentCount,
  uploadStatus,
  onDismissStatus,
  isParsing = false,
}) {
  const fileInputRef = useRef(null);

  const handleTriggerUpload = () => {
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
      fileInputRef.current.click();
    }
  };

  const handleFileChange = (event) => {
    const file = event.target.files?.[0];
    if (file) {
      onFileSelected(file);
    }
  };

  return (
    <div className="csv-controls-wrapper">
      <div className="dataset-toolbar">
        <div className="dataset-status">
          <div className={`dataset-badge ${isCustomUpload ? 'custom' : 'sample'}`}>
            {isCustomUpload ? (
              <FileSpreadsheet size={15} strokeWidth={2} aria-hidden="true" />
            ) : (
              <Database size={15} strokeWidth={2} aria-hidden="true" />
            )}
            <span>
              {isCustomUpload
                ? `Uploaded CSV: ${uploadedFileName} (${studentCount} students)`
                : `Sample Dataset (${studentCount} students)`}
            </span>
          </div>
          <span className="dataset-hint">
            Required columns: id, name, department, semester, attendance, marks
          </span>
        </div>

        <div className="dataset-actions">
          <input
            ref={fileInputRef}
            type="file"
            accept=".csv,text/csv"
            onChange={handleFileChange}
            className="sr-only-input"
            aria-label="Upload student CSV file"
          />

          <button
            type="button"
            className="btn-secondary"
            onClick={downloadSampleCsv}
          >
            <Download size={15} aria-hidden="true" />
            <span>Download Sample CSV</span>
          </button>

          {isCustomUpload && (
            <button
              type="button"
              className="btn-secondary"
              onClick={onResetData}
            >
              <RotateCcw size={15} aria-hidden="true" />
              <span>Reset to Sample</span>
            </button>
          )}

          <button
            type="button"
            className="btn-primary"
            onClick={handleTriggerUpload}
            disabled={isParsing}
          >
            <Upload size={15} aria-hidden="true" />
            <span>{isParsing ? 'Parsing CSV...' : 'Upload CSV'}</span>
          </button>
        </div>
      </div>

      {uploadStatus && (
        <div
          className={`upload-alert ${uploadStatus.type}`}
          role={uploadStatus.type === 'error' ? 'alert' : 'status'}
        >
          <div className="upload-alert-content">
            {uploadStatus.type === 'error' ? (
              <AlertCircle size={18} className="upload-alert-icon" aria-hidden="true" />
            ) : (
              <CheckCircle2 size={18} className="upload-alert-icon" aria-hidden="true" />
            )}
            <div>
              <div className="upload-alert-title">{uploadStatus.title}</div>
              {uploadStatus.message && (
                <p className="upload-alert-message">{uploadStatus.message}</p>
              )}
              {uploadStatus.details && uploadStatus.details.length > 0 && (
                <ul className="upload-alert-list">
                  {uploadStatus.details.map((detail, idx) => (
                    <li key={idx}>{detail}</li>
                  ))}
                </ul>
              )}
            </div>
          </div>

          <button
            type="button"
            className="upload-alert-close"
            onClick={onDismissStatus}
            aria-label="Dismiss notification"
          >
            <X size={16} />
          </button>
        </div>
      )}
    </div>
  );
}
