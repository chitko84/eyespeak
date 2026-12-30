import React, { useState, useEffect } from "react";
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer, 
  PieChart, 
  Pie, 
  Cell 
} from "recharts";
import { 
  BarChart3, 
  Clock, 
  History, 
  Download, 
  Trash2, 
  ShieldCheck, 
  Users,
  MessageSquare,
  Activity
} from "lucide-react";
import { AnalyticsService, PhraseLog } from "@/services/analyticsService";
import { Card } from "@/components/ui/card";
import { motion } from "motion/react";

const COLORS = ['#3b82f6', '#10b981', '#8b5cf6', '#f59e0b', '#ef4444', '#06b6d4'];

export function AnalyticsView() {
  const [topPhrases, setTopPhrases] = useState<{ phrase: string, count: number }[]>([]);
  const [modeStats, setModeStats] = useState<{ name: string, value: number }[]>([]);
  const [history, setHistory] = useState<PhraseLog[]>([]);
  const [period, setPeriod] = useState<'day' | 'week'>('day');

  useEffect(() => {
    refreshData();
  }, [period]);

  const refreshData = () => {
    setTopPhrases(AnalyticsService.getTopPhrases(period));
    setModeStats(AnalyticsService.getModeStats());
    setHistory(AnalyticsService.getPhraseLogs().slice(0, 50));
  };

  const handleExport = () => {
    AnalyticsService.exportCSV();
  };

  const handleClear = () => {
    if (window.confirm("Are you sure you want to clear all usage history? This cannot be undone.")) {
      AnalyticsService.clearAll();
      refreshData();
    }
  };

  return (
    <div className="flex-1 p-8 space-y-12 overflow-y-auto max-w-5xl mx-auto w-full pb-32">
      <div className="flex justify-between items-end">
        <div>
          <h2 className="text-4xl font-black tracking-tight flex items-center gap-4 mb-2">
            <Activity className="text-primary" size={40} />
            Usage Analytics
          </h2>
          <p className="text-slate-500 font-medium">Tracking communication patterns and efficiency.</p>
        </div>
        <div className="flex gap-2">
           <button 
              onClick={handleExport}
              className="flex items-center gap-2 px-6 py-3 bg-slate-100 text-slate-700 rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-slate-200 transition-all"
            >
              <Download size={16} /> Export CSV
            </button>
        </div>
      </div>

      {/* Overview Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="p-6 bg-white border-2 border-slate-100 rounded-3xl flex flex-col gap-2">
          <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Total Phrases (24h)</span>
          <span className="text-4xl font-black text-slate-800">
            {AnalyticsService.getTopPhrases('day').reduce((acc, curr) => acc + curr.count, 0)}
          </span>
        </Card>
        <Card className="p-6 bg-white border-2 border-slate-100 rounded-3xl flex flex-col gap-2">
          <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Active Time (Today)</span>
          <span className="text-4xl font-black text-slate-800">
            {modeStats.reduce((acc, curr) => acc + curr.value, 0)} <span className="text-sm text-slate-400 uppercase">min</span>
          </span>
        </Card>
        <Card className="p-6 bg-white border-2 border-slate-100 rounded-3xl flex flex-col gap-2">
          <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Privacy Status</span>
          <div className="flex items-center gap-2 text-emerald-500">
            <ShieldCheck size={20} />
            <span className="text-sm font-black uppercase tracking-widest">Local-Only Storage</span>
          </div>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Top Phrases Chart */}
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest flex items-center gap-2">
              <BarChart3 size={14} /> Most Used Phrases
            </h3>
            <div className="flex bg-slate-100 p-1 rounded-lg">
              <button 
                onClick={() => setPeriod('day')}
                className={`px-3 py-1 rounded-md text-[10px] font-black uppercase transition-all ${period === 'day' ? 'bg-white text-primary shadow-sm' : 'text-slate-400'}`}
              >
                Day
              </button>
              <button 
                onClick={() => setPeriod('week')}
                className={`px-3 py-1 rounded-md text-[10px] font-black uppercase transition-all ${period === 'week' ? 'bg-white text-primary shadow-sm' : 'text-slate-400'}`}
              >
                Week
              </button>
            </div>
          </div>
          <Card className="p-8 h-[350px] rounded-[3rem] bg-white border-2 border-slate-100">
            {topPhrases.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={topPhrases} layout="vertical" margin={{ left: 40 }}>
                  <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#f1f5f9" />
                  <XAxis type="number" hide />
                  <YAxis 
                    dataKey="phrase" 
                    type="category" 
                    width={80} 
                    tick={{ fontSize: 10, fontWeight: 700, fill: '#64748b' }}
                  />
                  <Tooltip 
                    cursor={{ fill: '#f8fafc' }}
                    contentStyle={{ borderRadius: '1rem', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
                  />
                  <Bar dataKey="count" fill="#3b82f6" radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex flex-col items-center justify-center text-slate-300 gap-4">
                <MessageSquare size={48} />
                <p className="font-bold">No data for this period</p>
              </div>
            )}
          </Card>
        </section>

        {/* Mode Distribution Chart */}
        <section className="space-y-4">
          <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest flex items-center gap-2">
            <Clock size={14} /> Mode Distribution
          </h3>
          <Card className="p-8 h-[350px] rounded-[3rem] bg-white border-2 border-slate-100">
            {modeStats.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={modeStats}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={100}
                    paddingAngle={5}
                    dataKey="value"
                  >
                    {modeStats.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                  <XAxis dataKey="name" hide />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex flex-col items-center justify-center text-slate-300 gap-4">
                <Clock size={48} />
                <p className="font-bold">No usage data yet</p>
              </div>
            )}
          </Card>
        </section>
      </div>

      {/* History Table (Caregiver View) */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest flex items-center gap-2">
              <History size={14} /> Communication History (Caregiver View)
            </h3>
        </div>
        <Card className="rounded-[3rem] bg-white border-2 border-slate-100 overflow-hidden shadow-sm">
          <div className="max-h-[500px] overflow-y-auto">
            <table className="w-full text-left">
              <thead className="bg-slate-50 border-b-2 border-slate-100 sticky top-0 z-10">
                <tr>
                  <th className="px-8 py-4 text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]">Time</th>
                  <th className="px-8 py-4 text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]">Phrase</th>
                  <th className="px-8 py-4 text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]">Mode</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {history.length > 0 ? (
                  history.map((log, i) => (
                    <tr key={i} className="hover:bg-slate-50/50 transition-colors">
                      <td className="px-8 py-4">
                        <span className="text-xs font-mono font-bold text-slate-400">
                          {new Date(log.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      </td>
                      <td className="px-8 py-4">
                        <span className="text-sm font-bold text-slate-700">{log.phrase}</span>
                      </td>
                      <td className="px-8 py-4">
                        <span className="px-3 py-1 bg-slate-100 text-slate-500 rounded-full text-[10px] font-black uppercase tracking-widest">
                          {log.mode}
                        </span>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={3} className="px-8 py-12 text-center text-slate-300 font-bold italic">
                      No activity recorded yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </Card>
      </section>

      {/* Cloud Sync Placeholder */}
      <Card className="p-8 rounded-[3rem] bg-primary/5 border-2 border-primary/10 flex flex-col items-center gap-4 text-center">
        <Users className="text-primary" size={32} />
        <div>
          <h4 className="text-lg font-black text-slate-800">Caregiver Cloud Sync</h4>
          <p className="text-sm text-slate-500 max-w-md mx-auto">
            Optional: Sync communication logs to the caregiver portal. Data is encrypted and only accessible to authorized family members.
          </p>
        </div>
        <button className="px-8 py-3 bg-primary text-white rounded-2xl font-black text-xs uppercase tracking-widest shadow-lg hover:scale-105 transition-all">
          Enable Secure Sync
        </button>
      </Card>

      <div className="pt-8 flex flex-col items-center">
         <button 
           onClick={handleClear}
           className="text-slate-300 hover:text-rose-500 text-[10px] font-black uppercase tracking-[0.2em] transition-colors flex items-center gap-2"
         >
           <Trash2 size={12} /> Clear all usage data
         </button>
      </div>
    </div>
  );
}
