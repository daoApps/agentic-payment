import React from 'react';
import { useForm } from 'react-hook-form';
import { useAppStore } from '../store';
import { PaymentPolicy } from '../types';
import { Plus, Edit, Trash2, ShieldCheck } from 'lucide-react';

export const Policies: React.FC = () => {
  const { policies, setPolicy } = useAppStore();
  const [isModalOpen, setIsModalOpen] = React.useState(false);
  const [editingAgent, setEditingAgent] = React.useState<string | null>(null);

  const { register, handleSubmit, reset, formState: { errors } } = useForm<PaymentPolicy & { agentId: string }>();

  const onSubmit = (data: PaymentPolicy & { agentId: string }) => {
    const { agentId, ...policy } = data;
    setPolicy(agentId, policy);
    setIsModalOpen(false);
    reset();
  };

  const handleEdit = (agentId: string, policy: PaymentPolicy) => {
    setEditingAgent(agentId);
    reset({ agentId, ...policy });
    setIsModalOpen(true);
  };

  return (
    <div className="p-8">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h2 className="text-3xl font-bold text-gray-900 mb-2">Payment Policies</h2>
          <p className="text-gray-600">Configure payment policies for your agents</p>
        </div>
        <button
          onClick={() => {
            setEditingAgent(null);
            reset({
              maxAmount: '0.5',
              dailyLimit: '2.0',
              weeklyLimit: '10.0',
              requireHumanApproval: '1.0',
              allowedRecipients: [],
              allowedTokens: ['0x0000000000000000000000000000000000000000'],
              allowedMethods: ['0x00000000'],
              allowedCategories: ['api', 'storage', 'compute'],
              blockedCategories: ['personal_transfer'],
              expiresAt: Date.now() + 7 * 24 * 60 * 60 * 1000,
            });
            setIsModalOpen(true);
          }}
          className="btn btn-primary flex items-center gap-2"
        >
          <Plus size={20} />
          Create Policy
        </button>
      </div>

      {/* Policies List */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {Array.from(policies.entries()).map(([agentId, policy]) => (
          <div key={agentId} className="card p-6">
            <div className="flex items-start justify-between mb-4">
              <div className="p-3 bg-primary-100 rounded-lg">
                <ShieldCheck size={24} className="text-primary-600" />
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => handleEdit(agentId, policy)}
                  className="p-2 text-gray-400 hover:text-gray-600"
                >
                  <Edit size={16} />
                </button>
                <button className="p-2 text-gray-400 hover:text-red-600">
                  <Trash2 size={16} />
                </button>
              </div>
            </div>
            
            <h3 className="text-lg font-semibold text-gray-900 mb-2">{agentId}</h3>
            
            <div className="space-y-3">
              <div className="flex justify-between text-sm">
                <span className="text-gray-600">Max Amount</span>
                <span className="font-medium">{policy.maxAmount} ETH</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-gray-600">Daily Limit</span>
                <span className="font-medium">{policy.dailyLimit} ETH</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-gray-600">Approval Threshold</span>
                <span className="font-medium">{policy.requireHumanApproval} ETH</span>
              </div>
              <div className="text-sm">
                <span className="text-gray-600">Allowed Categories:</span>
                <div className="flex flex-wrap gap-1 mt-1">
                  {policy.allowedCategories.map(cat => (
                    <span key={cat} className="px-2 py-0.5 bg-gray-100 text-gray-700 text-xs rounded-full">
                      {cat}
                    </span>
                  ))}
                </div>
              </div>
              <div className="text-sm text-gray-500">
                Expires: {new Date(policy.expiresAt).toLocaleDateString()}
              </div>
            </div>
          </div>
        ))}
        
        {policies.size === 0 && (
          <div className="col-span-full text-center py-12">
            <p className="text-gray-500">No policies configured yet</p>
          </div>
        )}
      </div>

      {/* Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl p-6 w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <h3 className="text-xl font-bold text-gray-900 mb-6">
              {editingAgent ? 'Edit Policy' : 'Create Policy'}
            </h3>
            
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              <div>
                <label className="label">Agent ID</label>
                <input
                  {...register('agentId', { required: true })}
                  type="text"
                  className="input"
                  placeholder="e.g., agent-1"
                />
                {errors.agentId && <p className="text-red-500 text-sm">Agent ID is required</p>}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="label">Max Amount (ETH)</label>
                  <input
                    {...register('maxAmount', { required: true })}
                    type="number"
                    step="0.01"
                    className="input"
                  />
                </div>
                <div>
                  <label className="label">Daily Limit (ETH)</label>
                  <input
                    {...register('dailyLimit', { required: true })}
                    type="number"
                    step="0.01"
                    className="input"
                  />
                </div>
                <div>
                  <label className="label">Weekly Limit (ETH)</label>
                  <input
                    {...register('weeklyLimit', { required: true })}
                    type="number"
                    step="0.01"
                    className="input"
                  />
                </div>
              </div>

              <div>
                <label className="label">Human Approval Threshold (ETH)</label>
                <input
                  {...register('requireHumanApproval', { required: true })}
                  type="number"
                  step="0.01"
                  className="input"
                />
              </div>

              <div>
                <label className="label">Allowed Categories (comma separated)</label>
                <input
                  {...register('allowedCategories', { 
                    required: true,
                    setValueAs: (v) => v.split(',').map(s => s.trim())
                  })}
                  type="text"
                  className="input"
                  placeholder="api, storage, compute"
                />
              </div>

              <div>
                <label className="label">Blocked Categories (comma separated)</label>
                <input
                  {...register('blockedCategories', { 
                    required: true,
                    setValueAs: (v) => v.split(',').map(s => s.trim())
                  })}
                  type="text"
                  className="input"
                  placeholder="personal_transfer"
                />
              </div>

              <div className="flex gap-4 justify-end pt-4">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="btn btn-secondary"
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  {editingAgent ? 'Update' : 'Create'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
