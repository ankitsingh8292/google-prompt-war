import { lazy, Suspense, useState } from 'react';
import {
  ACADEMIC_TERMS,
  calculateRiskScore,
  getRiskCategory,
  STUDENTS,
} from './data/mockData';
import { parseStudentCsv } from './utils/csvParser';
import { ErrorBoundary } from './components/common/ErrorBoundary';
import { ViewLoadingFallback } from './components/common/LoadingFallback';
import { Header } from './components/layout/Header';
import { Sidebar } from './components/layout/Sidebar';
import './styles/dashboard.css';

const OverviewView = lazy(() =>
  import('./components/views/OverviewView').then((m) => ({ default: m.OverviewView }))
);
const StudentsView = lazy(() =>
  import('./components/views/StudentsView').then((m) => ({ default: m.StudentsView }))
);
const AnalyticsView = lazy(() =>
  import('./components/views/AnalyticsView').then((m) => ({ default: m.AnalyticsView }))
);
const RiskAnalysisView = lazy(() =>
  import('./components/views/RiskAnalysisView').then((m) => ({
    default: m.RiskAnalysisView,
  }))
);
const ReportsView = lazy(() =>
  import('./components/views/ReportsView').then((m) => ({ default: m.ReportsView }))
);
const SettingsView = lazy(() =>
  import('./components/views/SettingsView').then((m) => ({ default: m.SettingsView }))
);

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
  const departmentCount = new Set(
    students.map((s) => s.department).filter(Boolean)
  ).size;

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
            attendanceThreshold={attendanceThreshold}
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
            attendanceThreshold={attendanceThreshold}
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
            attendanceThreshold={attendanceThreshold}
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
        departmentCount={departmentCount}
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

        <main className="main-content">
          <ErrorBoundary key={activeTab}>
            <Suspense fallback={<ViewLoadingFallback label="Loading dashboard section..." />}>
              {renderActiveView()}
            </Suspense>
          </ErrorBoundary>
        </main>
      </div>
    </div>
  );
}

export default App;
