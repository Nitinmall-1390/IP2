const os = require('os');
const fs = require('fs');
const path = require('path');

// 1. Find local IP
let localIp = '192.168.1.100'; // fallback
const interfaces = os.networkInterfaces();
for (const name of Object.keys(interfaces)) {
  for (const net of interfaces[name]) {
    if (net.family === 'IPv4' && !net.internal) {
      localIp = net.address;
      break;
    }
  }
}

// 2. Define target directory
const targetDir = path.join(os.homedir(), 'Desktop', 'Vidyut_Firmware');
if (!fs.existsSync(targetDir)) {
  fs.mkdirSync(targetDir, { recursive: true });
}

// 3. Write Firmware Files
const configH = `// config.h
#define IR_SENSOR_PIN    D2    // GPIO4 - IR sensor OUT (FC-51)
#define BUZZER_PIN       D7    // GPIO13 - Active buzzer (+)
#define LED_PIN          D6    // GPIO12 - Alert LED (+)

#define SENSOR_POLL_MS   50
#define DATA_SEND_MS     500
#define BLINK_TIMEOUT_MS 5000
#define CRITICAL_TIMEOUT_MS 10000

#define WIFI_SSID        "PUT_YOUR_WIFI_NAME_HERE"
#define WIFI_PASS        "PUT_YOUR_WIFI_PASSWORD_HERE"
#define SERVER_IP        "${localIp}"  // Auto-detected PC IP
#define SERVER_PORT      3003
`;

const mainIno = `// Vidyut_Firmware.ino
#include <ESP8266WiFi.h>
#include <WebSocketsClient.h>
#include <ArduinoJson.h>

#include "config.h"
#include "sensor_handler.h"
#include "alert_manager.h"
#include "wifi_manager.h"
#include "web_server.h"

unsigned long lastSendTime = 0;
unsigned long lastPollTime = 0;

void setup() {
  Serial.begin(115200);
  Serial.println(F("\\n\\n[INIT] Starting Vidyut..."));
  
  initAlertManager();
  initSensorHandler();
  initWiFiManager();
  initWebServer();
  
  Serial.println(F("[INIT] System Ready."));
}

void loop() {
  unsigned long now = millis();
  loopWiFiManager();
  loopWebServer();
  
  if (now - lastPollTime >= SENSOR_POLL_MS) {
    lastPollTime = now;
    pollSensor();
    updateAttentionScore();
    handleAlerts();
  }
  
  if (now - lastSendTime >= DATA_SEND_MS) {
    lastSendTime = now;
    sendTelemetryJSON();
  }
}`;

const sensorH = `#pragma once
void initSensorHandler();
void pollSensor();
void updateAttentionScore();
void recordBlink();`;

const sensorCpp = `#include <Arduino.h>
#include "config.h"

enum EyeState { IDLE, EYE_DETECTED, BLINK_COMPLETE };
EyeState eyeState = IDLE;
unsigned long lastBlinkTime = 0;
unsigned long blinkHistory[60]; 
int blinkIndex = 0;
int currentAttention = 100;
int currentBlinkRate = 0;
int calibrationBaseline = 15; 
int lastSensorVal = HIGH;
unsigned long lastDebounceTime = 0;
const int DEBOUNCE_DELAY = 20;

void initSensorHandler() { pinMode(IR_SENSOR_PIN, INPUT); }

void pollSensor() {
  int reading = digitalRead(IR_SENSOR_PIN);
  if (reading != lastSensorVal) lastDebounceTime = millis();
  if ((millis() - lastDebounceTime) > DEBOUNCE_DELAY) {
    bool eyePresent = (reading == LOW);
    switch (eyeState) {
      case IDLE:
        if (eyePresent) { eyeState = EYE_DETECTED; }
        break;
      case EYE_DETECTED:
        if (!eyePresent) { eyeState = BLINK_COMPLETE; recordBlink(); }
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
  int count = 0;
  for (int i = 0; i < 60; i++) {
    if (blinkHistory[i] > 0 && now - blinkHistory[i] <= 60000) count++;
  }
  currentBlinkRate = count;
  unsigned long timeSinceLastBlink = now - lastBlinkTime;
  
  if (timeSinceLastBlink > CRITICAL_TIMEOUT_MS) {
    currentAttention = 0;
  } else if (timeSinceLastBlink > BLINK_TIMEOUT_MS) {
    int decay = map(timeSinceLastBlink, BLINK_TIMEOUT_MS, CRITICAL_TIMEOUT_MS, 0, 100);
    currentAttention = max(0, 100 - decay);
  } else {
    if (currentBlinkRate >= calibrationBaseline) {
      currentAttention = 100;
    } else {
      int penalty = (calibrationBaseline - currentBlinkRate) * 5;
      currentAttention = max(0, 100 - penalty);
    }
  }
}`;

