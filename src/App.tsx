import { useEffect, useState } from "react";
import legacyMarkup from "./legacy-view.html?raw";
import "../styles.css";

export default function App() {
  const [initializationError, setInitializationError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    import("../app.js").catch((error: unknown) => {
      if (!active) return;
      setInitializationError(
        error instanceof Error ? error.message : "Die Anwendung konnte nicht initialisiert werden.",
      );
    });

    return () => {
      active = false;
    };
  }, []);

  return (
    <>
      {initializationError && (
        <div className="notice error" role="alert">
          Initialisierungsfehler: {initializationError}
        </div>
      )}
      <div dangerouslySetInnerHTML={{ __html: legacyMarkup }} />
    </>
  );
}
