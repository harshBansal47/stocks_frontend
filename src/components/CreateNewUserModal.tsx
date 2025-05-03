import React, { useState } from "react";
import { CreateNewUserModalProps } from "./interfaces";

const CreateUserNewModal: React.FC<CreateNewUserModalProps> = ({
  show,
  onClose,
  onCreate,
}) => {
  const [userEmail, setUserEmail] = useState("");
  const [userPassword, setUserPassword] = useState("");
  const [userRole, setUserRole] = useState("user");
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState({ email: "", password: "", role: "" });

  const validateEmail = (email: string) =>
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

  const validateForm = () => {
    const newErrors = {
      email: "",
      password: "",
      role: "",
    };

    if (!validateEmail(userEmail)) {
      newErrors.email = "Invalid email address.";
    }
    if (userPassword.length < 6) {
      newErrors.password = "Password must be at least 6 characters.";
    }
    if (!userRole) {
      newErrors.role = "Role is required.";
    }

    setErrors(newErrors);
    return !Object.values(newErrors).some(Boolean);
  };

  const handleSubmit = () => {
    if (!validateForm()) return;
    onCreate({
      email: userEmail.trim(),
      password: userPassword,
      role: userRole,
    });
    setUserEmail("");
    setUserPassword("");
    setUserRole("");
    onClose();
  };

  if (!show) return null;

  return (
    <div className="fixed inset-0 flex items-center justify-center bg-black bg-opacity-40 z-50">
      <div className="bg-white p-5 rounded-lg w-96 shadow-lg">
        <h2 className="text-md font-semibold mb-3">Create New User</h2>
        <div className="mb-3">
          <input
            type="email"
            value={userEmail}
            onChange={(e) => setUserEmail(e.target.value)}
            placeholder="Email"
            className="w-full border border-gray-300 rounded px-3 py-2 text-sm mb-1 focus:outline-none focus:ring focus:border-blue-400"
          />
          {errors.email && (
            <p className="text-red-500 text-xs m-0">{errors.email}</p>
          )}
        </div>

        <div className="mb-3 relative">
          <input
            type={showPassword ? "text" : "password"}
            value={userPassword}
            onChange={(e) => setUserPassword(e.target.value)}
            placeholder="Password"
            className="w-full border border-gray-300 rounded px-3 py-2 text-sm mb-1 pr-10 focus:outline-none focus:ring focus:border-blue-400"
          />
          <button
            type="button"
            onClick={() => setShowPassword(!showPassword)}
            className="absolute top-1/2 right-3 transform -translate-y-1/2 text-gray-500 text-lg"
          >
            {showPassword ? "🙈" : "👁️"}
          </button>
          {errors.password && (
            <p className="text-red-500 text-xs m-0">{errors.password}</p>
          )}
        </div>

        <div className="mb-3">
          <select
            value={userRole}
            onChange={(e) => setUserRole(e.target.value)}
            className="w-full border border-gray-300 rounded px-3 py-2 text-sm mb-1 focus:outline-none focus:ring focus:border-blue-400"
          >
            <option value="">Select Role</option>
            {/* <option value="admin">Admin</option> */}
            <option value="user" defaultValue={"user"}>
              User
            </option>
          </select>
          {errors.role && (
            <p className="text-red-500 text-xs m-0">{errors.role}</p>
          )}
        </div>

        <div className="flex justify-end space-x-2 mt-4">
          <button
            onClick={onClose}
            className="text-sm px-4 py-1.5 rounded bg-gray-200 hover:bg-gray-300"
          >
            Cancel
          </button>
          <button
            onClick={handleSubmit}
            className="text-sm px-4 py-1.5 rounded bg-blue-600 text-white hover:bg-blue-700"
          >
            Create
          </button>
        </div>
      </div>
    </div>
  );
};

export default CreateUserNewModal;
