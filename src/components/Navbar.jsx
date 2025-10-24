import React, { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { ConnectKitButton } from "connectkit";
import { useAccount, useReadContract } from "wagmi";
import { CONTRACT_ADDRESS, CONTRACT_ABI } from "../config/contract";
import { Menu, X } from "lucide-react"; // Icons

const Navbar = () => {
  const { address, isConnected } = useAccount();
  const [isAdmin, setIsAdmin] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const location = useLocation();

  // Read admin address from contract
  const { data: adminAddress } = useReadContract({
    address: CONTRACT_ADDRESS,
    abi: CONTRACT_ABI,
    functionName: "admin",
  });

  // Compare connected address with admin
  useEffect(() => {
    if (isConnected && adminAddress && address) {
      setIsAdmin(address.toLowerCase() === adminAddress.toLowerCase());
    } else {
      setIsAdmin(false);
    }
  }, [isConnected, address, adminAddress]);

  // Helper for active link styles
  const getLinkClass = (path) =>
    `block px-4 py-2 rounded font-medium transition-colors duration-300 ${
      location.pathname === path
        ? "text-white bg-indigo-500 hover:bg-indigo-400"
        : "text-gray-700 hover:text-indigo-500"
    }`;

  return (
    <nav className="backdrop-blur-md bg-white/70 sticky top-0 z-50 shadow-md border-b border-gray-200">
      <div className="max-w-7xl mx-auto flex items-center justify-between px-6 py-3">
        {/* Logo */}
        <Link
          to="/"
          className="text-2xl font-bold text-indigo-600 tracking-tight hover:text-indigo-700 transition-colors"
        >
          CrowdTank
        </Link>

        {/* Desktop Links */}
        <div className="hidden md:flex items-center space-x-8">
          <Link to="/dashboard" className={getLinkClass("/dashboard")}>
            Dashboard
          </Link>
          <Link
            to="/create-project"
            className={getLinkClass("/create-project")}
          >
            Create Project
          </Link>
          <Link to="/my-projects" className={getLinkClass("/my-projects")}>
            My Projects
          </Link>
          {isAdmin && (
            <Link to="/admin" className={getLinkClass("/admin")}>
              Admin
            </Link>
          )}
        </div>

        {/* Wallet (Desktop only) */}
        <div className="hidden md:flex items-center space-x-3">
          <ConnectKitButton />
        </div>

        {/* Mobile Menu Button */}
        <button
          className="md:hidden p-2 rounded hover:bg-gray-100 transition-colors"
          onClick={() => setMenuOpen(true)}
        >
          <Menu size={24} />
        </button>
      </div>

      <div
        className={`md:hidden fixed top-0 right-0 h-full w-64 bg-white shadow transform transition-transform duration-300 ease-in-out ${
          menuOpen ? "translate-x-0" : "translate-x-full"
        } z-50 flex flex-col`}
      >
        {/* Close Button */}
        <div className="flex justify-between items-center px-5 pt-5">
          <h2 className=" p-2 text-lg font-semibold text-indigo-600">Menu</h2>
          <button
            className="p-2 rounded hover:bg-gray-100"
            onClick={() => setMenuOpen(false)}
          >
            <X size={24} />
          </button>
        </div>
        <hr />
        {/* Links */}
        <div className="flex-1 px-4 py-5 space-y-2 bg-white">
          <Link
            to="/dashboard"
            className={getLinkClass("/dashboard")}
            onClick={() => setMenuOpen(false)}
          >
            Dashboard
          </Link>
          <Link
            to="/create-project"
            className={getLinkClass("/create-project")}
            onClick={() => setMenuOpen(false)}
          >
            Create Project
          </Link>
          <Link
            to="/my-projects"
            className={getLinkClass("/my-projects")}
            onClick={() => setMenuOpen(false)}
          >
            My Projects
          </Link>
          {isAdmin && (
            <Link
              to="/admin"
              className={getLinkClass("/admin")}
              onClick={() => setMenuOpen(false)}
            >
              Admin
            </Link>
          )}
          {/* Wallet Connect Button */}
          <div className="px-2 py-2 border-gray-200">
            <ConnectKitButton />
          </div>
        </div>
      </div>
    </nav>
  );
};

export default Navbar;
