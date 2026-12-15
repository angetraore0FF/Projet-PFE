import os

EVE_LOG_PATH = os.getenv("SURICATA_EVE_PATH", "/var/log/suricata/eve.json")
WINDOW_SECONDS = int(os.getenv("IDS_WINDOW_SECONDS", "60"))
MIN_EVENTS_TO_EMIT = int(os.getenv("IDS_MIN_EVENTS", "1"))
BACKEND_INGEST_URL = os.getenv("BACKEND_INGEST_URL", "http://localhost:8000/api/v1/incidents/ingest")
FALLBACK_OUTPUT_FILE = os.getenv("IDS_FALLBACK_FILE", "ids-suricata/samples/emitted_incidents.jsonl")