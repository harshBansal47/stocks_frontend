import React, { useState, useEffect, useRef } from "react";
import { Link, NavLink } from "react-router-dom";
import { Menu, X } from "lucide-react";
import { IsNull, localStoreObjects } from "../utilities/util";

const Navbar = () => {
  const [isOpen, setIsOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);
  const [logout, setLogout] = useState(false);

  useEffect(() => {
    const _logged = localStorage.getItem(localStoreObjects.userId)
    if (IsNull(_logged)){
      setLogout(true)
    }
    const handleOutsideClick = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    if (isOpen) {
      document.addEventListener("mousedown", handleOutsideClick);
    } else {
      document.removeEventListener("mousedown", handleOutsideClick);
    }

    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, [isOpen]);

  const toggleMenu = () => setIsOpen(!isOpen);

  // Function to close menu when clicking a link
  const closeMenu = () => setIsOpen(false);

  return (

    <nav className="bg-gray-800 text-white p-4">
      <div className="container mx-auto flex justify-between items-center">
        {/* Logo */}
        <Link to="/" className="text-xl font-bold text-blue-400">
          HMG x Tournament
        </Link>

        {/* Mobile Menu Button */}
        <button
          onClick={toggleMenu}
          className="md:hidden text-white focus:outline-none"
        >
          {isOpen ? <X size={28} /> : <Menu size={28} />}
        </button>

        {/* Navigation Links */}
        <div className="hidden md:flex space-x-6">
        {/* <div className="space-x-6"> */}
          <NavLink
            to="/"
            className={({ isActive }) =>
              isActive
                ? "text-blue-400 border-b-2 border-blue-400"
                : "hover:text-blue-400"
            }
          >
            Home
          </NavLink>

          <NavLink
            to="/create-join-team"
            className={({ isActive }) =>
              isActive
                ? "text-blue-400 border-b-2 border-blue-400"
                : "hover:text-blue-400"
            }
          >
            Create Join Team
          </NavLink>
          <NavLink
            to="/tournament"
            className={({ isActive }) =>
              isActive
                ? "text-blue-400 border-b-2 border-blue-400"
                : "hover:text-blue-400"
            }
          >
            Tournaments
          </NavLink>
          
          <NavLink
            to="/register"
            className={({ isActive }) =>
              isActive
                ? "text-blue-400 border-b-2 border-blue-400"
                : "hover:text-blue-400"
            }
          >
            Register
          </NavLink>
          {logout && <NavLink
            to="/signup"
            className={({ isActive }) =>
              isActive
                ? "text-blue-400 border-b-2 border-blue-400"
                : "hover:text-blue-400"
            }
          >
            SignUp
          </NavLink>}
          {logout && <NavLink
            to="/login"
            className={({ isActive }) =>
              isActive
                ? "text-blue-400 border-b-2 border-blue-400"
                : "hover:text-blue-400"
            }
          >
            Login
          </NavLink>}

          {!logout && <NavLink
            to="#"
            className={({ isActive }) =>
              isActive
                ? "text-blue-400 border-b-2 border-blue-400"
                : "hover:text-blue-400"
            }
            onClick={() => {
              localStorage.removeItem(localStoreObjects.userId)
              localStorage.removeItem(localStoreObjects.bgmiProfile)
              localStorage.removeItem(localStoreObjects.profilePic)
              localStorage.removeItem(localStoreObjects.step)
              window.location.reload()
            }}
          >
            Logout
          </NavLink>}
          <NavLink
            to="/contact"
            className={({ isActive }) =>
              isActive
                ? "text-blue-400 border-b-2 border-blue-400"
                : "hover:text-blue-400"
            }
          >
            Contact
          </NavLink>
        </div>

        
      </div>
      {/* Mobile Menu */}
      {isOpen && (
        <div className="md:hidden mt-4 text-center">
          <NavLink
            to="/"
            className={({ isActive }) =>
              isActive
                ? "block text-blue-400 border-b-2 border-blue-400 py-2"
                : " block hover:text-blue-400 py-2"
            }
            onClick={closeMenu} 
          >
            Home
          </NavLink>

          <NavLink
            to="/create-join-team"
            className={({ isActive }) =>
              isActive
                ? "block text-blue-400 border-b-2 border-blue-400 py-2"
                : "block hover:text-blue-400 py-2"
            }
            onClick={closeMenu} 
          >
            Create Join Team
          </NavLink>
          <NavLink
            to="/tournament"
            className={({ isActive }) =>
              isActive
                ? "block text-blue-400 border-b-2 border-blue-400 py-2"
                : "block hover:text-blue-400 py-2"
            }
            onClick={closeMenu} 
          >
            Tournaments
          </NavLink>
          
          <NavLink
            to="/register"
            className={({ isActive }) =>
              isActive
                ? "block text-blue-400 border-b-2 border-blue-400 py-2"
                : "block hover:text-blue-400 py-2"
            }
            onClick={closeMenu} 
          >
            Register
          </NavLink>
          <NavLink
            to="/signup"
            className={({ isActive }) =>
              isActive
                ? "block text-blue-400 border-b-2 border-blue-400 py-2"
                : "block hover:text-blue-400 py-2"
            }
            onClick={closeMenu} 
          >
            SignUp
          </NavLink>
          <NavLink
            to="/login"
            className={({ isActive }) =>
              isActive
                ? "block text-blue-400 border-b-2 border-blue-400 py-2"
                : "block hover:text-blue-400 py-2"
            }
            onClick={closeMenu} 
          >
            Login
          </NavLink>
          <NavLink
            to="/contact"
            className={({ isActive }) =>
              isActive
                ? "block text-blue-400 border-b-2 border-blue-400 py-2"
                : "block hover:text-blue-400 py-2"
            }
            onClick={closeMenu} 
          >
            Contact
          </NavLink>
        </div>
      )}
    </nav>
  );
};

export default Navbar;
