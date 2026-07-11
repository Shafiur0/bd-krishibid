import { supabase, isMockMode } from "./supabase";
import fs from "fs";
import path from "path";

export interface IotState {
  id: string;
  moisture: number;
  temperature?: number;
  humidity?: number;
  pump: boolean;
  aux: boolean;
  mode: "manual" | "auto";
  threshold: number;
  last_seen: string;
  created_at?: string;
  is_online?: boolean;
}

const DEFAULT_STATE: IotState = {
  id: "esp32_01",
  moisture: 45,
  temperature: 24.5,
  humidity: 62,
  pump: false,
  aux: false,
  mode: "manual",
  threshold: 30,
  last_seen: new Date().toISOString(),
};

// For local mock mode, save inside the workspace root.
const MOCK_FILE_PATH = path.join(process.cwd(), "iot_state.json");

function readLocalState(): IotState {
  try {
    if (fs.existsSync(MOCK_FILE_PATH)) {
      const data = fs.readFileSync(MOCK_FILE_PATH, "utf8");
      return JSON.parse(data);
    }
  } catch (error) {
    console.error("Failed to read local IoT state, using defaults:", error);
  }
  
  // Write default state if it doesn't exist
  writeLocalState(DEFAULT_STATE);
  return DEFAULT_STATE;
}

function writeLocalState(state: IotState): void {
  try {
    fs.writeFileSync(MOCK_FILE_PATH, JSON.stringify(state, null, 2), "utf8");
  } catch (error) {
    console.error("Failed to write local IoT state:", error);
  }
}

// Check if a device is online (last ping was within 30 seconds)
export function isDeviceOnline(lastSeenStr: string): boolean {
  try {
    const lastSeen = new Date(lastSeenStr).getTime();
    const now = new Date().getTime();
    return now - lastSeen < 30000; // 30 seconds
  } catch {
    return false;
  }
}

export async function getIotState(): Promise<IotState> {
  if (!isMockMode && supabase) {
    try {
      const { data, error } = await supabase
        .from("agri_iot")
        .select("*")
        .eq("id", "esp32_01")
        .maybeSingle();

      if (error) throw error;

      if (data) {
        return {
          ...data,
          is_online: isDeviceOnline(data.last_seen),
        };
      }

      // Seed if missing in Supabase
      const { data: inserted, error: insertErr } = await supabase
        .from("agri_iot")
        .insert(DEFAULT_STATE)
        .select()
        .single();

      if (insertErr) throw insertErr;
      return {
        ...inserted,
        is_online: isDeviceOnline(inserted.last_seen),
      };
    } catch (error) {
      console.error("Supabase IoT read failed, falling back to local storage:", error);
    }
  }

  // Fallback to local storage (mock mode / Vercel offline)
  const localState = readLocalState();
  return {
    ...localState,
    is_online: isDeviceOnline(localState.last_seen),
  };
}

export async function updateIotSensorData(
  moisture: number,
  temperature?: number,
  humidity?: number
): Promise<IotState> {
  const currentState = await getIotState();
  
  // Update moisture, temperature, humidity and timestamp
  currentState.moisture = moisture;
  if (temperature !== undefined) currentState.temperature = temperature;
  if (humidity !== undefined) currentState.humidity = humidity;
  currentState.last_seen = new Date().toISOString();

  // If in Auto Mode, adjust pump status based on threshold with hysteresis
  if (currentState.mode === "auto") {
    if (moisture < currentState.threshold) {
      currentState.pump = true;
    } else if (moisture >= currentState.threshold + 10) {
      currentState.pump = false;
    }
    // if moisture is in between, currentState.pump retains its previous value
  }

  if (!isMockMode && supabase) {
    try {
      const { data, error } = await supabase
        .from("agri_iot")
        .update({
          moisture: currentState.moisture,
          temperature: currentState.temperature,
          humidity: currentState.humidity,
          pump: currentState.pump,
          last_seen: currentState.last_seen,
        })
        .eq("id", "esp32_01")
        .select()
        .single();

      if (!error && data) {
        return {
          ...data,
          is_online: true,
        };
      }
      console.error("Supabase IoT update failed, updating locally:", error);
    } catch (error) {
      console.error("Supabase IoT update exception:", error);
    }
  }

  // Fallback / Mock
  writeLocalState(currentState);
  return {
    ...currentState,
    is_online: true,
  };
}

export async function updateIotControl(updates: {
  pump?: boolean;
  aux?: boolean;
  mode?: "manual" | "auto";
  threshold?: number;
}): Promise<IotState> {
  const currentState = await getIotState();

  // Apply updates
  if (updates.pump !== undefined) currentState.pump = updates.pump;
  if (updates.aux !== undefined) currentState.aux = updates.aux;
  if (updates.mode !== undefined) currentState.mode = updates.mode;
  if (updates.threshold !== undefined) currentState.threshold = updates.threshold;

  // Re-run auto irrigation check if mode is auto (or threshold changed) with hysteresis
  if (currentState.mode === "auto") {
    if (currentState.moisture < currentState.threshold) {
      currentState.pump = true;
    } else if (currentState.moisture >= currentState.threshold + 10) {
      currentState.pump = false;
    }
    // if in between, currentState.pump retains its previous value
  }

  if (!isMockMode && supabase) {
    try {
      const { data, error } = await supabase
        .from("agri_iot")
        .update({
          pump: currentState.pump,
          aux: currentState.aux,
          mode: currentState.mode,
          threshold: currentState.threshold,
        })
        .eq("id", "esp32_01")
        .select()
        .single();

      if (!error && data) {
        return {
          ...data,
          is_online: isDeviceOnline(data.last_seen),
        };
      }
      console.error("Supabase IoT control update failed, updating locally:", error);
    } catch (error) {
      console.error("Supabase IoT control update exception:", error);
    }
  }

  // Fallback / Mock
  writeLocalState(currentState);
  return {
    ...currentState,
    is_online: isDeviceOnline(currentState.last_seen),
  };
}
