import React from 'react';
import { useAppStore } from '../store';
import { Wallet, Activity, Shield, Key, TrendingUp, TrendingDown } from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

const mockChartData = [
  { day: 'Mon', amount: 1.2 },
  { day: 'Tue', amount: 0.8 },
  { day: 'Wed', amount: 2.1 },
  { day: 'Thu', amount: 1.5 },
  { day: 'Fri', amount: 0.5 },
  { day: 'Sat', amount: 0.3 },
  { day: 'Sun', amount: 1.8 },
];

export const Dashboard: React.FC = () => {
  const { walletAddress, isConnected, receipts } = useAppStore();

  const totalSpent = receipts
    .filter(r => r.status === 'completed')
    .reduce((sum, r) => sum + parseFloat(r.amount), 0);
  
  const dailySpent = receipts
    .filter(r => r.status === 'completed' && 
      new Date(r.timestamp).toDateString() === new Date().toDateString())
    .reduce((sum, r) => sum + parseFloat(r.amount), 0);

  const pendingApprovals = receipts.filter(r => r.status === 'pending').length;

  return (
    <div className="p-8">
      <div className="mb-8">
        <h2 className="text-3xl font-bold text-gray-900 mb-2">Dashboard</h2>
        <p className="text-gray-600">Overview of your agentic payment system</p>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <div className="card p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="p-3 bg-blue-100 rounded-lg">
              <Wallet size={24} className="text-blue-600" />
            </div>
            <TrendingUp size={20} className="text-green-500" />
          </div>
          <p className="text-sm text-gray-600 mb-1">Total Spent</p>
          <p className="text-2xl font-bold text-gray-900">{totalSpent.toFixed(2)} ETH</p>
        </div>

        <div className="card p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="p-3 bg-purple-100 rounded-lg">
              <Activity size={24} className="text-purple-600" />
            </div>
            <TrendingDown size={20} className="text-orange-500" />
          </div>
          <p className="text-sm text-gray-600 mb-1">Daily Spent</p>
          <p className="text-2xl font-bold text-gray-900">{dailySpent.toFixed(2)} ETH</p>
        </div>

        <div className="card p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="p-3 bg-yellow-100 rounded-lg">
              <Shield size={24} className="text-yellow-600" />
            </div>
            {pendingApprovals > 0 ? (
              <span className="px-2 py-1 bg-red-100 text-red-700 text-xs rounded-full">
                {pendingApprovals}
              </span>
            ) : null}
          </div>
          <p className="text-sm text-gray-600 mb-1">Pending Approvals</p>
          <p className="text-2xl font-bold text-gray-900">{pendingApprovals}</p>
        </div>

        <div className="card p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="p-3 bg-green-100 rounded-lg">
              <Key size={24} className="text-green-600" />
            </div>
          </div>
          <p className="text-sm text-gray-600 mb-1">Active Sessions</p>
          <p className="text-2xl font-bold text-gray-900">3</p>
        </div>
      </div>

      {/* Chart Section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 card p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Spending Activity</h3>
          <div className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={mockChartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                <XAxis dataKey="day" stroke="#6b7280" />
                <YAxis stroke="#6b7280" />
                <Tooltip 
                  contentStyle={{ 
                    backgroundColor: '#fff', 
                    border: '1px solid #e5e7eb',
                    borderRadius: '8px',
                    boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)'
                  }} 
                />
                <Line 
                  type="monotone" 
                  dataKey="amount" 
                  stroke="#0ea5e9" 
                  strokeWidth={3}
                  fill="#e0f2fe"
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Wallet Status</h3>
          <div className="space-y-4">
            <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
              <div>
                <p className="text-sm text-gray-600">Connection</p>
                <p className="font-medium text-gray-900">
                  {isConnected ? 'Connected' : 'Disconnected'}
                </p>
              </div>
              <div className={cn(
                'w-3 h-3 rounded-full',
                isConnected ? 'bg-green-500' : 'bg-gray-300'
              )} />
            </div>
            
            {walletAddress && (
              <div className="p-4 bg-gray-50 rounded-lg">
                <p className="text-sm text-gray-600 mb-2">Wallet Address</p>
                <p className="font-mono text-sm text-gray-900 break-all">
                  {walletAddress}
                </p>
              </div>
            )}
            
            <div className="p-4 bg-gray-50 rounded-lg">
              <p className="text-sm text-gray-600 mb-2">Network</p>
              <p className="font-medium text-gray-900">Monad Testnet</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

function cn(...inputs: any[]) {
  return inputs.filter(Boolean).join(' ');
}
