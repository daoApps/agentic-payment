import React from 'react';
import { useAppStore } from '../store';
import { Session } from '../types';
import { Plus, Trash2, Clock, Key, CheckCircle } from 'lucide-react';

const SessionCard: React.FC<{ session: Session; onRevoke: (id: string) => void }> = ({ 
  session, 
  onRevoke 
}) => {
  const isExpired = Date.now() > session.expiresAt;
  
  return (
    <div className={`card p-6 ${isExpired ? 'opacity-60' : ''}`}>
      <div className="flex items-start justify-between mb-4">
        <div className="p-3 bg-purple-100 rounded-lg">
          <Key size={24} className="text-purple-600" />
        </div>
        <button
          onClick={() => onRevoke(session.sessionId)}
          className="p-2 text-gray-400 hover:text-red-600"
          disabled={isExpired}
        >
          <Trash2 size={16} />
        </button>
      </div>
      
      <h3 className="text-lg font-semibold text-gray-900 mb-1">{session.agentId}</h3>
      <p className="text-sm text-gray-500 mb-4">
        {session.address.slice(0, 10)}...{session.address.slice(-8)}
      </p>
      
      <div className="space-y-3">
        <div className="flex justify-between text-sm">
          <span className="text-gray-600">Max Amount</span>
          <span className="font-medium">{session.maxAmount} ETH</span>
        </div>
        <div className="flex justify-between text-sm">
          <span className="text-gray-600">Daily Limit</span>
          <span className="font-medium">{session.dailyLimit} ETH</span>
        </div>
        <div className="text-sm">
          <span className="text-gray-600">Allowed Recipients:</span>
          <div className="flex flex-wrap gap-1 mt-1">
            {session.allowedRecipients.length === 0 ? (
              <span className="px-2 py-0.5 bg-gray-100 text-gray-700 text-xs rounded-full">
                All
              </span>
            ) : (
              session.allowedRecipients.slice(0, 3).map(recipient => (
                <span key={recipient} className="px-2 py-0.5 bg-gray-100 text-gray-700 text-xs rounded-full">
                  {recipient.slice(0, 8)}...
                </span>
              ))
            )}
          </div>
        </div>
        <div className="flex items-center justify-between pt-2 border-t border-gray-100">
          <div className="flex items-center gap-2 text-sm">
            <Clock size={14} className="text-gray-400" />
            <span className="text-gray-600">
              {isExpired ? 'Expired' : 'Expires'}: {new Date(session.expiresAt).toLocaleDateString()}
            </span>
          </div>
          {!isExpired && (
            <div className="flex items-center gap-1 text-green-600 text-sm">
              <CheckCircle size={14} />
              Active
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export const Sessions: React.FC = () => {
  const { sessions, setSessions } = useAppStore();

  const handleRevoke = (sessionId: string) => {
    setSessions(sessions.filter(s => s.sessionId !== sessionId));
  };

  const handleCreateSession = () => {
    // Mock session creation
    const newSession: Session = {
      sessionId: `session_${Date.now()}`,
      agentId: `agent-${sessions.length + 1}`,
      address: '0x' + Array.from({ length: 40 }, () => Math.floor(Math.random() * 16).toString(16)).join(''),
      maxAmount: '0.5',
      dailyLimit: '2.0',
      expiresAt: Date.now() + 24 * 60 * 60 * 1000,
      allowedRecipients: [],
      allowedMethods: ['0x00000000'],
      createdAt: Date.now(),
    };
    setSessions([...sessions, newSession]);
  };

  return (
    <div className="p-8">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h2 className="text-3xl font-bold text-gray-900 mb-2">Session Keys</h2>
          <p className="text-gray-600">Manage agent session keys and permissions</p>
        </div>
        <button
          onClick={handleCreateSession}
          className="btn btn-primary flex items-center gap-2"
        >
          <Plus size={20} />
          Create Session
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <div className="card p-6">
          <div className="text-2xl font-bold text-gray-900">{sessions.length}</div>
          <div className="text-sm text-gray-600">Total Sessions</div>
        </div>
        <div className="card p-6">
          <div className="text-2xl font-bold text-green-600">
            {sessions.filter(s => Date.now() <= s.expiresAt).length}
          </div>
          <div className="text-sm text-gray-600">Active Sessions</div>
        </div>
        <div className="card p-6">
          <div className="text-2xl font-bold text-gray-500">
            {sessions.filter(s => Date.now() > s.expiresAt).length}
          </div>
          <div className="text-sm text-gray-600">Expired Sessions</div>
        </div>
      </div>

      {/* Sessions List */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {sessions.map(session => (
          <SessionCard
            key={session.sessionId}
            session={session}
            onRevoke={handleRevoke}
          />
        ))}
        
        {sessions.length === 0 && (
          <div className="col-span-full text-center py-12">
            <p className="text-gray-500">No sessions created yet</p>
          </div>
        )}
      </div>
    </div>
  );
};
