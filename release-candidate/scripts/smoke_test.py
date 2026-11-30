import os
import urllib.request
import json

base = os.getenv("SMOKE_BASE_URL", "http://localhost:8000").rstrip("/")
for path in ("/", "/health/live", "/health/ready"):
    with urllib.request.urlopen(base + path, timeout=10) as response:
        if response.status != 200:
            raise RuntimeError(f"{path}: {response.status}")
        if path.startswith("/health/"):
            payload = json.load(response)
            if payload.get("status") not in ("ok", "ready", "healthy"):
                raise RuntimeError(f"{path}: unhealthy")
        print(f"PASS {path}")
