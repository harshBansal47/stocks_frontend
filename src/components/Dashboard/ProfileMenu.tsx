import React, { useEffect, useRef, useState } from "react";
import { ChevronDown, LogOut, User2 } from "lucide-react";
import { useAuth } from "../features/AuthContext";
import { ProfileMenuProps } from "../interfaces";
import { redirect, useNavigate } from "react-router-dom";
import { encryptData, decryptData } from "../../utilities/cryptoUtils";
const ProfileMenu: React.FC<ProfileMenuProps> = ({ onLogout }) => {
  const {logout:context_logut,authorized} = useAuth()
  const navigate = useNavigate()
  const [isOpen, setIsOpen] = useState<boolean>(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const { user } = useAuth();
  const encrypted = localStorage.getItem("user");
  const decryptedUser = encrypted ? decryptData(encrypted) : null;
  const email = decryptedUser?.email || "NA";
  const role = decryptedUser?.role || "NA";
  const handlelogout = ()=>{
    context_logut()
    if(authorized==false){
      navigate("/login")
    }
  }
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const toggleMenu = () => setIsOpen((prev) => !prev);

  return (
    <div className="relative" ref={menuRef}>
      <button
        type="button"
        onClick={toggleMenu}
        className="inline-flex items-center px-2 py-1 rounded-md bg-gray-100 hover:bg-gray-200 transition"
      >
        <User2 className="w-5 h-5 text-gray-700 mr-1" />
        <ChevronDown className="w-4 h-4 text-gray-500" />
      </button>

      {isOpen && (
        <div className="absolute right-0 mt-2 w-60 bg-white border border-gray-200 rounded-md shadow-lg z-50">
          <div className="px-4 py-3 text-sm text-gray-700">
            <div>
              <strong>Email:</strong> {email || "NA"}
            </div>
            <div>
              <strong>Role:</strong> {role || "NA"}
            </div>
          </div>
          <hr className="my-1" />
          <button
            // onClick={onLogout}
            onClick={() => {
              handlelogout()
            }}
            className="w-full flex items-center text-left px-4 py-2 text-sm text-red-600 hover:bg-red-50 transition"
          >
            <LogOut className="w-4 h-4 mr-2" />
            Logout
          </button>
        </div>
      )}
    </div>
  );
};

export default ProfileMenu;
