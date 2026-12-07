import React from "react";
import { createRoot } from "react-dom/client";
import "./styles/global.css";
import "./styles/journey.css";
import JourneyExperience from "./JourneyExperience";

if ("scrollRestoration" in history) history.scrollRestoration = "manual";

createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <JourneyExperience />
  </React.StrictMode>
);
