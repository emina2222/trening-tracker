import { useState } from 'react';
import { Layout, type TabId } from './components/Layout';
import { CalendarPage } from './pages/CalendarPage';
import { WorkoutPage } from './pages/WorkoutPage';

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

      {activeTab === 'vezbe' && (
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 text-center text-sm text-slate-400">
          Uređivanje vežbi i setova (uskoro)
        </div>
      )}

      {activeTab === 'analitika' && (
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 text-center text-sm text-slate-400">
          Anatomija mišića i napredak (uskoro)
        </div>
      )}
    </Layout>
  );
}
