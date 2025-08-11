import React, { useState, useEffect } from "react";
import "./App.css";
import axios from "axios";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

// Default moods configuration
const DEFAULT_MOODS = [
  { value: 1, emoji: "😢", name: "Very Sad", color: "#EF4444" },
  { value: 2, emoji: "😔", name: "Sad", color: "#F97316" },
  { value: 3, emoji: "😐", name: "Neutral", color: "#6B7280" },
  { value: 4, emoji: "😊", name: "Happy", color: "#10B981" },
  { value: 5, emoji: "😄", name: "Very Happy", color: "#22C55E" },
];

// Navigation Component
const Navigation = ({ currentView, setCurrentView }) => {
  const navItems = [
    { key: 'today', label: 'Today', icon: '📝' },
    { key: 'calendar', label: 'Calendar', icon: '📅' },
    { key: 'charts', label: 'Charts', icon: '📊' },
    { key: 'dashboard', label: 'Dashboard', icon: '🏠' },
    { key: 'custom', label: 'Custom Moods', icon: '🎨' },
  ];

  return (
    <nav className="bg-white shadow-lg border-b border-gray-200">
      <div className="max-w-6xl mx-auto px-4">
        <div className="flex justify-between items-center h-16">
          <div className="flex items-center space-x-2">
            <span className="text-2xl">😊</span>
            <h1 className="text-xl font-bold text-gray-800">Mood Tracker</h1>
          </div>
          <div className="flex space-x-1">
            {navItems.map((item) => (
              <button
                key={item.key}
                onClick={() => setCurrentView(item.key)}
                className={`px-4 py-2 rounded-lg flex items-center space-x-2 transition-all duration-200 ${
                  currentView === item.key
                    ? 'bg-blue-500 text-white shadow-md'
                    : 'text-gray-600 hover:bg-gray-100'
                }`}
              >
                <span>{item.icon}</span>
                <span className="font-medium">{item.label}</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </nav>
  );
};

// Mood Entry Component
const MoodEntry = ({ onMoodSaved, customMoods }) => {
  const [selectedMood, setSelectedMood] = useState(null);
  const [notes, setNotes] = useState("");
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
  const [loading, setLoading] = useState(false);
  const [savedToday, setSavedToday] = useState(false);

  const allMoods = [
    ...DEFAULT_MOODS,
    ...customMoods.map(cm => ({
      value: 3, // Default value for custom moods
      emoji: cm.emoji,
      name: cm.name,
      color: cm.color,
      isCustom: true,
      customId: cm.id
    }))
  ];

  const saveMood = async () => {
    if (!selectedMood) return;

    setLoading(true);
    try {
      await axios.post(`${API}/moods`, {
        date: selectedDate,
        mood_type: selectedMood.isCustom ? "custom" : "default",
        mood_value: selectedMood.value,
        emoji: selectedMood.emoji,
        mood_name: selectedMood.name,
        notes: notes,
      });

      setSavedToday(true);
      setNotes("");
      if (onMoodSaved) onMoodSaved();
      
      setTimeout(() => setSavedToday(false), 2000);
    } catch (error) {
      console.error("Error saving mood:", error);
    }
    setLoading(false);
  };

  return (
    <div className="bg-white rounded-xl shadow-lg p-8 max-w-2xl mx-auto">
      <h2 className="text-2xl font-bold text-center mb-6 text-gray-800">
        How are you feeling today?
      </h2>
      
      <div className="mb-6">
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Date
        </label>
        <input
          type="date"
          value={selectedDate}
          onChange={(e) => setSelectedDate(e.target.value)}
          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
        />
      </div>

      <div className="mb-8">
        <h3 className="text-lg font-semibold mb-4 text-gray-700">Select your mood:</h3>
        <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
          {allMoods.map((mood, index) => (
            <button
              key={index}
              onClick={() => setSelectedMood(mood)}
              className={`p-4 rounded-xl border-2 transition-all duration-200 hover:scale-105 ${
                selectedMood === mood
                  ? 'border-blue-500 bg-blue-50 shadow-lg'
                  : 'border-gray-200 hover:border-gray-300'
              }`}
            >
              <div className="text-4xl mb-2">{mood.emoji}</div>
              <div className="text-sm font-medium text-gray-700">{mood.name}</div>
            </button>
          ))}
        </div>
      </div>

      <div className="mb-6">
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Notes (Optional)
        </label>
        <textarea
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="How was your day? What made you feel this way?"
          className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
          rows="4"
        />
      </div>

      <button
        onClick={saveMood}
        disabled={!selectedMood || loading}
        className={`w-full py-3 px-6 rounded-lg font-semibold transition-all duration-200 ${
          !selectedMood || loading
            ? 'bg-gray-300 text-gray-500 cursor-not-allowed'
            : savedToday
            ? 'bg-green-500 text-white'
            : 'bg-blue-500 text-white hover:bg-blue-600 hover:shadow-lg'
        }`}
      >
        {loading ? (
          <span className="flex items-center justify-center">
            <svg className="animate-spin h-5 w-5 mr-2" viewBox="0 0 24 24">
              <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" opacity="0.25"/>
              <path fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" opacity="0.75"/>
            </svg>
            Saving...
          </span>
        ) : savedToday ? (
          "✅ Saved!"
        ) : (
          "Save Mood"
        )}
      </button>
    </div>
  );
};

// Calendar View Component
const CalendarView = ({ moods }) => {
  const [currentMonth, setCurrentMonth] = useState(new Date());
  
  const getDaysInMonth = (date) => {
    const year = date.getFullYear();
    const month = date.getMonth();
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const daysInMonth = lastDay.getDate();
    const startDayOfWeek = firstDay.getDay();
    
    const days = [];
    
    // Add empty cells for days before the first day of the month
    for (let i = 0; i < startDayOfWeek; i++) {
      days.push(null);
    }
    
    // Add days of the month
    for (let day = 1; day <= daysInMonth; day++) {
      days.push(new Date(year, month, day));
    }
    
    return days;
  };

  const getMoodForDate = (date) => {
    if (!date) return null;
    const dateStr = date.toISOString().split('T')[0];
    return moods.find(mood => mood.date === dateStr);
  };

  const monthNames = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December"
  ];

  const weekDays = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

  const navigateMonth = (direction) => {
    setCurrentMonth(prev => {
      const newDate = new Date(prev);
      newDate.setMonth(prev.getMonth() + direction);
      return newDate;
    });
  };

  return (
    <div className="bg-white rounded-xl shadow-lg p-6 max-w-4xl mx-auto">
      <div className="flex justify-between items-center mb-6">
        <button
          onClick={() => navigateMonth(-1)}
          className="p-2 rounded-lg bg-gray-100 hover:bg-gray-200 transition-colors"
        >
          ← Previous
        </button>
        <h2 className="text-2xl font-bold text-gray-800">
          {monthNames[currentMonth.getMonth()]} {currentMonth.getFullYear()}
        </h2>
        <button
          onClick={() => navigateMonth(1)}
          className="p-2 rounded-lg bg-gray-100 hover:bg-gray-200 transition-colors"
        >
          Next →
        </button>
      </div>

      <div className="grid grid-cols-7 gap-2">
        {weekDays.map(day => (
          <div key={day} className="p-3 text-center font-semibold text-gray-600 border-b">
            {day}
          </div>
        ))}
        
        {getDaysInMonth(currentMonth).map((date, index) => {
          const mood = getMoodForDate(date);
          
          return (
            <div
              key={index}
              className={`p-3 h-20 border border-gray-200 rounded-lg flex flex-col items-center justify-center ${
                !date ? 'bg-gray-50' : 'bg-white hover:bg-gray-50'
              }`}
            >
              {date && (
                <>
                  <div className="text-sm font-medium text-gray-700 mb-1">
                    {date.getDate()}
                  </div>
                  {mood && (
                    <div className="text-2xl" title={`${mood.mood_name}: ${mood.notes}`}>
                      {mood.emoji}
                    </div>
                  )}
                </>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};

// Charts Component (Simple bar chart)
const ChartsView = ({ moods }) => {
  const getMoodStats = () => {
    const stats = {};
    moods.forEach(mood => {
      stats[mood.mood_name] = (stats[mood.mood_name] || 0) + 1;
    });
    return stats;
  };

  const getRecentTrend = () => {
    return moods
      .slice(0, 14) // Last 14 entries
      .reverse()
      .map(mood => ({
        date: new Date(mood.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
        value: mood.mood_value,
        emoji: mood.emoji,
        name: mood.mood_name
      }));
  };

  const moodStats = getMoodStats();
  const recentTrend = getRecentTrend();
  const maxCount = Math.max(...Object.values(moodStats), 1);
  const maxValue = Math.max(...recentTrend.map(t => t.value), 1);

  return (
    <div className="max-w-6xl mx-auto space-y-8">
      {/* Mood Distribution */}
      <div className="bg-white rounded-xl shadow-lg p-6">
        <h2 className="text-2xl font-bold text-gray-800 mb-6">Mood Distribution</h2>
        <div className="space-y-4">
          {Object.entries(moodStats).map(([mood, count]) => (
            <div key={mood} className="flex items-center space-x-4">
              <div className="w-24 text-sm font-medium text-gray-700">{mood}</div>
              <div className="flex-1 bg-gray-200 rounded-full h-6 relative">
                <div
                  className="bg-blue-500 h-6 rounded-full transition-all duration-300"
                  style={{ width: `${(count / maxCount) * 100}%` }}
                />
                <div className="absolute inset-0 flex items-center justify-end pr-2">
                  <span className="text-sm font-bold text-white">{count}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Recent Trend */}
      <div className="bg-white rounded-xl shadow-lg p-6">
        <h2 className="text-2xl font-bold text-gray-800 mb-6">Recent Mood Trend</h2>
        <div className="flex items-end justify-between space-x-2" style={{ height: '300px' }}>
          {recentTrend.map((item, index) => (
            <div key={index} className="flex flex-col items-center flex-1">
              <div
                className="bg-gradient-to-t from-blue-400 to-blue-600 rounded-t-lg mb-2 w-full transition-all duration-300 hover:shadow-lg relative group"
                style={{
                  height: `${(item.value / maxValue) * 200}px`,
                  minHeight: '20px'
                }}
              >
                <div className="absolute -top-8 left-1/2 transform -translate-x-1/2 opacity-0 group-hover:opacity-100 transition-opacity bg-gray-800 text-white text-xs px-2 py-1 rounded">
                  {item.name}
                </div>
                <div className="absolute top-2 left-1/2 transform -translate-x-1/2 text-white font-bold text-sm">
                  {item.emoji}
                </div>
              </div>
              <div className="text-xs text-gray-600 text-center font-medium">
                {item.date}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

// Dashboard Component
const Dashboard = ({ dashboardData, onExportCSV }) => {
  if (!dashboardData) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500"></div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-gradient-to-r from-blue-500 to-blue-600 text-white rounded-xl p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-blue-100">Total Entries</p>
              <p className="text-3xl font-bold">{dashboardData.total_entries}</p>
            </div>
            <div className="text-4xl opacity-80">📊</div>
          </div>
        </div>

        <div className="bg-gradient-to-r from-green-500 to-green-600 text-white rounded-xl p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-green-100">Current Streak</p>
              <p className="text-3xl font-bold">{dashboardData.current_streak}</p>
            </div>
            <div className="text-4xl opacity-80">🔥</div>
          </div>
        </div>

        <div className="bg-gradient-to-r from-purple-500 to-purple-600 text-white rounded-xl p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-purple-100">Most Common</p>
              <p className="text-lg font-bold">{dashboardData.most_common_mood}</p>
            </div>
            <div className="text-4xl opacity-80">🎯</div>
          </div>
        </div>

        <div className="bg-gradient-to-r from-yellow-500 to-orange-500 text-white rounded-xl p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-yellow-100">Avg Rating</p>
              <p className="text-3xl font-bold">{dashboardData.average_mood}/5</p>
            </div>
            <div className="text-4xl opacity-80">⭐</div>
          </div>
        </div>
      </div>

      {/* Recent Entries */}
      <div className="bg-white rounded-xl shadow-lg p-6">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-2xl font-bold text-gray-800">Recent Entries</h2>
          <button
            onClick={onExportCSV}
            className="bg-green-500 text-white px-4 py-2 rounded-lg hover:bg-green-600 transition-colors flex items-center space-x-2"
          >
            <span>📁</span>
            <span>Export CSV</span>
          </button>
        </div>
        
        <div className="space-y-3">
          {dashboardData.recent_entries.map((entry, index) => (
            <div key={index} className="flex items-center space-x-4 p-3 bg-gray-50 rounded-lg">
              <div className="text-2xl">{entry.emoji}</div>
              <div className="flex-1">
                <div className="font-semibold text-gray-800">{entry.mood_name}</div>
                <div className="text-sm text-gray-600">
                  {new Date(entry.date).toLocaleDateString('en-US', { 
                    weekday: 'long', 
                    year: 'numeric', 
                    month: 'long', 
                    day: 'numeric' 
                  })}
                </div>
                {entry.notes && (
                  <div className="text-sm text-gray-700 mt-1 italic">{entry.notes}</div>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

// Custom Moods Component
const CustomMoods = ({ customMoods, onRefreshCustomMoods }) => {
  const [newMoodName, setNewMoodName] = useState("");
  const [newMoodEmoji, setNewMoodEmoji] = useState("");
  const [newMoodColor, setNewMoodColor] = useState("#3B82F6");
  const [loading, setLoading] = useState(false);

  const createCustomMood = async (e) => {
    e.preventDefault();
    if (!newMoodName || !newMoodEmoji) return;

    setLoading(true);
    try {
      await axios.post(`${API}/custom-moods`, {
        name: newMoodName,
        emoji: newMoodEmoji,
        color: newMoodColor,
      });

      setNewMoodName("");
      setNewMoodEmoji("");
      setNewMoodColor("#3B82F6");
      onRefreshCustomMoods();
    } catch (error) {
      console.error("Error creating custom mood:", error);
    }
    setLoading(false);
  };

  const deleteCustomMood = async (moodId) => {
    try {
      await axios.delete(`${API}/custom-moods/${moodId}`);
      onRefreshCustomMoods();
    } catch (error) {
      console.error("Error deleting custom mood:", error);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Create Custom Mood */}
      <div className="bg-white rounded-xl shadow-lg p-6">
        <h2 className="text-2xl font-bold text-gray-800 mb-6">Create Custom Mood</h2>
        <form onSubmit={createCustomMood} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Mood Name
              </label>
              <input
                type="text"
                value={newMoodName}
                onChange={(e) => setNewMoodName(e.target.value)}
                placeholder="e.g., Excited, Anxious, Peaceful"
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Emoji
              </label>
              <input
                type="text"
                value={newMoodEmoji}
                onChange={(e) => setNewMoodEmoji(e.target.value)}
                placeholder="🤗"
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 text-center text-xl"
                maxLength={2}
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Color
              </label>
              <input
                type="color"
                value={newMoodColor}
                onChange={(e) => setNewMoodColor(e.target.value)}
                className="w-full h-10 border border-gray-300 rounded-lg cursor-pointer"
              />
            </div>
          </div>
          <button
            type="submit"
            disabled={loading}
            className="bg-blue-500 text-white px-6 py-2 rounded-lg hover:bg-blue-600 transition-colors disabled:opacity-50"
          >
            {loading ? "Creating..." : "Create Custom Mood"}
          </button>
        </form>
      </div>

      {/* Custom Moods List */}
      <div className="bg-white rounded-xl shadow-lg p-6">
        <h2 className="text-2xl font-bold text-gray-800 mb-6">Your Custom Moods</h2>
        {customMoods.length === 0 ? (
          <div className="text-center py-8 text-gray-500">
            <div className="text-4xl mb-2">🎨</div>
            <p>No custom moods yet. Create your first custom mood above!</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {customMoods.map((mood) => (
              <div
                key={mood.id}
                className="border rounded-lg p-4 flex items-center justify-between hover:shadow-md transition-shadow"
                style={{ borderColor: mood.color }}
              >
                <div className="flex items-center space-x-3">
                  <div className="text-2xl">{mood.emoji}</div>
                  <div>
                    <div className="font-semibold text-gray-800">{mood.name}</div>
                    <div className="text-sm text-gray-500">
                      Created {new Date(mood.created_at).toLocaleDateString()}
                    </div>
                  </div>
                </div>
                <button
                  onClick={() => deleteCustomMood(mood.id)}
                  className="text-red-500 hover:text-red-700 p-1"
                  title="Delete custom mood"
                >
                  🗑️
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

// Main App Component
function App() {
  const [currentView, setCurrentView] = useState('today');
  const [moods, setMoods] = useState([]);
  const [customMoods, setCustomMoods] = useState([]);
  const [dashboardData, setDashboardData] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchMoods = async () => {
    try {
      const response = await axios.get(`${API}/moods`);
      setMoods(response.data);
    } catch (error) {
      console.error("Error fetching moods:", error);
    }
  };

  const fetchCustomMoods = async () => {
    try {
      const response = await axios.get(`${API}/custom-moods`);
      setCustomMoods(response.data);
    } catch (error) {
      console.error("Error fetching custom moods:", error);
    }
  };

  const fetchDashboard = async () => {
    try {
      const response = await axios.get(`${API}/dashboard`);
      setDashboardData(response.data);
    } catch (error) {
      console.error("Error fetching dashboard:", error);
    }
  };

  const handleExportCSV = async () => {
    try {
      const response = await axios.get(`${API}/export/csv`, {
        responseType: 'blob'
      });
      
      const blob = new Blob([response.data], { type: 'text/csv' });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'mood_data.csv';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
    } catch (error) {
      console.error("Error exporting CSV:", error);
    }
  };

  const handleMoodSaved = () => {
    fetchMoods();
    fetchDashboard();
  };

  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      await Promise.all([
        fetchMoods(),
        fetchCustomMoods(),
        fetchDashboard()
      ]);
      setLoading(false);
    };
    
    loadData();
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-purple-100 flex items-center justify-center">
        <div className="text-center">
          <div className="text-6xl mb-4">😊</div>
          <div className="text-xl text-gray-600">Loading your mood tracker...</div>
        </div>
      </div>
    );
  }

  const renderCurrentView = () => {
    switch (currentView) {
      case 'today':
        return <MoodEntry onMoodSaved={handleMoodSaved} customMoods={customMoods} />;
      case 'calendar':
        return <CalendarView moods={moods} />;
      case 'charts':
        return <ChartsView moods={moods} />;
      case 'dashboard':
        return <Dashboard dashboardData={dashboardData} onExportCSV={handleExportCSV} />;
      case 'custom':
        return <CustomMoods customMoods={customMoods} onRefreshCustomMoods={fetchCustomMoods} />;
      default:
        return <MoodEntry onMoodSaved={handleMoodSaved} customMoods={customMoods} />;
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-purple-100">
      <Navigation currentView={currentView} setCurrentView={setCurrentView} />
      <main className="py-8 px-4">
        {renderCurrentView()}
      </main>
    </div>
  );
}

export default App;