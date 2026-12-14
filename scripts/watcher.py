"""
Radiology Platform - Folder watcher

Watches a folder for new DICOM files and uploads each one to the
backend /api/dicom/auto-ingest endpoint. Designed to run on the
scanner PC (or any always-on machine) with no browser involved.

Run:
    python scripts\\watcher.py
Stop:
    Ctrl + C
"""

import configparser
import logging
import shutil
import sys
import time
from datetime import datetime
from pathlib import Path

import requests


SCRIPT_DIR = Path(__file__).resolve().parent
CONFIG_PATH = SCRIPT_DIR / "watcher_config.ini"
LOG_PATH = SCRIPT_DIR / "watcher.log"


def load_config() -> configparser.ConfigParser:
    if not CONFIG_PATH.exists():
        print(f"ERROR: config file not found: {CONFIG_PATH}")
        sys.exit(2)
    cfg = configparser.ConfigParser()
    cfg.read(CONFIG_PATH)
    if "watcher" not in cfg:
        print("ERROR: [watcher] section missing in config.")
        sys.exit(2)
    return cfg


def setup_logging() -> None:
    logging.basicConfig(
        level=logging.INFO,
        format="%(asctime)s  %(levelname)-7s  %(message)s",
        datefmt="%Y-%m-%d %H:%M:%S",
        handlers=[
            logging.FileHandler(LOG_PATH, encoding="utf-8"),
            logging.StreamHandler(sys.stdout),
        ],
    )


def ensure_folder(path: Path) -> None:
    path.mkdir(parents=True, exist_ok=True)


def is_stable(path: Path, seconds: int) -> bool:
    """Return True when the file size has been stable for `seconds`."""
    try:
        s1 = path.stat().st_size
    except OSError:
        return False
    time.sleep(seconds)
    try:
        s2 = path.stat().st_size
    except OSError:
        return False
    return s1 == s2 and s1 > 0


def timestamp() -> str:
    return datetime.now().strftime("%Y%m%d-%H%M%S")


def upload_file(
    file_path: Path,
    backend_url: str,
    api_key: str,
    timeout: int,
    retries: int,
    retry_delay: int,
) -> tuple[str, str]:
    """
    Upload a file. Returns (outcome, message) where outcome is one of:
      "processed"  -> server accepted the file
      "unmatched"  -> server rejected it (422: no matching patient)
      "failed"     -> network / server error after retries
    """
    url = backend_url.rstrip("/") + "/api/dicom/auto-ingest"
    headers = {"X-API-Key": api_key}

    last_error = "unknown error"
    for attempt in range(1, retries + 1):
        try:
            with open(file_path, "rb") as f:
                files = {"file": (file_path.name, f, "application/dicom")}
                r = requests.post(url, headers=headers, files=files, timeout=timeout)
        except requests.RequestException as e:
            last_error = f"network error: {e}"
            logging.warning("  attempt %d/%d failed: %s", attempt, retries, last_error)
            time.sleep(retry_delay)
            continue

        if r.status_code == 200:
            return ("processed", r.text[:300])
        if r.status_code == 422:
            return ("unmatched", r.text[:300])
        if r.status_code == 401:
            # Wrong API key - no point retrying
            return ("failed", "401 unauthorized: " + r.text[:300])

        last_error = f"HTTP {r.status_code}: {r.text[:200]}"
        logging.warning("  attempt %d/%d failed: %s", attempt, retries, last_error)
        time.sleep(retry_delay)

    return ("failed", last_error)


def move_to(folder: Path, src: Path) -> Path:
    ensure_folder(folder)
    dest = folder / f"{src.stem}__{timestamp()}{src.suffix}"
    shutil.move(str(src), str(dest))
    return dest


def main() -> None:
    setup_logging()
    cfg = load_config()
    section = cfg["watcher"]

    watch_folder = Path(section.get("WatchFolder", r"C:\DICOM_IN"))
    backend_url = section.get("BackendURL", "http://127.0.0.1:8010")
    api_key = section.get("ApiKey", "").strip()
    poll_seconds = section.getint("PollSeconds", fallback=3)
    stable_seconds = section.getint("StableSeconds", fallback=2)
    timeout = section.getint("TimeoutSeconds", fallback=60)
    retries = section.getint("Retries", fallback=3)
    retry_delay = section.getint("RetryDelaySeconds", fallback=5)

    processed_folder = Path(section.get("ProcessedFolder", str(watch_folder.parent / "DICOM_PROCESSED")))
    unmatched_folder = Path(section.get("UnmatchedFolder", str(watch_folder.parent / "DICOM_UNMATCHED")))
    failed_folder    = Path(section.get("FailedFolder",    str(watch_folder.parent / "DICOM_FAILED")))

    if not api_key:
        logging.error("ApiKey is empty in %s. Set it to match AUTO_INGEST_API_KEY in the backend.", CONFIG_PATH)
        sys.exit(2)

    for f in (watch_folder, processed_folder, unmatched_folder, failed_folder):
        ensure_folder(f)

    logging.info("Radiology Platform - DICOM folder watcher started")
    logging.info("  Watch folder   : %s", watch_folder)
    logging.info("  Backend        : %s", backend_url)
    logging.info("  Processed to   : %s", processed_folder)
    logging.info("  Unmatched to   : %s", unmatched_folder)
    logging.info("  Failed to      : %s", failed_folder)
    logging.info("  Poll every     : %d s", poll_seconds)
    logging.info("Press Ctrl+C to stop.")

    try:
        while True:
            candidates = [
                p for p in watch_folder.iterdir()
                if p.is_file() and not p.name.startswith(".")
            ]

            for p in candidates:
                logging.info("New file: %s (%d bytes)", p.name, p.stat().st_size)

                if not is_stable(p, stable_seconds):
                    logging.info("  still being written; will retry next poll")
                    continue

                outcome, msg = upload_file(
                    p, backend_url, api_key, timeout, retries, retry_delay
                )

                if outcome == "processed":
                    dest = move_to(processed_folder, p)
                    logging.info("  OK       -> %s", dest.name)
                elif outcome == "unmatched":
                    dest = move_to(unmatched_folder, p)
                    logging.warning("  UNMATCHED-> %s  (%s)", dest.name, msg)
                else:
                    dest = move_to(failed_folder, p)
                    logging.error("  FAILED   -> %s  (%s)", dest.name, msg)

            time.sleep(poll_seconds)

    except KeyboardInterrupt:
        logging.info("Stopped by user.")
    except Exception as e:
        logging.exception("Fatal error: %s", e)
        sys.exit(1)


if __name__ == "__main__":
    main()

