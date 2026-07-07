/*
 * BD Krishibid (BDকৃষিবিদ) Smart Irrigation Controller
 * Hardware: ESP32 DevKit V1, Soil Moisture Sensor, 2-Channel Relay
 *
 * Connections:
 *   - Soil Moisture Sensor Analog Out -> Pin 34 (ADC1_CH6)
 *   - Relay 1 (Water Pump) -> Pin 25
 *   - Relay 2 (Aux Light/Fan) -> Pin 26
 *   - Power mappings:
 *       * Sensor VCC -> ESP32 3V3 (or 5V if required)
 *       * Sensor GND -> ESP32 GND
 *       * Relay Module VCC -> ESP32 VIN (5V USB)
 *       * Relay Module GND -> ESP32 GND
 *
 * Library Dependency:
 *   - ArduinoJson (Install via Sketch -> Include Library -> Manage
 * Libraries...)
 */

#include <ArduinoJson.h>
#include <HTTPClient.h>
#include <WiFi.h>
#include <DHT.h> // Library for DHT Temperature & Humidity Sensors

// WiFi Configuration - Change these to match your network
const char *ssid = "YOUR_WIFI_SSID";
const char *password = "YOUR_WIFI_PASSWORD";

// Server API Endpoint (Points directly to your hosted production server on
// Vercel)
const char *serverUrl = "https://bd-krishibid.vercel.app/api/iot";

// Pin Configurations
const int SOIL_SENSOR_PIN = 34; // Analog input pin for soil moisture
const int RELAY_PUMP_PIN = 25;  // Digital output pin for Relay 1 (Water Pump)
const int RELAY_AUX_PIN =
    26; // Digital output pin for Relay 2 (Auxiliary Light/Fan)
const int BLUE_LED_PIN = 2; // Built-in blue LED on ESP32 DevKit V1

// DHT Sensor Configuration
const int DHT_PIN = 4;          // Digital pin connected to the DHT sensor (GPIO 4)
#define DHT_TYPE DHT11          // Set to DHT11 or DHT22 depending on your sensor
DHT dht(DHT_PIN, DHT_TYPE);

// Relay Trigger Logic
// Most 2-channel relay modules are ACTIVE-LOW (trigger on LOW signal).
// Set this to 'true' if your relay triggers when pin is LOW, or 'false' if it
// triggers when pin is HIGH.
const bool RELAY_ACTIVE_LOW = true;

// Sensor Calibration values
// Soil sensors output different analog values based on model and voltage.
// To calibrate:
// 1. Read raw value in dry air (DRY_VALUE)
// 2. Read raw value submerged in water (WET_VALUE)
const int DRY_VALUE = 3200; // Raw analog value in dry air
const int WET_VALUE = 1200; // Raw analog value in water

void setup() {
  Serial.begin(115200);
  delay(1000);

  dht.begin(); // Initialize DHT sensor

  // Set relay and LED pins as output
  pinMode(RELAY_PUMP_PIN, OUTPUT);
  pinMode(RELAY_AUX_PIN, OUTPUT);
  pinMode(BLUE_LED_PIN, OUTPUT);

  // Set relays and LED to initial off state
  writeRelay(RELAY_PUMP_PIN, false);
  writeRelay(RELAY_AUX_PIN, false);
  digitalWrite(BLUE_LED_PIN, LOW);

  // Connect to WiFi
  Serial.println();
  Serial.print("Connecting to WiFi: ");
  Serial.println(ssid);

  WiFi.begin(ssid, password);
  while (WiFi.status() != WL_CONNECTED) {
    // Blink blue LED rapidly while connecting to Wi-Fi
    digitalWrite(BLUE_LED_PIN, !digitalRead(BLUE_LED_PIN));
    delay(200);
    Serial.print(".");
  }

  Serial.println("");
  Serial.println("WiFi connected successfully!");
  Serial.print("IP address: ");
  Serial.println(WiFi.localIP());

  // Flash LED twice to confirm connection
  for (int i = 0; i < 4; i++) {
    digitalWrite(BLUE_LED_PIN, !digitalRead(BLUE_LED_PIN));
    delay(150);
  }
  digitalWrite(BLUE_LED_PIN, LOW);
}

