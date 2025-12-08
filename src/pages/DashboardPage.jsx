import React, { useEffect, useState } from "react";
import toast, { Toaster } from "react-hot-toast";
import {
  useAccount,
  useReadContract,
  useWriteContract,
  useWaitForTransactionReceipt,
} from "wagmi";
import { CONTRACT_ADDRESS, CONTRACT_ABI } from "../config/contract";
import { formatEther, parseEther } from "viem";

const DashboardPage = () => {
  const { address, isConnected } = useAccount();
  const [loading, setLoading] = useState(true);
  const [projectId, setProjectId] = useState("");
  const [projectNo, setProjectNo] = useState(0);
  const [fundedno, setFundedNo] = useState(0);
  const [failedno, setFailedNo] = useState(0);
  const [projects, setProjects] = useState([]);
  const [showFundModal, setShowFundModal] = useState(false);
  const [selectedProject, setSelectedProject] = useState(null);
  const [fundAmount, setFundAmount] = useState("");
  const [error, setError] = useState(null);
  const [withdrawingId, setWithdrawingId] = useState(null);
  const [markingId, setMarkingId] = useState(null);
  const [clicked, setClicked] = useState(false);

  // Contract Read Hooks
  const { data: projectCount, refetch: refetchCount } = useReadContract({
    address: CONTRACT_ADDRESS,
    abi: CONTRACT_ABI,
    functionName: "projectCount",
  });
  const { data: fundedCount, refetch: refetchFundedCount } = useReadContract({
    address: CONTRACT_ADDRESS,
    abi: CONTRACT_ABI,
    functionName: "fundedProjectsCount",
  });
  const { data: failedCount, refetch: refetchFailedCount } = useReadContract({
    address: CONTRACT_ADDRESS,
    abi: CONTRACT_ABI,
    functionName: "failedProjectsCount",
  });
  const { data: percentageFund, refetch: refetchPercentage } = useReadContract({
    address: CONTRACT_ADDRESS,
    abi: CONTRACT_ABI,
    functionName: "percentageFundRasied",
    args: [Number(projectId)],
  });

  const { refetch: refetchState } = useReadContract({
    address: CONTRACT_ADDRESS,
    abi: CONTRACT_ABI,
    functionName: "isMarkedFailed",
    args: [Number(projectId)],
    enabled: false,
  });

  const { refetch: refetchProject } = useReadContract({
    address: CONTRACT_ADDRESS,
    abi: CONTRACT_ABI,
    functionName: "projects",
    args: [Number(projectId)],
    enabled: false,
  });

  // Contract Write Hooks
  const { writeContract, data: txHash, error: writeError } = useWriteContract();
  const {
    isLoading: txPending,
    isError: txError,
    isSuccess: txSuccess,
    error: txErrorDetails,
  } = useWaitForTransactionReceipt({
    hash: txHash,
  });

  // Fetch all projects
  useEffect(() => {
    if (!projectCount) {
      setLoading(false);
      return;
    }
    setLoading(true);
    const fetchProjects = async () => {
      const { data: countData } = await refetchCount();
      const Pcount = Number(countData);

      const allProjects = [];
      let count = 0;

      for (let i = 0; i <= Pcount; i++) {
        setProjectId(i.toString());
        const { data: state } = await refetchState();
        const { data: data } = await refetchProject();
        const { data: percentage } = await refetchPercentage();
        if (
          data &&
          data[0] != "0x0000000000000000000000000000000000000000" &&
          data[0].toLowerCase() !== address.toLowerCase()
        ) {
          count++;
          allProjects.push({
            id: i,
            owner: data[0],
            name: data[1],
            description: data[2],
            fundingGoal: data[3],
            deadline: data[4],
            amountRaised: data[5],
            funded: data[6],
            percentageFunded: percentage,
            state: state,
          });
        }
      }
      setProjectNo(count);
      const { data: fundedData } = await refetchFundedCount();
      setFundedNo(Number(fundedData));
      const { data: failedData } = await refetchFailedCount();
      setFailedNo(Number(failedData));

      setProjects(allProjects);
      setLoading(false);
    };
    fetchProjects();
  }, [
    projectCount,
    failedCount,
    fundedCount,
    refetchCount,
    refetchFailedCount,
    refetchFundedCount,
    refetchProject,
    address,
  ]);

  // Error Handling
  useEffect(() => {
    if (writeError) {
      setError(extractErrorReason(writeError));
      setClicked(false);
    } else if (txError) {
      setError(extractErrorReason(txErrorDetails));
      setClicked(false);
    }
  }, [writeError, txError, txErrorDetails]);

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

    return "Transaction failed";
  }

  useEffect(() => {
    if (error) {
      toast.error(error);
    }
  }, [error]);

  // Contract Calls
  const handleWithdraw = (id) => {
    setError(null);
    setWithdrawingId(id);
    try {
      writeContract({
        address: CONTRACT_ADDRESS,
        abi: CONTRACT_ABI,
        functionName: "withdrawFunds",
        args: [Number(id)],
        gas: 8_000_000,
      });
    } catch (err) {
      setWithdrawingId(null);
      setError(extractErrorReason(err));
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

  const handleFund = () => {
    if (!selectedProject || !fundAmount) return;
    setError(null);
    setClicked(true);
    writeContract({
      address: CONTRACT_ADDRESS,
      abi: CONTRACT_ABI,
      functionName: "fundProject",
      args: [Number(selectedProject.id)],
      value: parseEther(fundAmount),
      gas: 8_000_000,
    });
  };

  if (!isConnected)
    return (
      <div className="flex justify-center items-center h-screen">
        <p className="text-lg text-gray-700">Please connect your wallet</p>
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
      <div className="max-w-6xl m-6 mx-auto font-medium  text-white flex justify-between items-center gap-6 ">
        <div className="flex-1 text-center p-4 border rounded-lg  bg-indigo-500">
          No of Projects: {projectNo}
        </div>

        <div className="flex-1 text-center p-4 border rounded-lg bg-indigo-500">
          Funded Projects: {fundedno}
        </div>

        <div className="flex-1 text-center p-4 border rounded-lg bg-indigo-500">
          Failed Projects: {failedno}
        </div>
      </div>

      <div className="max-w-6xl mx-auto">
        <h3 className="text-2xl font-semibold mb-6 text-gray-800 text-center">
          All Projects
        </h3>

        {projects.length === 0 ? (
          <p className="text-gray-600 text-center">No Projects Listed</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {projects.map((p, idx) => (
              <div
                key={idx}
                className="bg-white p-5 rounded-2xl shadow-md hover:shadow-lg transition-all"
              >
                <h4 className="text-xl font-bold mb-2 text-gray-800">
                  {p.name}
                </h4>
                <p className="text-gray-600 mb-3 h-20 max-h-20 overflow-y-auto">
                  {p.description}
                </p>
                <p className="text-gray-700 text-sm mb-1">
                  <strong>Owner:</strong> {p.owner}
                </p>
                <p className="text-gray-700 mb-1">
                  <strong>Goal:</strong> {formatEther(p.fundingGoal)} ETH
                </p>
                <p className="text-gray-700 mb-1">
                  <strong>Raised:</strong> {formatEther(p.amountRaised)} ETH
                </p>
                {p.funded && (
                  <p className="text-gray-700 mb-1">
                    <strong>Funded:</strong> {p.funded ? "Yes" : "No"}
                  </p>
                )}
                {!p.funded && (
                  <p className="text-gray-700 mb-1">
                    <strong>Funded Percentage:</strong>{" "}
                    {Number(p.percentageFunded)}%
                  </p>
                )}
                <p className="text-gray-700 mb-3">
                  <strong>Status:</strong> {!p.state ? "Active" : "Failed"}
                </p>

                {/* Buttons */}
                <div className="space-y-2">
                  {/* not failed and not funded */}
                  {!p.state && !p.funded && (
                    <button
                      onClick={() => {
                        setSelectedProject(p);
                        setShowFundModal(true);
                      }}
                      className="w-full py-2 bg-blue-500 hover:bg-blue-600 text-white rounded-lg font-semibold transition"
                    >
                      Fund Project
                    </button>
                  )}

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
                </div>
              </div>
            ))}
          </div>
        )}

        {/* {error && (
          <p className="text-red-500 text-center mt-4 font-medium">{error}</p>
        )} */}

        {txHash && (
          <p className="mt-4 text-sm text-center text-green-600 break-words">
            Transaction Sent: {txHash}
          </p>
        )}
      </div>

      {/* Fund Modal */}
      {showFundModal && selectedProject && !txSuccess && !txError && (
        <div className="fixed inset-0 backdrop-blur-sm flex justify-center items-center z-50">
          <div className="bg-white p-6 rounded-2xl shadow-lg w-full max-w-md">
            <h2 className="text-xl font-bold mb-4 text-gray-800 text-center">
              Fund {selectedProject.name}
            </h2>
            <input
              type="text"
              placeholder="Amount (ETH)"
              value={fundAmount}
              onChange={(e) => setFundAmount(e.target.value)}
              className="w-full px-4 py-2 mb-4 rounded-lg border border-gray-300 focus:ring-2 focus:ring-blue-400"
            />
            <div className="flex space-x-3">
              <button
                onClick={handleFund}
                disabled={clicked || txPending}
                className={`flex-1 py-2 rounded-lg font-semibold transition ${
                  clicked || txPending
                    ? "bg-gray-300 text-gray-500 cursor-not-allowed"
                    : "bg-blue-500 hover:bg-blue-600 text-white"
                }`}
              >
                {clicked ? (txPending ? "Funding..." : "Submitted") : "Fund"}
              </button>
              <button
                onClick={() => setShowFundModal(false)}
                className="flex-1 py-2 bg-gray-400 hover:bg-gray-500 text-white rounded-lg font-semibold"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default DashboardPage;
