import { useState } from 'react';
import {
  ACADEMIC_TERMS,
  calculateRiskScore,
  getRiskCategory,
  STUDENTS,
} from './data/mockData';
import { parseStudentCsv } from './utils/csvParser';
import { Header } from './components/layout/Header';
import { Sidebar } from './components/layout/Sidebar';
import { AnalyticsView } from './components/views/AnalyticsView';
import { OverviewView } from './components/views/OverviewView';
import { ReportsView } from './components/views/ReportsView';
import { RiskAnalysisView } from './components/views/RiskAnalysisView';
import { SettingsView } from './components/views/SettingsView';
import { StudentsView } from './components/views/StudentsView';
import './styles/dashboard.css';

export function App() {
  const [activeTab, setActiveTab] = useState('overview');
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [selectedTerm, setSelectedTerm] = useState(ACADEMIC_TERMS[0]);
  const [passThreshold, setPassThreshold] = useState(50);
  const [attendanceThreshold, setAttendanceThreshold] = useState(75);

  const [students, setStudents] = useState(STUDENTS);
  const [isCustomUpload, setIsCustomUpload] = useState(false);
  const [uploadedFileName, setUploadedFileName] = useState('');
  const [uploadStatus, setUploadStatus] = useState(null);
  const [isParsing, setIsParsing] = useState(false);

  const highRiskCount = students.filter(
    (s) => getRiskCategory(calculateRiskScore(s.marks, s.attendance)) === 'High'
  ).length;

  const handleFileSelected = async (file) => {
    setIsParsing(true);
    const result = await parseStudentCsv(file);
    setIsParsing(false);

    if (!result.ok) {
      setUploadStatus({
        type: 'error',
        title: result.error,
        details: result.details,
      });
      return;
    }

    setStudents(result.students);
    setIsCustomUpload(true);
    setUploadedFileName(result.fileName);

    const subjectNote =
      result.subjectColumnsDetected > 0
        ? `Detected ${result.subjectColumnsDetected} subject score column(s) for subject analytics.`
        : 'All KPIs, risk distribution, and cohort views have been recalculated.';

    setUploadStatus({
      type: 'success',
      title: `Successfully imported ${result.students.length} student record(s) from "${result.fileName}".`,
      message: subjectNote,
    });
  };

  const handleResetData = () => {
    setStudents(STUDENTS);
    setIsCustomUpload(false);
    setUploadedFileName('');
    setUploadStatus({
      type: 'success',
      title: 'Restored default sample dataset.',
      message: `Showing ${STUDENTS.length} sample student records.`,
    });
  };

  const handleSaveThresholds = ({
    passThreshold: nextPass,
    attendanceThreshold: nextAttendance,
  }) => {
    setPassThreshold(nextPass);
    setAttendanceThreshold(nextAttendance);
  };

  const csvControlsProps = {
    onFileSelected: handleFileSelected,
    onResetData: handleResetData,
    isCustomUpload,
    uploadedFileName,
    studentCount: students.length,
    uploadStatus,
    onDismissStatus: () => setUploadStatus(null),
    isParsing,
  };

  const renderActiveView = () => {
    switch (activeTab) {
      case 'overview':
        return (
          <OverviewView
            students={students}
            passThreshold={passThreshold}
            selectedTerm={selectedTerm}
            isCustomUpload={isCustomUpload}
            uploadedFileName={uploadedFileName}
            csvControlsProps={csvControlsProps}
          />
        );
      case 'students':
        return (
          <StudentsView
            students={students}
            passThreshold={passThreshold}
            csvControlsProps={csvControlsProps}
          />
        );
      case 'analytics':
        return (
          <AnalyticsView
            students={students}
            isCustomUpload={isCustomUpload}
            passThreshold={passThreshold}
          />
        );
      case 'risk-analysis':
        return (
          <RiskAnalysisView
            students={students}
            passThreshold={passThreshold}
            attendanceThreshold={attendanceThreshold}
          />
        );
      case 'reports':
        return <ReportsView students={students} selectedTerm={selectedTerm} />;
      case 'settings':
        return (
          <SettingsView
            passThreshold={passThreshold}
            attendanceThreshold={attendanceThreshold}
            onSaveThresholds={handleSaveThresholds}
          />
        );
      default:
        return (
          <OverviewView
            students={students}
            passThreshold={passThreshold}
            selectedTerm={selectedTerm}
            isCustomUpload={isCustomUpload}
            uploadedFileName={uploadedFileName}
            csvControlsProps={csvControlsProps}
          />
        );
    }
  };

  return (
    <div className="app-shell">
      <Sidebar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        isOpen={isSidebarOpen}
        onClose={() => setIsSidebarOpen(false)}
        selectedTerm={selectedTerm}
        highRiskCount={highRiskCount}
      />

      <div className="main-wrapper">
        <Header
          activeTab={activeTab}
          onOpenSidebar={() => setIsSidebarOpen(true)}
          selectedTerm={selectedTerm}
          onTermChange={setSelectedTerm}
          isCustomUpload={isCustomUpload}
          uploadedFileName={uploadedFileName}
        />

        <main className="main-content">{renderActiveView()}</main>
      </div>
    </div>
  );
}

export default App;
