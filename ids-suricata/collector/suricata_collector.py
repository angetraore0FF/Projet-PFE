import json
import time
from datetime import datetime, timezone
from typing import Dict, Any, List
import urllib.request
import urllib.error

from config import (
    EVE_LOG_PATH,
    WINDOW_SECONDS,
    MIN_EVENTS_TO_EMIT,
    BACKEND_INGEST_URL,
    FALLBACK_OUTPUT_FILE,
)


class AlertAggregator:
    def __init__(self, window_seconds: int = 60, min_events: int = 1):
        self.window_seconds = window_seconds
        self.min_events = min_events
        self.buckets: Dict[str, Dict[str, Any]] = {}

    def _make_key(self, alert_data: Dict[str, Any]) -> str:
        return (
            f"{alert_data.get('src_ip')}|"
            f"{alert_data.get('dest_ip')}|"
            f"{alert_data.get('dest_port')}|"
            f"{alert_data.get('signature')}"
        )

    def add_alert(self, raw_event: Dict[str, Any], now_ts: float) -> None:
        alert = raw_event.get("alert", {})
        normalized = {
            "timestamp": raw_event.get("timestamp", datetime.now(timezone.utc).isoformat()),
            "src_ip": raw_event.get("src_ip", "0.0.0.0"),
            "src_port": raw_event.get("src_port", 0),
            "dest_ip": raw_event.get("dest_ip", "0.0.0.0"),
            "dest_port": raw_event.get("dest_port", 0),
            "proto": raw_event.get("proto", "TCP"),
            "signature": alert.get("signature", "Unknown Signature"),
            "sid": alert.get("signature_id", 0),
            "category": alert.get("category", "Attempted Information Leak"),
        }

        key = self._make_key(normalized)
        bucket = self.buckets.get(key)

        if not bucket or (now_ts - bucket["window_start"]) > self.window_seconds:
            self.buckets[key] = {
                "window_start": now_ts,
                "last_seen": now_ts,
                "first_timestamp": normalized["timestamp"],
                "last_timestamp": normalized["timestamp"],
                "source_ip": normalized["src_ip"],
                "target_ip": normalized["dest_ip"],
                "port": normalized["dest_port"],
                "protocol": normalized["proto"],
                "signature": normalized["signature"],
                "sid": normalized["sid"],
                "category": normalized["category"],
                "event_count": 1,
                "raw_samples": [raw_event],
            }
        else:
            bucket["last_seen"] = now_ts
            bucket["last_timestamp"] = normalized["timestamp"]
            bucket["event_count"] += 1
            if len(bucket["raw_samples"]) < 10:
                bucket["raw_samples"].append(raw_event)

    def flush_expired(self, now_ts: float) -> List[Dict[str, Any]]:
        ready: List[Dict[str, Any]] = []
        expired_keys = [
            k for k, b in self.buckets.items()
            if (now_ts - b["window_start"]) >= self.window_seconds
        ]
        for k in expired_keys:
            bucket = self.buckets.pop(k)
            if bucket["event_count"] >= self.min_events:
                ready.append({
                    "timestamp": bucket["last_timestamp"],
                    "window_seconds": self.window_seconds,
                    "source_ip": bucket["source_ip"],
                    "target_ip": bucket["target_ip"],
                    "port": bucket["port"],
                    "protocol": bucket["protocol"],
                    "signature": bucket["signature"],
                    "sid": bucket["sid"],
                    "category": bucket["category"],
                    "event_count": bucket["event_count"],
                    "raw_events": bucket["raw_samples"],
                    "source_module": "suricata-ids",
                })
        return ready


def send_incident(payload: Dict[str, Any]) -> None:
    data = json.dumps(payload).encode("utf-8")
    req = urllib.request.Request(
        BACKEND_INGEST_URL,
        data=data,
        headers={"Content-Type": "application/json"},
        method="POST",
    )
    try:
        with urllib.request.urlopen(req, timeout=3) as resp:
            print(f"[OK] Incident envoyé ({payload['signature']} x{payload['event_count']}) -> HTTP {resp.status}")
    except urllib.error.URLError:
        with open(FALLBACK_OUTPUT_FILE, "a", encoding="utf-8") as f:
            f.write(json.dumps(payload) + "\n")
        print(f"[SAVE] Backend indisponible, incident enregistré dans {FALLBACK_OUTPUT_FILE}")


def tail_eve_json(file_path: str) -> None:
    aggregator = AlertAggregator(window_seconds=WINDOW_SECONDS, min_events=MIN_EVENTS_TO_EMIT)
    print(f"[IDS] Surveillance de {file_path} (fenêtre={WINDOW_SECONDS}s)...")

    with open(file_path, "r", encoding="utf-8") as f:
        f.seek(0, 2)
        while True:
            line = f.readline()
            now_ts = time.time()
            if not line:
                for incident in aggregator.flush_expired(now_ts):
                    send_incident(incident)
                time.sleep(0.5)
                continue

            try:
                event = json.loads(line)
            except json.JSONDecodeError:
                continue

            if event.get("event_type") == "alert":
                aggregator.add_alert(event, now_ts)

            for incident in aggregator.flush_expired(now_ts):
                send_incident(incident)


if __name__ == "__main__":
    tail_eve_json(EVE_LOG_PATH)