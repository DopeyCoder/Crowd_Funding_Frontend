import React, { useEffect, useState } from "react";
import {
  useAccount,
  useReadContract,
  useWriteContract,
  useWaitForTransactionReceipt,
} from "wagmi";
import { CONTRACT_ADDRESS, CONTRACT_ABI } from "../config/contract";

const AdminPage = () => {
  const { isConnected } = useAccount();
  const [loading, setLoading] = useState(true);
  const [projectId, setProjectId] = useState("");
  const [failedProjects, setFailedProjects] = useState([]);
  const [validUser, setValidUser] = useState("");
  const [removedUser, setRemovedUser] = useState("");

  const { data: failedCount, refetch: refetchFailedCount } = useReadContract({
    address: CONTRACT_ADDRESS,
    abi: CONTRACT_ABI,
    functionName: "failedProjectsCount",
  });
  const { refetch: refetchCount } = useReadContract({
    address: CONTRACT_ADDRESS,
    abi: CONTRACT_ABI,
    functionName: "projectCount",
  });

  const { refetch: refetchIsMarkedFailed } = useReadContract({
    address: CONTRACT_ADDRESS,
    abi: CONTRACT_ABI,
    functionName: "isMarkedFailed",
    args: [Number(projectId)],
    enabled: false, // disable auto fetching
  });

  const { refetch: refetchProject } = useReadContract({
    address: CONTRACT_ADDRESS,
    abi: CONTRACT_ABI,
    functionName: "projects",
    args: [Number(projectId)],
    enabled: false,
  });

  const { writeContract, data: txHash } = useWriteContract();
  const { isLoading: txPending } = useWaitForTransactionReceipt({
    hash: txHash,
  });

  useEffect(() => {
    if (!failedCount) {
      setLoading(false);
      return;
    }
    setLoading(true);
    const fetchFailedProjects = async () => {
      await refetchFailedCount();
      const { data: countData } = await refetchCount();
      const count = Number(countData);

      const failed = [];
      for (let i = 0; i <= count; i++) {
        setProjectId(i.toString());
        const { data: projectState } = await refetchIsMarkedFailed();
        if (projectState !== true) continue;
        const { data } = await refetchProject();
        console.log(data);
        if (data && projectState) {
          failed.push({
            id: i,
            owner: data[0],
            name: data[1],
            description: data[2],
            fundingGoal: data[3],
            deadline: data[4],
            amountRaised: data[5],
            completed: data[6],
          });
        }
      }
      setFailedProjects(failed);
      setLoading(false);
    };
    fetchFailedProjects();
  }, [failedCount, refetchProject]);

  const handleSetValidUser = () => {
    if (!validUser) return;
    writeContract({
      address: CONTRACT_ADDRESS,
      abi: CONTRACT_ABI,
      functionName: "setValidCreator",
      args: [validUser],
    });
  };

  const handleRemoveValidUser = () => {
    if (!removedUser) return;
    writeContract({
      address: CONTRACT_ADDRESS,
      abi: CONTRACT_ABI,
      functionName: "removeValidCreator",
      args: [removedUser],
    });
  };

  if (!isConnected)
    return (
      <div className="flex justify-center items-center h-screen bg-gray-100 text-gray-700 text-lg">
        Please connect your wallet
      </div>
    );

  return (
    <div className="min-h-screen bg-gray-100 text-gray-800 flex justify-center px-4 py-10">
      <div className="bg-white shadow-lg rounded-2xl w-full max-w-3xl border border-gray-200 p-8">
        <h2 className="text-2xl font-bold text-center text-blue-600 mb-6">
          Admin Dashboard
        </h2>

        {/* VALID CREATOR MANAGEMENT */}
        <div className="grid md:grid-cols-2 gap-6 mb-10">
          <div className="bg-gray-50 p-5 rounded-lg border border-gray-200">
            <h3 className="text-lg font-semibold mb-3 text-gray-700">
              Add Valid Creator
            </h3>
            <input
              placeholder="Creator Address"
              value={validUser}
              onChange={(e) => setValidUser(e.target.value)}
              className="w-full px-4 py-2 rounded-lg bg-white border border-gray-300 text-gray-700 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-400 mb-3"
            />
            <button
              onClick={handleSetValidUser}
              disabled={txPending}
              className={`w-full py-2 rounded-lg font-semibold transition ${
                txPending
                  ? "bg-gray-300 text-gray-500 cursor-not-allowed"
                  : "bg-blue-500 hover:bg-blue-600 text-white"
              }`}
            >
              {txPending ? "Processing..." : "Set as Valid Creator"}
            </button>
          </div>

          <div className="bg-gray-50 p-5 rounded-lg border border-gray-200">
            <h3 className="text-lg font-semibold mb-3 text-gray-700">
              Remove Valid Creator
            </h3>
            <input
              placeholder="Creator Address"
              value={removedUser}
              onChange={(e) => setRemovedUser(e.target.value)}
              className="w-full px-4 py-2 rounded-lg bg-white border border-gray-300 text-gray-700 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-400 mb-3"
            />
            <button
              onClick={handleRemoveValidUser}
              disabled={txPending}
              className={`w-full py-2 rounded-lg font-semibold transition ${
                txPending
                  ? "bg-gray-300 text-gray-500 cursor-not-allowed"
                  : "bg-red-500 hover:bg-red-600 text-white"
              }`}
            >
              {txPending ? "Processing..." : "Remove Valid Creator"}
            </button>
          </div>
        </div>

        {/* FAILED PROJECTS SECTION */}
        <div className="bg-gray-50 p-6 rounded-lg border border-gray-200">
          <h3 className="text-xl font-semibold text-blue-600 mb-4">
            Failed Projects
          </h3>
          {loading ? (
            <p className="text-gray-600">Loading your projects...</p>
          ) : failedProjects.length === 0 ? (
            <p className="text-gray-600">No failed projects found.</p>
          ) : (
            <div className="space-y-5">
              {failedProjects.map((p, idx) => (
                <div
                  key={idx}
                  className="p-4 bg-white rounded-lg border border-gray-300 shadow-sm"
                >
                  <h4 className="text-lg font-bold text-gray-800">{p.owner}</h4>
                  <h4 className="text-lg font-bold text-gray-800">{p.name}</h4>
                  <p className="text-gray-600 mb-3 h-20 max-h-20 overflow-y-auto">
                    {p.description}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>

        {txHash && (
          <p className="mt-6 text-sm text-center text-green-600 break-words">
            Transaction Sent: {txHash}
          </p>
        )}
      </div>
    </div>
  );
};

export default AdminPage;
