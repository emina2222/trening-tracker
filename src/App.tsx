import { useState } from 'react';
import { Layout, type TabId } from './components/Layout';
import { CalendarPage } from './pages/CalendarPage';
import { WorkoutPage } from './pages/WorkoutPage';
import { ExercisesPage } from './pages/ExercisesPage';
import { AnalyticsPage } from './pages/AnalyticsPage';

export default function App() {
  const [activeTab, setActiveTab] = useState<TabId>('kalendar');
  const [selectedDate, setSelectedDate] = useState(
    new Date().toISOString().split('T')[0]
  );

  return (
    <Layout activeTab={activeTab} onTabChange={setActiveTab}>
      {activeTab === 'kalendar' && (
        <CalendarPage
          selectedDate={selectedDate}
          onSelectDate={setSelectedDate}
        />
      )}

      {activeTab === 'trening' && <WorkoutPage selectedDate={selectedDate} />}

      {activeTab === 'vezbe' && <ExercisesPage />}

      {activeTab === 'analitika' && <AnalyticsPage />}

    </Layout>
  );
}
