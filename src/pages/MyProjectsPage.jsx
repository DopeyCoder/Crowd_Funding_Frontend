import React, { useEffect, useState } from "react";
import toast, { Toaster } from "react-hot-toast";
import {
  useAccount,
  useReadContract,
  useWriteContract,
  useWaitForTransactionReceipt,
} from "wagmi";
import { CONTRACT_ADDRESS, CONTRACT_ABI } from "../config/contract";
import { formatEther } from "viem";

const CreatedProjectsPage = () => {
  const { address, isConnected } = useAccount();
  const [projectId, setProjectId] = useState("");
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [withdrawingId, setWithdrawingId] = useState(null);
  const [markingId, setMarkingId] = useState(null);
  const [error, setError] = useState(null);

  // Read total project count
  const { data: projectCount, refetch: refetchCount } = useReadContract({
    address: CONTRACT_ADDRESS,
    abi: CONTRACT_ABI,
    functionName: "projectCount",
  });

  const { refetch: refetchState } = useReadContract({
    address: CONTRACT_ADDRESS,
    abi: CONTRACT_ABI,
    functionName: "isMarkedFailed",
    args: [Number(projectId)],
    enabled: false,
  });

  // Read a single project by ID
  const { refetch: refetchProject } = useReadContract({
    address: CONTRACT_ADDRESS,
    abi: CONTRACT_ABI,
    functionName: "projects",
    args: [Number(projectId)],
    enabled: false,
  });

  // Withdraw contract function
  const { writeContract, data: txHash, error: writeError } = useWriteContract();

  // Track transaction status
  const {
    isLoading: txPending,
    isError: txError,
    isSuccess: txSuccess,
    error: txErrorDetails,
  } = useWaitForTransactionReceipt({ hash: txHash });

  // Fetch only user-created projects
  useEffect(() => {
    const fetchProjects = async () => {
      if (!projectCount || !address) {
        setLoading(false);
        return;
      }
      setLoading(true);

      try {
        const { data: countData } = await refetchCount();
        const count = Number(countData);
        const ownedProjects = [];

        for (let i = 1; i <= count; i++) {
          setProjectId(i.toString());
          const { data: state } = await refetchState();
          const { data: data } = await refetchProject();
          if (
            data &&
            data[0] != "0x0000000000000000000000000000000000000000" &&
            data[0].toLowerCase() === address.toLowerCase()
          ) {
            console.log(data);
            ownedProjects.push({
              id: i,
              owner: data[0],
              name: data[1],
              description: data[2],
              fundingGoal: data[3],
              deadline: data[4],
              amountRaised: data[5],
              funded: data[6],
              state: state,
            });
          }
        }

        setProjects(ownedProjects);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };

    fetchProjects();
  }, [projectCount, address, refetchCount, refetchProject]);
  useEffect(() => {
    if (error) {
      toast.error(error);
    }
  }, [error]);

  // Withdraw funds
  const handleWithdraw = async (projectId) => {
    setError(null);
    setWithdrawingId(projectId);

    try {
      writeContract({
        address: CONTRACT_ADDRESS,
        abi: CONTRACT_ABI,
        functionName: "adminWithdrawFunds",
        args: [Number(projectId)],
        gas: 8_000_000,
      });
    } catch (err) {
      setError(extractErrorReason(err));
      setWithdrawingId(null);
    }
  };

  const handleMarkFailed = (id) => {
    setError(null);
    setMarkingId(id);
    try {
      writeContract({
        address: CONTRACT_ADDRESS,
        abi: CONTRACT_ABI,
        functionName: "markFailedProject",
        args: [id],
        gas: 8_000_000,
      });
    } catch (err) {
      setError(extractErrorReason(err));
      setMarkingId(null);
    }
  };

  // Handle errors
  useEffect(() => {
    if (writeError) {
      setError(extractErrorReason(writeError));
      setWithdrawingId(null);
    } else if (txError) {
      setError(extractErrorReason(txErrorDetails));
      setWithdrawingId(null);
    }
  }, [writeError, txError, txErrorDetails]);

  // Helper: Extract only the main reason
  function extractErrorReason(error) {
    if (!error?.message) return "Transaction failed";

    const msg = error.message;

    const reasonMatch = msg.match(
      /reason:\s*(.*?)\s*(Contract Call:|Raw Call Arguments:|$)/i
    );
    if (reasonMatch && reasonMatch[1]) return reasonMatch[1].trim();

    const execMatch = msg.match(
      /execution reverted(?: with reason)?:\s*(.*?)\s*(Raw Call Arguments:|Details:|Version:|$)/i
    );
    if (execMatch && execMatch[1]) return execMatch[1].trim();

    const cancelMatch = msg.match(/User rejected the request/i);
    if (cancelMatch) return "Transaction rejected by user.";

    const generic = msg
      .split("reason:")
      .pop()
      ?.split("Contract Call:")[0]
      ?.trim();
    if (generic) return generic;

    return "Transaction failed";
  }

  // UI
  if (!isConnected)
    return (
      <div className="flex justify-center items-center h-screen bg-gray-100 text-gray-700 text-lg">
        Please connect your wallet
      </div>
    );

  if (loading)
    return (
      <div className="flex justify-center items-center h-screen text-gray-600">
        Loading your projects...
      </div>
    );

  return (
    <div className="min-h-screen bg-gray-100 p-6">
      <Toaster position="top-right" reverseOrder={false} />

      <div className="max-w-5xl mx-auto">
        <h3 className="text-2xl font-semibold mb-6 text-gray-800 text-center">
          My Created Projects
        </h3>

        {projects.length === 0 ? (
          <p className="text-gray-600 text-center">
            You haven't created any projects yet.
          </p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {projects.map((p) => (
              <div
                key={p.id}
                className="bg-white p-5 rounded-2xl shadow-md hover:shadow-lg transition-all"
              >
                <h4 className="text-xl font-bold text-blue-600 mb-2">
                  {p.name}
                </h4>
                <p className="text-gray-600 mb-3 h-20 max-h-20 overflow-y-auto">
                  {p.description}
                </p>

                <p className="text-gray-700 mb-1">
                  <strong>Goal:</strong> {formatEther(p.fundingGoal)} ETH
                </p>
                <p className="text-gray-700 mb-1">
                  <strong>Raised:</strong> {formatEther(p.amountRaised)} ETH
                </p>
                <p className="text-gray-700 mb-1">
                  <strong>Funded Status:</strong> {p.funded ? "Yes" : "No"}
                </p>
                <p className="text-gray-700 mb-3">
                  <strong>Status:</strong> {!p.state ? "Active" : "Failed"}
                </p>
                <div className="space-y-2">
                  <button
                    onClick={() => handleWithdraw(p.id)}
                    disabled={withdrawingId === p.id || txPending}
                    className={`w-full py-2 rounded-lg font-semibold transition ${
                      withdrawingId === p.id || txPending
                        ? "bg-gray-300 cursor-not-allowed text-gray-500"
                        : "bg-blue-500 hover:bg-blue-600 text-white"
                    }`}
                  >
                    {withdrawingId === p.id && txPending
                      ? "Withdrawing..."
                      : "Withdraw Funds"}
                  </button>
                  <button
                    onClick={() => handleMarkFailed(p.id)}
                    disabled={markingId == p.id || txPending}
                    className={`w-full py-2 rounded-lg font-semibold transition ${
                      markingId === p.id || txPending
                        ? "bg-gray-300 cursor-not-allowed text-gray-500"
                        : "bg-red-500 hover:bg-red-600 text-white"
                    }`}
                  >
                    {markingId === p.id && txPending
                      ? "Marking..."
                      : "Mark Failed"}
                  </button>

                  {txHash && (withdrawingId == p.id || markingId == p.id) && (
                    <p className="text-sm text-green-600 mt-3 break-words">
                      Transaction Sent: {txHash}
                    </p>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* {error && (
          <p className="text-red-500 text-center mt-6 font-medium">{error}</p>
        )} */}
      </div>
    </div>
  );
};

export default CreatedProjectsPage;
