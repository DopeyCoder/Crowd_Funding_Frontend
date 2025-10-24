import React, { useState, useEffect } from "react";
import toast, { Toaster } from "react-hot-toast";
import {
  useAccount,
  useReadContract,
  useWriteContract,
  useWaitForTransactionReceipt,
} from "wagmi";
import { CONTRACT_ADDRESS, CONTRACT_ABI } from "../config/contract";
import { parseEther } from "viem";

const CreateProjectPage = () => {
  const { isConnected } = useAccount();
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [goal, setGoal] = useState("");
  const [duration, setDuration] = useState("");
  const [clicked, setClicked] = useState(false);
  const [error, setError] = useState(null);

  const { data: projectCount, refetch: refetchCount } = useReadContract({
    address: CONTRACT_ADDRESS,
    abi: CONTRACT_ABI,
    functionName: "projectCount",
  });

  const { writeContract, data: txHash, error: writeError } = useWriteContract();

  const {
    isLoading: txPending,
    isError: txError,
    isSuccess: txSuccess, // added
    error: txErrorDetails,
  } = useWaitForTransactionReceipt({ hash: txHash });

  const handleCreate = async () => {
    if (!name || !description || !goal) return;
    await refetchCount();
    setError(null); // Reset error before starting new tx
    setClicked(true);

    try {
      writeContract({
        address: CONTRACT_ADDRESS,
        abi: CONTRACT_ABI,
        functionName: "createProject",
        args: [
          name,
          description,
          parseEther(goal),
          Number(duration) * 24 * 3600,
          projectCount ? Number(projectCount) + 1 : 1,
        ],
        gas: 8_000_000,
      });
    } catch (err) {
      setError("Transaction initiation failed. Please try again."); // Handle JS-level errors
      setClicked(false);
    }
  };

  // Listen for on-chain or wagmi-level errors
  useEffect(() => {
    if (writeError) {
      setError(extractErrorReason(writeError));
      setClicked(false);
    } else if (txError) {
      setError(extractErrorReason(txErrorDetails));
      setClicked(false);
    } else if (txSuccess) {
      // Reset everything on success
      setClicked(false);
      setError(null);
      setName("");
      setDescription("");
      setGoal("");
      setDuration("");
    }
  }, [writeError, txError, txErrorDetails, txSuccess]);

  function extractErrorReason(error) {
    if (!error?.message) return "Transaction failed";

    const msg = error.message;

    // Case 1: Wagmi/Viem "reason:" format
    const reasonMatch = msg.match(
      /reason:\s*(.*?)\s*(Contract Call:|Raw Call Arguments:|$)/i
    );
    if (reasonMatch && reasonMatch[1]) return reasonMatch[1].trim();

    // Case 2: "execution reverted with reason:" format
    const execMatch = msg.match(
      /execution reverted(?: with reason)?:\s*(.*?)\s*(Raw Call Arguments:|Details:|Version:|$)/i
    );
    if (execMatch && execMatch[1]) return execMatch[1].trim();

    const cancelMatch = msg.match(/User rejected the request/i);
    if (cancelMatch) return "Transaction rejected by user.";

    // Case 3: Simpler fallback for edge formats
    const generic = msg
      .split("reason:")
      .pop()
      ?.split("Contract Call:")[0]
      ?.trim();
    if (generic) return generic;

    return "Transaction failed"; // fallback
  }
  useEffect(() => {
    if (error) {
      toast.error(error);
    }
  }, [error]);

  if (!isConnected)
    return (
      <div className="flex justify-center items-center h-screen">
        <p className="text-lg text-gray-700">Please connect your wallet</p>
      </div>
    );

  return (
    <div className="min-h-screen bg-gray-100 flex justify-center items-start pt-10">
      <Toaster position="top-right" reverseOrder={false} />
      <div className="bg-white p-8 rounded-2xl shadow-md w-full max-w-md">
        <h2 className="text-2xl font-bold mb-6 text-gray-800 text-center">
          Create Project
        </h2>

        <input
          className="w-full mb-4 p-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
          placeholder="Project Name"
          value={name}
          onChange={(e) => setName(e.target.value)}
        />

        <textarea
          className="w-full mb-4 p-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
          placeholder="Description"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          rows={4}
        />

        <input
          className="w-full mb-4 p-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
          placeholder="Goal (ETH)"
          value={goal}
          onChange={(e) => setGoal(e.target.value)}
        />

        <input
          className="w-full mb-4 p-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
          placeholder="Duration (days)"
          value={duration}
          onChange={(e) => setDuration(e.target.value)}
        />

        <button
          onClick={handleCreate}
          disabled={clicked || txPending}
          className={`w-full py-3 rounded-lg text-white font-semibold ${
            clicked || txPending
              ? "bg-gray-400 cursor-not-allowed"
              : "bg-indigo-600 hover:bg-indigo-700 transition-colors"
          }`}
        >
          {clicked
            ? txPending
              ? "Waiting for Confirmation..."
              : "Transaction Submitted"
            : "Create Project"}
        </button>

        {/* Show error message */}
        {/* {error && (
          <p className="text-red-500 text-center mt-4 font-medium">{error}</p>
        )} */}

        {txSuccess && (
          <p className="mt-4 text-sm text-center text-green-600 break-words">
            Project created successfully!
          </p>
        )}
      </div>
    </div>
  );
};

export default CreateProjectPage;
