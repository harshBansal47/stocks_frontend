import React from 'react';
import { Dialog } from '@headlessui/react';
import { X } from 'lucide-react';
import zerodhaimage from '../images/zerodha.png';
import growimage from '../images/groww.jpg';
import dhanimage from '../images/dhan.jpg';
import mstockimage from '../images/mstock.png';

interface AddTokenModalProps {
  isOpen: boolean;
  onClose: () => void;
  isAdmin: boolean;
  formData: {
    operationalToken: string;
    brokerName: string;
    tokenValue: string;
    targetUserId: string;
    clientId?: string; // ✅ New field for Dhan
  };
  handleChange: (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
  ) => void;
  submitToken: (tokenType: 'operational' | 'broker') => void;
}

const brokerOptions = [
  {
    value: 'zerodha',
    name: 'Zerodha',
    icon: zerodhaimage,
  },
  {
    value: 'dhan',
    name: 'Dhan',
    icon: dhanimage,
  },
  {
    value: 'mstock',
    name: 'Mstock',
    icon: mstockimage,
  },
  {
    value: 'groww',
    name: 'Groww',
    icon: growimage,
  },
];

const AddTokenModal: React.FC<AddTokenModalProps> = ({
  isOpen,
  onClose,
  isAdmin,
  formData,
  handleChange,
  submitToken,
}) => {
  return (
    <Dialog open={isOpen} onClose={onClose} className="fixed z-50 inset-0 overflow-y-auto">
      <div className="flex items-center justify-center min-h-screen px-4">
        <Dialog.Panel className="bg-white w-full max-w-xl rounded-xl shadow-xl p-4 space-y-5 relative">
          <button
            onClick={onClose}
            className="absolute top-3 right-3 text-gray-500 hover:text-gray-700"
          >
            <X className="w-5 h-5" />
          </button>

          <Dialog.Title className="text-xl font-semibold">Add Token</Dialog.Title>

          {/* Operational Token Section for Admins */}
          {isAdmin && (
            <div className="space-y-2 border-b pb-4">
              <h3 className="text-md font-medium">Operational Token</h3>
              <textarea
                name="operationalToken"
                className="w-full p-2 border rounded text-sm"
                placeholder="Enter Operational Token"
                value={formData.operationalToken}
                onChange={handleChange}
                rows={3}
              />
              <div className="flex justify-end">
                <button
                  onClick={() => submitToken('operational')}
                  className="px-4 py-1.5 bg-gray-200 text-gray-800 rounded hover:bg-gray-300 text-sm"
                >
                  Submit Operational Token
                </button>
              </div>
            </div>
          )}

          {/* Trade Token Section */}
          <div className="space-y-2">
            <h3 className="text-md font-medium">Trade Token</h3>

            <div className="grid grid-cols-4 gap-3">
              {brokerOptions.map((broker) => (
                <div
                  key={broker.value}
                  className={`cursor-pointer border rounded-lg p-2 flex flex-col items-center text-center shadow-sm transition-all duration-200 hover:shadow-md text-sm ${
                    formData.brokerName === broker.value
                      ? 'border-blue-500 ring-2 ring-blue-300'
                      : 'border-gray-300'
                  }`}
                  onClick={() =>
                    handleChange({
                      target: { name: 'brokerName', value: broker.value },
                    } as any)
                  }
                >
                  <img src={broker.icon} alt={broker.name} className="w-8 h-8 mb-1" />
                  <div className="font-medium text-xs">{broker.name}</div>
                </div>
              ))}
            </div>

            <textarea
              name="tokenValue"
              className="w-full p-2 border rounded mt-2 text-sm"
              placeholder="Enter Trade Token"
              value={formData.tokenValue}
              onChange={handleChange}
              rows={3}
            />

            {/* ✅ Client ID for Dhan only */}
            {formData.brokerName === 'dhan' && (
              <input
                type="text"
                name="clientId"
                placeholder="Enter Dhan Client ID"
                value={formData.clientId || ''}
                onChange={handleChange}
                className="w-full p-2 border rounded mt-2 text-sm"
              />
            )}

            <div className="flex justify-end mt-3">
              <button
                onClick={() => submitToken('broker')}
                className="px-4 py-1.5 bg-gray-200 text-gray-800 rounded hover:bg-gray-300 text-sm"
              >
                Submit Trade Token
              </button>
            </div>
          </div>
        </Dialog.Panel>
      </div>
    </Dialog>
  );
};

export default AddTokenModal;
