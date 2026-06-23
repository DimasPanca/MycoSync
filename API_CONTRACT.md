# MycoSync IoT API Contract

This document describes the complete interface between the MycoSync cloud backend and edge devices (Raspberry Pi, OrangePi, ESP32, etc.).

---

## MQTT Broker

| Field | Value |
|---|---|
| Broker | HiveMQ Cloud (shared) |
| Protocol | MQTT 3.1.1 over TLS (port 8883) |
| Authentication | Username + Password (provided per device registration) |
| QoS | 1 (at least once) for all critical messages |

---

## Topic Structure

```
mycosync/{org_id}/kumbung/{device_id}/sensors    ← device PUBLISHES here
mycosync/{org_id}/kumbung/{device_id}/status     ← device PUBLISHES here
mycosync/{org_id}/kumbung/{device_id}/commands   ← device SUBSCRIBES here
```

- `{org_id}` — organization UUID, provided at device registration
- `{device_id}` — your device's `deviceId` string (set during kumbung registration in the web app)

---

## Message 1: Sensor Reading

**Topic:** `mycosync/{org_id}/kumbung/{device_id}/sensors`  
**Direction:** Edge → Cloud  
**Interval:** Every 3 minutes (180 seconds) recommended  
**QoS:** 1  

```json
{
  "deviceId": "kumbung-a1-rpi",
  "temperature": 26.4,
  "humidity": 87.2,
  "co2Ppm": 820,
  "moisture": 62.1,
  "raw": {
    "sensor_board_temp": 28.1,
    "battery_mv": 3800
  }
}
```

| Field | Type | Required | Unit | Notes |
|---|---|---|---|---|
| `deviceId` | string | ✅ | — | Must match `deviceId` in web app |
| `temperature` | number | ❌ | °C | 1 decimal place |
| `humidity` | number | ❌ | % RH | 1 decimal place |
| `co2Ppm` | integer | ❌ | ppm | Whole number |
| `moisture` | number | ❌ | % | Substrate moisture |
| `raw` | object | ❌ | — | Any extra data for debugging |

---

## Message 2: Actuator Status Report

**Topic:** `mycosync/{org_id}/kumbung/{device_id}/status`  
**Direction:** Edge → Cloud  
**Send when:** After executing any command, or as heartbeat every 5 minutes  
**QoS:** 1  

```json
{
  "deviceId": "kumbung-a1-rpi",
  "fogger": true,
  "fan": false,
  "exhaust": true,
  "light": false,
  "commandId": "550e8400-e29b-41d4-a716-446655440000"
}
```

| Field | Type | Required | Notes |
|---|---|---|---|
| `deviceId` | string | ✅ | |
| `fogger` | boolean | ✅ | Current fogger state |
| `fan` | boolean | ✅ | Current fan state |
| `exhaust` | boolean | ✅ | Current exhaust state |
| `light` | boolean | ✅ | Current light state |
| `commandId` | string | ❌ | Echo back the command ID you just executed |

---

## Message 3: Actuator Command (received by edge)

**Topic:** `mycosync/{org_id}/kumbung/{device_id}/commands`  
**Direction:** Cloud → Edge  
**QoS:** 1  

```json
{
  "commandId": "550e8400-e29b-41d4-a716-446655440000",
  "actuator": "fogger",
  "state": true,
  "issuedAt": 1720000000000,
  "timeoutMs": 30000
}
```

| Field | Type | Notes |
|---|---|---|
| `commandId` | string UUID | Echo this back in your status report |
| `actuator` | `"fogger"` \| `"fan"` \| `"exhaust"` \| `"light"` | |
| `state` | boolean | `true` = ON, `false` = OFF |
| `issuedAt` | number | Unix timestamp in ms |
| `timeoutMs` | number | Abort execution if this many ms have elapsed since `issuedAt` |

**Edge device MUST:**
1. Execute the command within `timeoutMs` milliseconds
2. Publish an actuator status report to `/status` after execution, including the `commandId`

---

## HiveMQ Webhook Configuration

Configure HiveMQ Cloud Data Integration → Webhook:

