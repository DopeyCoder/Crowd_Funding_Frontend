// src/components/ProtectedRoute.jsx
import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAccount, useReadContract } from "wagmi";
import { CONTRACT_ADDRESS, CONTRACT_ABI } from "../config/contract";

const ProtectedRoute = ({ children }) => {
  const { address, isConnected } = useAccount();
  const navigate = useNavigate();

  const { data: adminAddress } = useReadContract({
    address: CONTRACT_ADDRESS,
    abi: CONTRACT_ABI,
    functionName: "admin",
  });

  useEffect(() => {
    // if (!isConnected) {
    //   navigate("/");
    //   return;
    // }

    if (adminAddress && address?.toLowerCase() !== adminAddress.toLowerCase()) {
      navigate("/dashboard");
    }
  }, [address, isConnected, adminAddress, navigate]);

  return children;
};

export default ProtectedRoute;
