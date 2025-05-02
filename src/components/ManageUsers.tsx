import React, { useEffect, useState } from "react";
import { Button } from "@headlessui/react";
import CreateUserNewModal from "./Dashboard/CreateNewUserModal";
import { createNewUser } from "./apis/createNewUser";
import ChangePasswordModal from "./ChangePasswordModal";
//import toast, { Toaster } from "react-hot-toast";
import { toast } from "react-toastify";
import { ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import { allUsers } from "./apis/allUsers";
import { changePassword } from "./apis/changePassword";
import { Link, useNavigate } from "react-router-dom";
interface User {
  id: number;
  email: string;
  role: string;
}

const dummyUsers: User[] = [
  { id: 1, email: "admin@example.com", role: "Admin" },
  { id: 2, email: "user1@example.com", role: "User" },
  { id: 3, email: "manager@example.com", role: "Manager" },
];

export default function ManageUsers() {
  const [users, setUsers] = useState<User[]>(dummyUsers);
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [newPassword, setNewPassword] = useState("");
  const [showModal, setShowModal] = useState(false);
  const [createUserModal, setCreateUserModal] = useState(false);
  const navigate = useNavigate()

  const handleOpenModal = (user: User) => {
    setSelectedUser(user);
    setShowModal(true);
  };
  const handleGetAllUsers = async () => {
    try {
      const response = await allUsers();
      const usersData = response.data.map((user: any) => ({
        id: user._id,
        email: user.email,
        role: user.role,
      }));
      setUsers(usersData);
      toast.success(response.message);
    } catch (error) {
      console.error("Error fetching users:", error);
      toast.error("Failed to change password.");
    }
  };
  useEffect(() => {
    handleGetAllUsers();
  }, []);
  const handleChangePassword = async () => {
    const userId = localStorage.getItem("userId");
    const changePasswordData = {
      email: selectedUser?.email,
      password: newPassword,
      userId: userId,
    };
    // Implement actual password change logic here
    try {
      const response = await changePassword(changePasswordData);
      toast.success(response.message);
    } catch (error) {
      console.error("Error changing password:", error);
      toast.error("Failed to change password.");
    }
    console.log(
      `Changing password for ${selectedUser?.email} to ${newPassword}`
    );
    setShowModal(false);
    setNewPassword("");
  };
  const handleCreateUser = async (user: {
    email: string;
    password: string;
    role: string;
  }) => {
    console.log("User Created:", user);
    const createUserData = {
      email: user.email,
      password: user.password,
      role: user.role,
    };
    try {
      const response = await createNewUser(createUserData);
      console.log("User created successfully:", response.data);
      toast.success(response.message);
      setCreateUserModal(false);
      handleGetAllUsers();
    } catch (error: any) {
      toast.error(error?.response?.data?.message|| "something went wrong")
      console.error("Error creating user:", error);
    }
  };
  return (
    <>
      <div className="p-8 max-w-4xl mx-auto">
        <div className="flex justify-between items-center mb-6">
          

          <CreateUserNewModal
            show={createUserModal}
            onClose={() => setCreateUserModal(false)}
            onCreate={handleCreateUser}
          />
        <Button
        onClick={() => {navigate("/dashboard")}}
        className="px-4 py-2 bg-red-100 text-gray-800 rounded-md hover:bg-red-400 transition"
        >Back To Dashboard
        </Button>
          <h2 className="text-2xl font-bold mb-6">👥 Manage Users</h2>
          <Button
            onClick={() => setCreateUserModal(true)}
            className="px-4 py-2 bg-gray-100 text-gray-800 rounded-md hover:bg-gray-400 transition"
          >
            Create New User
          </Button>
        </div>
        <table className="min-w-full bg-white border rounded">
          <thead>
            <tr className="bg-gray-100 text-left">
              <th className="py-2 px-4 border-b">Email</th>
              <th className="py-2 px-4 border-b">Role</th>
              <th className="py-2 px-4 border-b">Actions</th>
            </tr>
          </thead>
          <tbody>
            {users.map((user) => (
              <tr key={user.id} className="hover:bg-gray-50">
                <td className="py-2 px-4 border-b">{user.email}</td>
                <td className="py-2 px-4 border-b">{user.role}</td>
                <td className="py-2 px-4 border-b">
                  <button
                    onClick={() => handleOpenModal(user)}
                    className="bg-gray-100 text-gray-800 px-3 py-1 rounded-md hover:bg-gray-400 text-sm"
                  >
                    Change Password
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {showModal && selectedUser && (
          <ChangePasswordModal
            userEmail={selectedUser.email}
            newPassword={newPassword}
            setNewPassword={setNewPassword}
            onClose={() => setShowModal(false)}
            onChangePassword={handleChangePassword}
          />
        )}
      </div>
      {/* <Toaster position="top-right" reverseOrder={false} /> */}
      <ToastContainer
        position="top-right"
        autoClose={3000}
        hideProgressBar
        newestOnTop
        closeOnClick
        rtl={false}
        pauseOnFocusLoss={false}
        draggable={false}
        pauseOnHover
        style={{ zIndex: 9999, position: "fixed" }}
      />
    </>
  );
}
