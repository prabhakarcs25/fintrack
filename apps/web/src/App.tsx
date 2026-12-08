import { useEffect, useState } from "react";
import { API_PREFIX, type HealthResponse } from "@fintrack/shared";

export default function App() {
  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch(`${API_PREFIX}/health`)
      .then((r) => r.json())
      .then(setHealth)
      .catch((e) => setError(String(e)));
  }, []);

  return (
    <main style={{ fontFamily: "system-ui", padding: 24 }}>
      <h1>FinTrack</h1>
      {health ? (
        <p>API status: {health.status}</p>
      ) : error ? (
        <p>API unreachable: {error}</p>
      ) : (
        <p>Checking API 1234...</p>
      )}
    </main>
  );
}
