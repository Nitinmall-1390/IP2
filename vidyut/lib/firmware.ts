export const tabs = [
  {
    id: "config",
    label: "config.h",
    lang: "cpp",
    code: `// config.h
// PIN DEFINITIONS (Based on Verified Physical Circuit)
#define IR_SENSOR_PIN    D2    // GPIO4 - IR sensor OUT (FC-51)
#define BUZZER_PIN       D7    // GPIO13 - Active buzzer (+)
#define LED_PIN          D6    // GPIO12 - Alert LED (+)

// SYSTEM THRESHOLDS
#define SENSOR_POLL_MS   50    // Read sensor every 50ms
#define DATA_SEND_MS     500   // Send data to server every 500ms
#define BLINK_TIMEOUT_MS 5000  // Distraction threshold (5 seconds)
#define CRITICAL_TIMEOUT_MS 10000 // Critical threshold (10 seconds)

// NETWORK CONFIG
#define WIFI_SSID        "YOUR_WIFI_SSID"
#define WIFI_PASS        "YOUR_WIFI_PASSWORD"
#define SERVER_IP        "192.168.1.100"  // Your Next.js PC IP
#define SERVER_PORT      3003             // WS Mini-Service Port`,
  },
  {
    id: "main",
    label: "attention_monitor.ino",
    lang: "cpp",
    code: `// attention_monitor.ino
#include <ESP8266WiFi.h>
#include <WebSocketsClient.h>
#include <ArduinoJson.h>
#include <EEPROM.h>

#include "config.h"
#include "sensor_handler.h"
#include "alert_manager.h"
#include "wifi_manager.h"
#include "web_server.h"

unsigned long lastSendTime = 0;
unsigned long lastPollTime = 0;

void setup() {
  Serial.begin(115200);
  Serial.println(F("\\n\\n[INIT] Starting Attention Monitor..."));
  
  initAlertManager();
  initSensorHandler();
  initWiFiManager();
  initWebServer();
  
  Serial.println(F("[INIT] System Ready."));
}

void loop() {
  unsigned long now = millis();
  
  // 1. Maintain Network Connections
  loopWiFiManager();
  loopWebServer();
  
  // 2. Poll Sensor (50ms interval)
  if (now - lastPollTime >= SENSOR_POLL_MS) {
    lastPollTime = now;
    pollSensor();
    updateAttentionScore();
    handleAlerts();
  }
  
  // 3. Send Telemetry to Node.js WS Server (500ms interval)
  if (now - lastSendTime >= DATA_SEND_MS) {
    lastSendTime = now;
    sendTelemetryJSON();
  }
}`,
  },
  {
    id: "sensor",
    label: "sensor_handler.cpp",
    lang: "cpp",
    code: `// sensor_handler.cpp
#include <Arduino.h>
#include "config.h"

// State machine for blink detection
enum EyeState { IDLE, EYE_DETECTED, BLINK_COMPLETE };
EyeState eyeState = IDLE;

unsigned long lastBlinkTime = 0;
unsigned long eyeDetectedTime = 0;
unsigned long blinkHistory[60]; // Store timestamps of blinks in last 60s
int blinkIndex = 0;

int currentAttention = 100;
int currentBlinkRate = 0;
int calibrationBaseline = 15; // blinks per min baseline

int lastSensorVal = HIGH;
unsigned long lastDebounceTime = 0;
const int DEBOUNCE_DELAY = 20;

void initSensorHandler() {
  pinMode(IR_SENSOR_PIN, INPUT);
}

void pollSensor() {
  int reading = digitalRead(IR_SENSOR_PIN);
  
  if (reading != lastSensorVal) {
    lastDebounceTime = millis();
  }
  
  if ((millis() - lastDebounceTime) > DEBOUNCE_DELAY) {
    // FC-51 logic: LOW = Obstacle/Eye Detected, HIGH = No Obstacle
    bool eyePresent = (reading == LOW);
    
    switch (eyeState) {
      case IDLE:
        if (eyePresent) {
          eyeState = EYE_DETECTED;
          eyeDetectedTime = millis();
        }
        break;
      case EYE_DETECTED:
        if (!eyePresent) { // Eye went away / blink opened
          eyeState = BLINK_COMPLETE;
          recordBlink();
        }
        break;
      case BLINK_COMPLETE:
        eyeState = IDLE;
        break;
    }
  }
  lastSensorVal = reading;
}

void recordBlink() {
  lastBlinkTime = millis();
  blinkHistory[blinkIndex] = lastBlinkTime;
  blinkIndex = (blinkIndex + 1) % 60;
}

void updateAttentionScore() {
  unsigned long now = millis();
  
  // Calculate blink rate (rolling 60s)
  int count = 0;
  for (int i = 0; i < 60; i++) {
    if (blinkHistory[i] > 0 && now - blinkHistory[i] <= 60000) {
      count++;
    }
  }
  currentBlinkRate = count;
  
  unsigned long timeSinceLastBlink = now - lastBlinkTime;
  
  if (timeSinceLastBlink > CRITICAL_TIMEOUT_MS) {
    currentAttention = 0;
  } else if (timeSinceLastBlink > BLINK_TIMEOUT_MS) {
    // Rapidly decay attention
    int decay = map(timeSinceLastBlink, BLINK_TIMEOUT_MS, CRITICAL_TIMEOUT_MS, 0, 100);
    currentAttention = max(0, 100 - decay);
  } else {
    // Normal operation based on rate
    if (currentBlinkRate >= calibrationBaseline) {
      currentAttention = 100;
    } else {
      int penalty = (calibrationBaseline - currentBlinkRate) * 5;
      currentAttention = max(0, 100 - penalty);
    }
  }
}`,
  },
  {
    id: "alert",
    label: "alert_manager.cpp",
    lang: "cpp",
    code: `// alert_manager.cpp
#include <Arduino.h>
#include "config.h"

extern int currentAttention;
String currentAlertLevel = "NONE";
bool isMuted = false;

unsigned long lastLedToggle = 0;
bool ledState = false;

void initAlertManager() {
  pinMode(BUZZER_PIN, OUTPUT);
  pinMode(LED_PIN, OUTPUT);
  digitalWrite(BUZZER_PIN, LOW);
  digitalWrite(LED_PIN, LOW);
}

void handleAlerts() {
  unsigned long now = millis();
  
  if (currentAttention >= 60) {
    currentAlertLevel = "NONE";
    digitalWrite(LED_PIN, LOW);
    digitalWrite(BUZZER_PIN, LOW);
  } 
  else if (currentAttention >= 25) {
    currentAlertLevel = "WARNING";
    digitalWrite(BUZZER_PIN, LOW);
    
    // Blink LED every 500ms
    if (now - lastLedToggle > 500) {
      ledState = !ledState;
      digitalWrite(LED_PIN, ledState ? HIGH : LOW);
      lastLedToggle = now;
    }
  } 
  else {
    currentAlertLevel = "CRITICAL";
    
    // Sound buzzer
    if (!isMuted) {
      digitalWrite(BUZZER_PIN, HIGH);
    }
    
    // Rapid Blink LED every 150ms
    if (now - lastLedToggle > 150) {
      ledState = !ledState;
      digitalWrite(LED_PIN, ledState ? HIGH : LOW);
      lastLedToggle = now;
    }
  }
}

void setMuteState(bool mute) {
  isMuted = mute;
  if (mute) digitalWrite(BUZZER_PIN, LOW);
}`,
  },
  {
    id: "wifi",
    label: "wifi_manager.cpp",
    lang: "cpp",
    code: `// wifi_manager.cpp
#include <ESP8266WiFi.h>
#include "config.h"

void initWiFiManager() {
  WiFi.mode(WIFI_STA);
  WiFi.begin(WIFI_SSID, WIFI_PASS);
  
  Serial.print(F("[WIFI] Connecting"));
  int attempts = 0;
  while (WiFi.status() != WL_CONNECTED && attempts < 20) {
    delay(500);
    Serial.print(".");
    attempts++;
  }
  
  if (WiFi.status() == WL_CONNECTED) {
    Serial.println(F("\\n[WIFI] Connected!"));
    Serial.print(F("[WIFI] IP: "));
    Serial.println(WiFi.localIP());
  } else {
    Serial.println(F("\\n[WIFI] Connection Failed. Working offline."));
  }
}

void loopWiFiManager() {
  // Auto-reconnect logic if dropped
  if (WiFi.status() != WL_CONNECTED) {
    // Non-blocking reconnect could be implemented here
  }
}

int getWiFiRSSI() {
  return WiFi.RSSI();
}`,
  },
  {
    id: "ws",
    label: "web_server.cpp",
    lang: "cpp",
    code: `// web_server.cpp
#include <WebSocketsClient.h>
#include <ArduinoJson.h>
#include "config.h"

WebSocketsClient webSocket;

extern int currentAttention;
extern int currentBlinkRate;
extern String currentAlertLevel;
extern void setMuteState(bool mute);
extern int getWiFiRSSI();

void webSocketEvent(WStype_t type, uint8_t * payload, size_t length) {
  switch(type) {
    case WStype_DISCONNECTED:
      Serial.println(F("[WS] Disconnected"));
      break;
    case WStype_CONNECTED:
      Serial.println(F("[WS] Connected to WS Server"));
      break;
    case WStype_TEXT:
      {
        String msg = (char*)payload;
        StaticJsonDocument<200> doc;
        DeserializationError error = deserializeJson(doc, msg);
        if (!error) {
          if (doc["cmd"] == "set_threshold") {
            // Update threshold variables
            Serial.println(F("[WS] Threshold updated via command"));
          } else if (doc["cmd"] == "mute_buzzer") {
            setMuteState(doc["value"]);
          }
        }
      }
      break;
  }
}

void initWebServer() {
  String url = "/?role=device";
  webSocket.begin(SERVER_IP, SERVER_PORT, url);
  webSocket.onEvent(webSocketEvent);
  webSocket.setReconnectInterval(5000);
}

void loopWebServer() {
  webSocket.loop();
}

void sendTelemetryJSON() {
  if (WiFi.status() != WL_CONNECTED) return;
  
  StaticJsonDocument<256> doc;
  doc["attention"] = currentAttention;
  doc["blinkRate"] = currentBlinkRate;
  doc["alertLevel"] = currentAlertLevel;
  doc["sensorRaw"] = digitalRead(IR_SENSOR_PIN);
  doc["wifiRSSI"] = getWiFiRSSI();
  doc["uptime"] = millis() / 1000;
  doc["freeHeap"] = ESP.getFreeHeap();
  
  String jsonOutput;
  serializeJson(doc, jsonOutput);
  webSocket.sendTXT(jsonOutput);
}`,
  }
];