import { useEffect, useState } from "react";
import api from "../services/api";

export default function ApiTest() {
  const [status, setStatus] = useState("Loading...");
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    api
      .get("/public/stats")
      .then((res) => {
        setStatus("Connected");
        setData(res);
      })
      .catch((err) => {
        setStatus("Failed");
        setError(err.message || JSON.stringify(err));
      });
  }, []);

  return (
    <div className="min-h-screen bg-slate-50 p-8 font-sans">
      <h1 className="text-2xl font-bold text-slate-900">API Connection Test</h1>
      <p className="mt-2 text-sm text-slate-600">
        Endpoint: <code className="rounded bg-slate-200 px-1.5 py-0.5">/public/stats</code>
      </p>

      <div className="mt-6 rounded-xl border border-slate-200 bg-white p-6">
        <p className="font-semibold">
          Status:{" "}
          <span
            className={
              status === "Connected"
                ? "text-green-700"
                : status === "Failed"
                ? "text-red-700"
                : "text-amber-700"
            }
          >
            {status}
          </span>
        </p>

        {data && (
          <pre className="mt-4 overflow-x-auto rounded-lg bg-slate-900 p-4 text-xs text-green-300">
            {JSON.stringify(data, null, 2)}
          </pre>
        )}

        {error && (
          <pre className="mt-4 overflow-x-auto rounded-lg bg-red-50 p-4 text-xs text-red-700">
            {error}
          </pre>
        )}
      </div>
    </div>
  );
}