const alertH = `#pragma once
#include <Arduino.h>
void initAlertManager();
void handleAlerts();
void setMuteState(bool mute);`;

const alertCpp = `#include <Arduino.h>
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
  } else if (currentAttention >= 25) {
    currentAlertLevel = "WARNING";
    digitalWrite(BUZZER_PIN, LOW);
    if (now - lastLedToggle > 500) {
      ledState = !ledState;
      digitalWrite(LED_PIN, ledState ? HIGH : LOW);
      lastLedToggle = now;
    }
  } else {
    currentAlertLevel = "CRITICAL";
    if (!isMuted) digitalWrite(BUZZER_PIN, HIGH);
    if (now - lastLedToggle > 150) {
      ledState = !ledState;
      digitalWrite(LED_PIN, ledState ? HIGH : LOW);
      lastLedToggle = now;
    }
  }
}
void setMuteState(bool mute) { isMuted = mute; if (mute) digitalWrite(BUZZER_PIN, LOW); }`;

const wifiH = `#pragma once
void initWiFiManager();
void loopWiFiManager();
int getWiFiRSSI();`;

const wifiCpp = `#include <ESP8266WiFi.h>
#include "config.h"
void initWiFiManager() {
  WiFi.mode(WIFI_STA);
  WiFi.begin(WIFI_SSID, WIFI_PASS);
  Serial.print(F("[WIFI] Connecting"));
  int attempts = 0;
  while (WiFi.status() != WL_CONNECTED && attempts < 20) {
    delay(500); Serial.print("."); attempts++;
  }
  if (WiFi.status() == WL_CONNECTED) {
    Serial.println(F("\\n[WIFI] Connected!"));
  }
}
void loopWiFiManager() {}
int getWiFiRSSI() { return WiFi.RSSI(); }`;

const wsH = `#pragma once
void initWebServer();
void loopWebServer();
void sendTelemetryJSON();`;

const wsCpp = `#include <WebSocketsClient.h>
#include <ArduinoJson.h>
#include "config.h"

WebSocketsClient webSocket;
extern int currentAttention;
extern int currentBlinkRate;
extern String currentAlertLevel;
extern void setMuteState(bool mute);
extern int getWiFiRSSI();

void webSocketEvent(WStype_t type, uint8_t * payload, size_t length) {
  if (type == WStype_TEXT) {
    StaticJsonDocument<200> doc;
    if (!deserializeJson(doc, payload)) {
      if (doc["cmd"] == "mute_buzzer") setMuteState(doc["value"]);
    }
  }
}

void initWebServer() {
  webSocket.begin(SERVER_IP, SERVER_PORT, "/?role=device");
  webSocket.onEvent(webSocketEvent);
  webSocket.setReconnectInterval(5000);
}

void loopWebServer() { webSocket.loop(); }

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
}`;

fs.writeFileSync(path.join(targetDir, 'config.h'), configH);
fs.writeFileSync(path.join(targetDir, 'Vidyut_Firmware.ino'), mainIno);
fs.writeFileSync(path.join(targetDir, 'sensor_handler.h'), sensorH);
fs.writeFileSync(path.join(targetDir, 'sensor_handler.cpp'), sensorCpp);
fs.writeFileSync(path.join(targetDir, 'alert_manager.h'), alertH);
fs.writeFileSync(path.join(targetDir, 'alert_manager.cpp'), alertCpp);
fs.writeFileSync(path.join(targetDir, 'wifi_manager.h'), wifiH);
fs.writeFileSync(path.join(targetDir, 'wifi_manager.cpp'), wifiCpp);
fs.writeFileSync(path.join(targetDir, 'web_server.h'), wsH);
fs.writeFileSync(path.join(targetDir, 'web_server.cpp'), wsCpp);

console.log('SUCCESS:' + targetDir + '|' + localIp);