| Setting | Value |
|---|---|
| URL | `https://your-vercel-url.vercel.app/api/iot/ingest` |
| Method | POST |
| Topic filter | `mycosync/#` |
| Header | `X-Webhook-Secret: {IOT_WEBHOOK_SECRET value}` |
| Payload encoding | Base64 |

---

## Direct POST Fallback (no HiveMQ webhook)

Edge devices can also POST directly to the ingest endpoint:

```
POST https://your-app.vercel.app/api/iot/ingest
Content-Type: application/json
X-Webhook-Secret: {IOT_WEBHOOK_SECRET}

{
  "topic": "mycosync/{org_id}/kumbung/{device_id}/sensors",
  "deviceId": "kumbung-a1-rpi",
  "temperature": 26.4,
  "humidity": 87.2,
  "co2Ppm": 820,
  "moisture": 62.1
}
```

---

## Sensor Thresholds

The alert engine auto-generates alerts when values go out of range:

| Parameter | Incubation | Fruiting | Unit |
|---|---|---|---|
| Temperature | 22–28 | 24–28 | °C |
| Humidity | 70–85 | 80–95 | % |
| CO₂ | 0–3000 | 0–1200 | ppm |
| Substrate Moisture | 60–65 | 60–65 | % |

---

## Edge Device Sample Code (Python / RPi)

```python
import paho.mqtt.client as mqtt
import json
import time
import random  # replace with real sensor reads

ORG_ID = "your-org-uuid"
DEVICE_ID = "kumbung-a1-rpi"
BROKER = "your-hivemq-cluster.s1.eu.hivemq.cloud"
PORT = 8883
USERNAME = "your-hivemq-username"
PASSWORD = "your-hivemq-password"

SENSOR_TOPIC = f"mycosync/{ORG_ID}/kumbung/{DEVICE_ID}/sensors"
STATUS_TOPIC = f"mycosync/{ORG_ID}/kumbung/{DEVICE_ID}/status"
COMMAND_TOPIC = f"mycosync/{ORG_ID}/kumbung/{DEVICE_ID}/commands"

# Actuator state
actuators = {"fogger": False, "fan": False, "exhaust": False, "light": False}

def on_connect(client, userdata, flags, rc):
    print(f"Connected: {rc}")
    client.subscribe(COMMAND_TOPIC, qos=1)

def on_message(client, userdata, msg):
    cmd = json.loads(msg.payload)
    actuator = cmd.get("actuator")
    state = cmd.get("state")
    command_id = cmd.get("commandId")
    issued_at = cmd.get("issuedAt", 0)
    timeout_ms = cmd.get("timeoutMs", 30000)

    # Check timeout
    if (time.time() * 1000 - issued_at) > timeout_ms:
        print(f"Command {command_id} timed out, skipping")
        return

    if actuator in actuators:
        actuators[actuator] = state
        # TODO: actually toggle GPIO here

    # Report back
    status = {"deviceId": DEVICE_ID, "commandId": command_id, **actuators}
    client.publish(STATUS_TOPIC, json.dumps(status), qos=1)

def publish_sensors(client):
    payload = {
        "deviceId": DEVICE_ID,
        "temperature": round(random.uniform(24, 28), 1),  # replace with real
        "humidity": round(random.uniform(80, 92), 1),
        "co2Ppm": random.randint(700, 1100),
        "moisture": round(random.uniform(60, 65), 1),
    }
    client.publish(SENSOR_TOPIC, json.dumps(payload), qos=1)
    print(f"Published sensors: {payload}")

client = mqtt.Client(client_id=f"mycosync-edge-{DEVICE_ID}")
client.username_pw_set(USERNAME, PASSWORD)
client.tls_set()
client.on_connect = on_connect
client.on_message = on_message

client.connect(BROKER, PORT)
client.loop_start()

while True:
    publish_sensors(client)
    time.sleep(180)  # every 3 minutes
```

---

## Error Handling

| HTTP Status | Meaning |
|---|---|
| 200 | Data received and saved |
| 401 | Missing or wrong `X-Webhook-Secret` |
| 404 | Device ID not registered in the system |
| 400 | Malformed JSON or missing required fields |
| 502 | MQTT broker unreachable (command endpoint) |
