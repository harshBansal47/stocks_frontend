import React, { useState, useEffect } from "react";

interface ChangePasswordModalProps {
  userEmail: string;
  newPassword: string;
  setNewPassword: (password: string) => void;
  onClose: () => void;
  onChangePassword: () => void;
}

const ChangePasswordModal: React.FC<ChangePasswordModalProps> = ({
  userEmail,
  newPassword,
  setNewPassword,
  onClose,
  onChangePassword,
}) => {
  const [showPassword, setShowPassword] = useState(false);
  const [showError, setShowError] = useState(false);

  useEffect(() => {
    if (newPassword.length > 0 && newPassword.length < 6) {
      setShowError(true);
    } else {
      setShowError(false);
    }
  }, [newPassword]);

  return (
    <div className="fixed inset-0 bg-black bg-opacity-30 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-lg p-6 w-full max-w-sm">
        <h3 className="text-lg font-semibold mb-4">Change Password for</h3>
        <p className="mb-2 text-sm text-gray-700">{userEmail}</p>

        <div className="relative mb-1">
          <input
            type={showPassword ? "text" : "password"}
            placeholder="New Password"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            className={`w-full border px-3 py-2 rounded pr-10 ${
              showError ? "border-red-500" : ""
            }`}
          />
          <button
            type="button"
            className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-500"
            onClick={() => setShowPassword(!showPassword)}
          >
            {showPassword ? "🙈" : "👁️"}
          </button>
        </div>

        {showError && (
          <p className="text-sm text-red-500 mb-2">
            Password must be at least 6 characters.
          </p>
        )}

        <div className="flex justify-end gap-2 mt-2">
          <button
            onClick={onClose}
            className="bg-gray-300 text-gray-700 px-4 py-2 rounded hover:bg-gray-400"
          >
            Cancel
          </button>
          <button
            onClick={onChangePassword}
            className="bg-green-600 text-white px-4 py-2 rounded hover:bg-green-700"
            disabled={newPassword.length < 6}
          >
            Update
          </button>
        </div>
      </div>
    </div>
  );
};

export default ChangePasswordModal;
