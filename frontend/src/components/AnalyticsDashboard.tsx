import React, { useState, useEffect } from 'react';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Title,
  Tooltip,
  Legend,
  Filler,
} from 'chart.js';
import { Line, Bar } from 'react-chartjs-2';
import { AnalyticsSummary } from '../types';
import { api } from '../services/api';
import { TrendingUp, Award, CheckCircle, Calendar, RefreshCw } from 'lucide-react';

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Title,
  Tooltip,
  Legend,
  Filler
);

export const AnalyticsDashboard: React.FC = () => {
  const [data, setData] = useState<AnalyticsSummary | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [chartType, setChartType] = useState<'line' | 'bar'>('line');

  const fetchAnalytics = async () => {
    setLoading(true);
    try {
      const res = await api.getAnalytics();
      setData(res);
    } catch (err) {
      console.error('Failed to load analytics:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAnalytics();
  }, []);

  if (loading || !data) {
    return (
      <div className="bg-white rounded-2xl p-8 border border-slate-200 text-center shadow-xs">
        <RefreshCw className="w-6 h-6 text-blue-600 animate-spin mx-auto mb-2" />
        <p className="text-xs text-slate-500 font-medium">Loading habit analytics...</p>
      </div>
    );
  }

  const labels = data.chartData.map((d) => {
    const parts = d.date.split('-');
    return `${parts[1]}/${parts[2]}`;
  });

  const completionPercentages = data.chartData.map((d) => d.percentage);
  const checkInCounts = data.chartData.map((d) => d.count);

  const lineChartConfig = {
    labels,
    datasets: [
      {
        label: 'Daily Completion Rate (%)',
        data: completionPercentages,
        borderColor: '#2563eb',
        backgroundColor: 'rgba(37, 99, 235, 0.08)',
        fill: true,
        tension: 0.35,
        pointRadius: 3,
        pointBackgroundColor: '#2563eb',
        pointHoverRadius: 6,
      },
    ],
  };

  const barChartConfig = {
    labels,
    datasets: [
      {
        label: 'Habits Completed',
        data: checkInCounts,
        backgroundColor: '#3b82f6',
        borderRadius: 4,
      },
    ],
  };

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        display: false,
      },
      tooltip: {
        backgroundColor: '#0f172a',
        padding: 10,
        titleFont: { size: 12, weight: 'bold' as const },
        bodyFont: { size: 12 },
        cornerRadius: 8,
      },
    },
    scales: {
      y: {
        beginAtZero: true,
        max: chartType === 'line' ? 100 : Math.max(data.totalHabits, 1),
        ticks: {
          stepSize: chartType === 'line' ? 25 : 1,
          font: { size: 11 },
          color: '#64748b',
        },
        grid: {
          color: '#f1f5f9',
        },
      },
      x: {
        ticks: {
          font: { size: 10 },
          color: '#64748b',
          maxRotation: 0,
          autoSkip: true,
          maxTicksLimit: 10,
        },
        grid: {
          display: false,
        },
      },
    },
  };

  return (
    <div id="analytics-dashboard" className="space-y-4">
      {/* Top Metric Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-4">
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs">
          <div className="flex items-center gap-2 text-slate-500 mb-1">
            <CheckCircle className="w-4 h-4 text-emerald-500" />
            <span className="text-xs font-semibold">Today&apos;s Done</span>
          </div>
          <div className="text-xl md:text-2xl font-bold text-slate-900">
            {data.todayCompletedCount}{' '}
            <span className="text-xs font-normal text-slate-400">/ {data.totalHabits}</span>
          </div>
          <span className="text-[11px] text-slate-400 font-medium">habits tracked today</span>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs">
          <div className="flex items-center gap-2 text-slate-500 mb-1">
            <TrendingUp className="w-4 h-4 text-blue-500" />
            <span className="text-xs font-semibold">Today Rate</span>
          </div>
          <div className="text-xl md:text-2xl font-bold text-blue-600">
            {data.todayCompletionRate}%
          </div>
          <span className="text-[11px] text-slate-400 font-medium">completion score</span>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs">
          <div className="flex items-center gap-2 text-slate-500 mb-1">
            <Award className="w-4 h-4 text-amber-500" />
            <span className="text-xs font-semibold">Total Logs</span>
          </div>
          <div className="text-xl md:text-2xl font-bold text-slate-900">
            {data.totalLifetimeCheckIns}
          </div>
          <span className="text-[11px] text-slate-400 font-medium">all-time check-ins</span>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs">
          <div className="flex items-center gap-2 text-slate-500 mb-1">
            <Calendar className="w-4 h-4 text-indigo-500" />
            <span className="text-xs font-semibold">Local Today</span>
          </div>
          <div className="text-base md:text-lg font-mono font-bold text-slate-800 truncate">
            {data.todayLocal}
          </div>
          <span className="text-[11px] text-slate-400 font-medium truncate block">
            {data.userTimezone}
          </span>
        </div>
      </div>

      {/* Chart Section */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-2xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-3">
          <div>
            <h3 className="text-sm font-bold text-slate-900">14-Day Activity & Completion Log</h3>
            <p className="text-xs text-slate-500">
              Aggregated daily check-ins strictly measured in your local timezone ({data.userTimezone})
            </p>
          </div>
          <div className="flex items-center gap-1.5 self-start sm:self-auto bg-slate-100 p-1 rounded-xl">
            <button
              onClick={() => setChartType('line')}
              className={`px-3 py-1 text-xs font-semibold rounded-lg transition-all ${
                chartType === 'line'
                  ? 'bg-white text-blue-600 shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Rate %
            </button>
            <button
              onClick={() => setChartType('bar')}
              className={`px-3 py-1 text-xs font-semibold rounded-lg transition-all ${
                chartType === 'bar'
                  ? 'bg-white text-blue-600 shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Check-in Counts
            </button>
          </div>
        </div>

        <div className="h-64 w-full">
          {chartType === 'line' ? (
            <Line data={lineChartConfig} options={chartOptions} />
          ) : (
            <Bar data={barChartConfig} options={chartOptions} />
          )}
        </div>
      </div>
    </div>
  );
};
