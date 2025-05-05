import React, { useEffect, useState } from "react";
import { Button } from "@headlessui/react";
import CreateUserNewModal from "./CreateNewUserModal";
import { createNewUser } from "./apis/post";
import ChangePasswordModal from "./ChangePasswordModal";
//import toast, { Toaster } from "react-hot-toast";
import { toast } from "react-toastify";
import { ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import { allUsers } from "./apis/get";
import { changePassword } from "./apis/post";
import { Link, useNavigate } from "react-router-dom";
import { FaTrash } from "react-icons/fa";
//import { TrashIcon } from "@heroicons/react/24/outline";
import DeleteUserModal from "./DeleteUserModal";
import { deleteUserAPI } from "./apis/delete"; // Assuming you have a deleteUserAPI function
import deleteUserIcon from "../images/deleteUserIcon.svg"; // Assuming you have a delete user icon
import { encryptData, decryptData } from "../utilities/cryptoUtils";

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
  const navigate = useNavigate();

  const [deleteUser, setDeleteUser] = useState<User | any>(null);
  const handleOpenModal = (user: User) => {
    setSelectedUser(user);
    setShowModal(true);
  };
  const handleGetAllUsers = async () => {
    try {
      const response = await allUsers();
      const usersData = response.data.map((user: any) => ({
        id: user.userId,
        email: user.email,
        role: user.role,
      }));
      setUsers(usersData);
      toast.success(response.message);
    } catch (error: any) {
      console.error("Error fetching users:", error);
      toast.error(error?.response?.data?.message || "something went wrong");
    }
  };
  useEffect(() => {
    handleGetAllUsers();
  }, []);
  const handleChangePassword = async () => {
    const encrypted = localStorage.getItem("user");
    const decryptedUser = encrypted ? decryptData(encrypted) : null;
    const userId = decryptedUser?.userId || "NA";
    const changePasswordData = {
      email: selectedUser?.email,
      password: newPassword,
      userId: userId,
    };
    // Implement actual password change logic here
    try {
      const response = await changePassword(changePasswordData);
      toast.success(response.message);
    } catch (error: any) {
      console.error("Error changing password:", error);
      toast.error(error?.response?.data?.message || "something went wrong");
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
      toast.error(error?.response?.data?.message || "something went wrong");
      console.error("Error creating user:", error);
    }
  };
  const handleDeleteUser = async () => {
    if (!deleteUser) return;
    console.log("Deleting user:", deleteUser);
    try {
      // Replace this with actual API logic if needed

      const response = await deleteUserAPI(deleteUser.id);
      setUsers((prev) => prev.filter((user) => user.id !== deleteUser.id));
      toast.success(response.message);
      //window.location.reload();
    } catch (error: any) {
      console.error("Error deleting user:", error);
      toast.error(error?.response?.data?.message || "something went wrong");
    } finally {
      setDeleteUser(null);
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
            onClick={() => {
              navigate("/dashboard");
            }}
            className="px-4 py-2 bg-red-100 text-gray-800 rounded-md hover:bg-red-400 transition"
          >
            Back To Dashboard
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
                  <div className="flex gap-2">
                    <button
                      onClick={() => handleOpenModal(user)}
                      className="bg-gray-100 text-gray-800 px-3 py-1 rounded-md hover:bg-gray-400 text-sm"
                    >
                      Change Password
                    </button>
                    {/* <button
                      
                      className="text-red-500 hover:text-red-700"
                      title="Delete user"
                    > */}
                    {/* <TrashIcon className="h-5 w-5" /> */}
                    <img
                      src={deleteUserIcon}
                      onClick={() => setDeleteUser(user)}
                      height={20}
                      width={20}
                    />
                    {/* </button> */}
                  </div>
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
        {deleteUser && (
          <DeleteUserModal
            userEmail={deleteUser.email}
            onConfirm={handleDeleteUser}
            onCancel={() => setDeleteUser(null)}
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