void loop() {
  if (WiFi.status() == WL_CONNECTED) {
    // Read raw soil moisture and map to percentage (0% - 100%)
    int rawVal = analogRead(SOIL_SENSOR_PIN);
    int moisturePercent = map(rawVal, DRY_VALUE, WET_VALUE, 0, 100);

    // Constrain the percentage between 0 and 100
    moisturePercent = constrain(moisturePercent, 0, 100);

    Serial.print("Raw Analog Value: ");
    Serial.print(rawVal);
    Serial.print(" | Soil Moisture: ");
    Serial.print(moisturePercent);
    Serial.println("%");

    // Read temperature and humidity from DHT sensor
    float tempVal = dht.readTemperature();
    float humidVal = dht.readHumidity();

    bool dhtValid = !isnan(tempVal) && !isnan(humidVal);
    if (!dhtValid) {
      Serial.println("Warning: Failed to read from DHT sensor!");
    } else {
      Serial.printf("DHT Temp: %.1f C, Humidity: %.1f%%\n", tempVal, humidVal);
    }

    // Initiate HTTP Client connection
    HTTPClient http;
    http.begin(serverUrl);
    http.addHeader("Content-Type", "application/json");

    // Create JSON Payload
    StaticJsonDocument<300> doc;
    doc["device_id"] = "esp32_01";
    doc["moisture"] = moisturePercent;
    if (dhtValid) {
      doc["temperature"] = tempVal;
      doc["humidity"] = humidVal;
    }

    String jsonString;
    serializeJson(doc, jsonString);

    Serial.print("Sending POST data: ");
    Serial.println(jsonString);

    // Flicker built-in blue LED briefly to indicate data transmission activity
    digitalWrite(BLUE_LED_PIN, !digitalRead(BLUE_LED_PIN));
    delay(100);
    digitalWrite(BLUE_LED_PIN, !digitalRead(BLUE_LED_PIN));

    // Send HTTP POST request
    int httpCode = http.POST(jsonString);

    if (httpCode > 0) {
      String response = http.getString();
      Serial.print("HTTP Response Code: ");
      Serial.println(httpCode);
      Serial.print("Response: ");
      Serial.println(response);

      // Parse response JSON from server
      StaticJsonDocument<500> responseDoc;
      DeserializationError error = deserializeJson(responseDoc, response);

      if (!error) {
        // Retrieve desired relay states dictated by the server
        bool pumpState = responseDoc["pump"];
        bool auxState = responseDoc["aux"];

        // Actuate relays
        writeRelay(RELAY_PUMP_PIN, pumpState);
        writeRelay(RELAY_AUX_PIN, auxState);

        // Actuate built-in blue LED to mirror pump state (great for visual
        // debug feedback)
        digitalWrite(BLUE_LED_PIN, pumpState ? HIGH : LOW);

        Serial.printf(
            "Actuated Relays -> Pump: %s | Aux: %s | built-in LED: %s\n",
            pumpState ? "ON" : "OFF", auxState ? "ON" : "OFF",
            pumpState ? "ON" : "OFF");
      } else {
        Serial.print("Failed to parse JSON response: ");
        Serial.println(error.c_str());
      }
    } else {
      Serial.print("HTTP Error: ");
      Serial.println(http.errorToString(httpCode).c_str());
    }

    http.end();
  } else {
    Serial.println("WiFi Disconnected. Reconnecting...");
    WiFi.disconnect();
    WiFi.reconnect();
    digitalWrite(BLUE_LED_PIN, LOW); // Turn off LED if WiFi is down
  }

  // Wait 5 seconds before next reading
  delay(5000);
}

// Helper function to write to active-low or active-high relay
void writeRelay(int pin, bool state) {
  if (RELAY_ACTIVE_LOW) {
    digitalWrite(pin, state ? LOW : HIGH);
  } else {
    digitalWrite(pin, state ? HIGH : LOW);
  }
}
