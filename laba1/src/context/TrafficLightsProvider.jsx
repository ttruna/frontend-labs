import { useCallback, useEffect, useState } from "react";
import { TrafficLightsContext } from "./TrafficLightsContext";
import {
  listTrafficLights,
  updateTrafficLightState,
} from "../api/trafficLightsApi";

// yellow зустрічається двічі, тому зберігаємо індекс фази
const CYCLE = ["red", "yellow", "green", "yellow"];
// серверний сигнал -> узгоджена фаза в пам'яті (для yellow завжди перша)
const PHASE_FOR_COLOR = { red: 0, yellow: 1, green: 2 };
const PHASE_DURATION_MS = 3000;
const MAIN_ID = "main";

function TrafficLightsProvider({ children }) {
  // стан застосунку в пам'яті (ЛР2-ЛР4)
  const [phaseIndex, setPhaseIndex] = useState(0);
  const [isAutomatic, setIsAutomatic] = useState(false);
  const [clicks, setClicks] = useState({ red: 0, yellow: 0, green: 0 });
  const [orientation, setOrientation] = useState("vertical");

  // стан серверних запитів (ЛР5)
  const [serverTrafficLights, setServerTrafficLights] = useState([]);
  const [loadStatus, setLoadStatus] = useState("idle"); // idle | loading | success | error
  const [loadError, setLoadError] = useState(null);
  const [saveStatus, setSaveStatus] = useState("idle"); // idle | loading | success | error
  const [saveError, setSaveError] = useState(null);

  // похідні значення
  const currentSignal = CYCLE[phaseIndex];
  const totalClicks = clicks.red + clicks.yellow + clicks.green;
  const savedSignal =
    serverTrafficLights.find((item) => item.id === MAIN_ID)?.currentSignal ??
    null;

  // таймер з ЛР3: змінює лише стан у пам'яті, на сервер нічого не пише
  useEffect(() => {
    if (!isAutomatic) {
      return;
    }

    const timerId = setInterval(() => {
      setPhaseIndex((previous) => (previous + 1) % CYCLE.length);
    }, PHASE_DURATION_MS);

    return () => clearInterval(timerId);
  }, [isAutomatic]);

  // читання з сервера: loading -> success | error
  const reloadTrafficLights = useCallback(async () => {
    setLoadStatus("loading");
    setLoadError(null);

    try {
      const list = await listTrafficLights();
      const main = list.find((item) => item.id === MAIN_ID);

      if (!main) {
        throw new Error("Запис main не знайдено на сервері");
      }
      if (!(main.currentSignal in PHASE_FOR_COLOR)) {
        throw new Error("Сервер повернув невідомий сигнал");
      }

      setServerTrafficLights(list);
      setPhaseIndex(PHASE_FOR_COLOR[main.currentSignal]);
      setLoadStatus("success");
    } catch (error) {
      setLoadError(error.message);
      setLoadStatus("error");
    }
  }, []);

  // початкове завантаження (тільки GET, жодних записів)
  useEffect(() => {
    reloadTrafficLights();
  }, [reloadTrafficLights]);

  // явне збереження: викликається тільки кнопкою
  async function saveCurrentSignal() {
    if (saveStatus === "loading") {
      return;
    }

    setSaveStatus("loading");
    setSaveError(null);

    try {
      const updated = await updateTrafficLightState(MAIN_ID, currentSignal);

      setServerTrafficLights((previous) =>
        previous.map((item) => (item.id === updated.id ? updated : item))
      );
      setSaveStatus("success");
    } catch (error) {
      setSaveError(error.message);
      setSaveStatus("error");
    }
  }

  function selectSignal(color) {
    if (isAutomatic) {
      return;
    }
    setPhaseIndex(PHASE_FOR_COLOR[color]);
    setClicks((previous) => ({
      ...previous,
      [color]: previous[color] + 1,
    }));
  }

  function startAutomatic() {
    setIsAutomatic(true);
  }

  function stopAutomatic() {
    setIsAutomatic(false);
  }

  function toggleOrientation() {
    setOrientation((previous) =>
      previous === "vertical" ? "horizontal" : "vertical"
    );
  }

  const value = {
    // стан в пам'яті
    currentSignal,
    clicks,
    totalClicks,
    orientation,
    isAutomatic,
    // стан серверних запитів
    savedSignal,
    loadStatus,
    loadError,
    saveStatus,
    saveError,
    // дії
    selectSignal,
    startAutomatic,
    stopAutomatic,
    toggleOrientation,
    reloadTrafficLights,
    saveCurrentSignal,
  };

  return (
    <TrafficLightsContext.Provider value={value}>
      {children}
    </TrafficLightsContext.Provider>
  );
}

export default TrafficLightsProvider;