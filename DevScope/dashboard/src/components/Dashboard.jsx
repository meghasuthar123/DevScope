import React, { useState, useEffect } from "react";
import Navbar from "./Navbars/Navbar.jsx";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";
import { storage } from "../config/firebaseConfig.jsx";
import { ref, getDownloadURL } from "firebase/storage";

function Dashboard() {
  useEffect(() => {
    document.title = "Dashboard";
  }, []);

  const navigate = useNavigate();

  const { currentUser } = useAuth();
  const [stringMap, setStringMap] = useState({});
  const [applicationData, setApplicationData] = useState([]);
  const base_url = "localhost:8080";

  useEffect(() => {
    const getApplicationData = async () => {
      try {
        const response = await fetch(
          `http://${base_url}/application/get-client-app`,
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              clientId: currentUser.uid,
            }),
          }
        );

        const data = await response.json(); // ✅ This expects valid JSON
        setApplicationData(data);
      } catch (error) {
        console.error("Failed to fetch applications:", error);
      }
    };

    getApplicationData();
  }, []);

  const handleRedirect = (applicationName) => {
    navigate("/application", { state: { applicationId: applicationName } });
  };

  const handleDownload = async (applicationName) => {
    try {
      const url = await getDownloadURL(
        ref(
          storage,
          `applications/${currentUser.uid}/${applicationName}/output.zip`
        )
      );

      // ✅ Native browser download avoids CORS
      const link = document.createElement("a");
      link.href = url;
      link.download = "output.zip";
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      // ✅ Update status after successful download
      const response = await fetch(
        `http://${base_url}/application/change-status`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ appId: applicationName }),
        }
      );

      if (!response.ok) {
        throw new Error("Failed to update status");
      }

      navigate("/application", { state: { applicationId: applicationName } });
    } catch (error) {
      console.error("Download or status update failed:", error);
      alert("Something went wrong while downloading or updating status.");
    }
  };

  return (
    <>
      <Navbar />{" "}
      <div
        class="overflow-hidden w-3/4 h-3/4 mx-auto my-auto"
        style={{ marginTop: 100 }}
      >
        <div class="flex justify-end mb-3">
          <button
            class="bg-green-500 hover:bg-green-700 text-white font-bold py-2 px-3 mr-2 rounded"
            onClick={() => navigate("/upload")}
          >
            <span className="text-white text-xl font-black rounded-full px-1">
              +
            </span>{" "}
            Upload New App
          </button>
        </div>
        <table class="min-w-full text-center text-sm font-light">
          <thead class="border-b bg-neutral-800 font-medium text-white">
            <tr>
              <th scope="col" class=" px-6 py-4">
                #
              </th>
              <th scope="col" class=" px-6 py-4">
                Application Name
              </th>
              <th scope="col" class=" px-6 py-4">
                Application Status
              </th>
              <th scope="col" class=" px-6 py-4">
                Functions
              </th>
            </tr>
          </thead>
          <tbody>
            {applicationData.map((data, id) => (
              <tr key={id + 1} className="border-b border-neutral-500">
                <td class=" px-6 py-4 whitespace-nowrap">{id + 1}</td>
                <td class=" px-6 py-4 whitespace-nowrap">{data.appName}</td>
                <td class=" px-6 py-4 whitespace-nowrap">{data.appStatus}</td>
                <td class=" px-6 py-4 whitespace-nowrap">
                  <button
                    class="bg-blue-500 hover:bg-blue-700 text-white font-bold py-2 px-4 rounded"
                    onClick={() => handleRedirect(data.appId)}
                  >
                    View Application
                  </button>
                  <button
                    class="bg-red-500 hover:bg-red-700 text-white font-bold ml-10 py-2 px-4 rounded"
                    onClick={() => handleDownload(data.appId)}
                  >
                    Download Release
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

export default Dashboard;
