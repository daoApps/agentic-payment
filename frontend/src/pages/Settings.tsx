import React from 'react';
import { useAppStore } from '../store';
import { Wallet, Settings as SettingsIcon, Shield, Download, Upload } from 'lucide-react';

export const Settings: React.FC = () => {
  const { walletAddress, isConnected, setWalletAddress, setIsConnected } = useAppStore();

  const handleConnect = () => {
    // Mock wallet connection
    const mockAddress = '0x' + Array.from({ length: 40 }, () => Math.floor(Math.random() * 16).toString(16)).join('');
    setWalletAddress(mockAddress);
    setIsConnected(true);
  };

  const handleDisconnect = () => {
    setWalletAddress(null);
    setIsConnected(false);
  };

  const handleExportData = () => {
    const data = {
      receipts: useAppStore.getState().receipts,
      policies: Object.fromEntries(useAppStore.getState().policies),
      sessions: useAppStore.getState().sessions,
    };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'agentic-pay-backup.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="p-8">
      <div className="mb-8">
        <h2 className="text-3xl font-bold text-gray-900 mb-2">Settings</h2>
        <p className="text-gray-600">Manage your wallet connection and preferences</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Wallet Connection */}
        <div className="card p-6">
          <div className="flex items-center gap-3 mb-6">
            <div className="p-3 bg-blue-100 rounded-lg">
              <Wallet size={24} className="text-blue-600" />
            </div>
            <h3 className="text-lg font-semibold text-gray-900">Wallet Connection</h3>
          </div>

          <div className="space-y-4">
            <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
              <div>
                <p className="text-sm text-gray-600">Connection Status</p>
                <p className="font-medium text-gray-900">
                  {isConnected ? 'Connected' : 'Disconnected'}
                </p>
              </div>
              <div className={cn(
                'w-3 h-3 rounded-full',
                isConnected ? 'bg-green-500' : 'bg-gray-300'
              )} />
            </div>

            {isConnected && walletAddress && (
              <div className="p-4 bg-gray-50 rounded-lg">
                <p className="text-sm text-gray-600 mb-2">Wallet Address</p>
                <p className="font-mono text-sm text-gray-900 break-all">
                  {walletAddress}
                </p>
              </div>
            )}

            {isConnected ? (
              <button
                onClick={handleDisconnect}
                className="btn btn-outline w-full"
              >
                Disconnect Wallet
              </button>
            ) : (
              <button
                onClick={handleConnect}
                className="btn btn-primary w-full"
              >
                Connect Wallet
              </button>
            )}
          </div>
        </div>

        {/* Security */}
        <div className="card p-6">
          <div className="flex items-center gap-3 mb-6">
            <div className="p-3 bg-yellow-100 rounded-lg">
              <Shield size={24} className="text-yellow-600" />
            </div>
            <h3 className="text-lg font-semibold text-gray-900">Security</h3>
          </div>

          <div className="space-y-4">
            <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
              <div>
                <p className="font-medium text-gray-900">Network</p>
                <p className="text-sm text-gray-600">Monad Testnet</p>
              </div>
              <button className="text-primary-600 text-sm font-medium hover:text-primary-700">
                Change
              </button>
            </div>

            <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
              <div>
                <p className="font-medium text-gray-900">Auto-Approve</p>
                <p className="text-sm text-gray-600">Disabled</p>
              </div>
              <button className="text-primary-600 text-sm font-medium hover:text-primary-700">
                Configure
              </button>
            </div>

            <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
              <div>
                <p className="font-medium text-gray-900">Notifications</p>
                <p className="text-sm text-gray-600">Enabled</p>
              </div>
              <button className="text-primary-600 text-sm font-medium hover:text-primary-700">
                Configure
              </button>
            </div>
          </div>
        </div>

        {/* Data Management */}
        <div className="card p-6 lg:col-span-2">
          <div className="flex items-center gap-3 mb-6">
            <div className="p-3 bg-purple-100 rounded-lg">
              <SettingsIcon size={24} className="text-purple-600" />
            </div>
            <h3 className="text-lg font-semibold text-gray-900">Data Management</h3>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="p-4 border border-gray-200 rounded-lg">
              <div className="flex items-center gap-3 mb-4">
                <Download size={20} className="text-gray-400" />
                <h4 className="font-medium text-gray-900">Export Data</h4>
              </div>
              <p className="text-sm text-gray-600 mb-4">
                Export all your payment history, policies, and sessions as a JSON file.
              </p>
              <button
                onClick={handleExportData}
                className="btn btn-outline w-full"
              >
                Export
              </button>
            </div>

            <div className="p-4 border border-gray-200 rounded-lg">
              <div className="flex items-center gap-3 mb-4">
                <Upload size={20} className="text-gray-400" />
                <h4 className="font-medium text-gray-900">Import Data</h4>
              </div>
              <p className="text-sm text-gray-600 mb-4">
                Restore your data from a previously exported JSON file.
              </p>
              <label className="btn btn-outline w-full text-center cursor-pointer">
                <input
                  type="file"
                  accept=".json"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) {
                      const reader = new FileReader();
                      reader.onload = (event) => {
                        try {
                          const data = JSON.parse(event.target?.result as string);
                          console.log('Imported data:', data);
                        } catch (error) {
                          console.error('Error importing data:', error);
                        }
                      };
                      reader.readAsText(file);
                    }
                  }}
                />
                Import
              </label>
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
