import React, { useState, useEffect, useRef } from "react";
import { Link, NavLink } from "react-router-dom";
import { Menu, X } from "lucide-react";


const Navbar = () => {
  const [isOpen, setIsOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);
  const [logout, setLogout] = useState(false);


  const toggleMenu = () => setIsOpen(!isOpen);

  // Function to close menu when clicking a link
  const closeMenu = () => setIsOpen(false);

  return (

    <nav className="bg-gray-800 text-white p-4">
      <div className="container mx-auto flex justify-between items-center">
        {/* Logo */}
        <Link to="/" className="text-xl font-bold text-blue-400">
         Stock Analysis With Macd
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
      </div>
      </div>
</nav>
  );
};

export default Navbar;
