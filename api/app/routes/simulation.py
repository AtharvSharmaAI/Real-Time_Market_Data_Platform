from collections import deque
import json
import os
from pathlib import Path
import subprocess
import sys
import threading
from fastapi import APIRouter

router = APIRouter()

PROJECT_ROOT = Path(__file__).resolve().parents[3]
_gen_process: subprocess.Popen | None = None
_gen_logs: deque[str] = deque(maxlen=50)
_lock = threading.Lock()


def _stream_output(proc: subprocess.Popen) -> None:
    if not proc.stdout:
        return
    for line in proc.stdout:
        text = line.strip()
        if text:
            with _lock:
                _gen_logs.append(text)


def _load_chaos_results() -> dict:
    results = {}
    exp_dir = PROJECT_ROOT / "experiments"
    if not exp_dir.exists():
        return results
    for sub in sorted(exp_dir.iterdir()):
        res_file = sub / "results.json"
        if sub.is_dir() and res_file.exists():
            try:
                results[sub.name] = json.loads(res_file.read_text(encoding="utf-8"))
            except Exception:
                pass
    return results


@router.get("/status")
async def get_simulation_status():
    with _lock:
        running = _gen_process is not None and _gen_process.poll() is None
        logs = list(_gen_logs)
    return {
        "generator_running": running,
        "pid": _gen_process.pid if running and _gen_process else None,
        "recent_logs": logs,
        "chaos_results": _load_chaos_results(),
    }


@router.post("/start")
async def start_generator():
    global _gen_process
    with _lock:
        if _gen_process is not None and _gen_process.poll() is None:
            return {"status": "already_running", "pid": _gen_process.pid}

        _gen_logs.clear()
        env = os.environ.copy()
        env["PYTHONUNBUFFERED"] = "1"
        _gen_process = subprocess.Popen(
            [sys.executable, "-m", "generator.src.generator"],
            cwd=str(PROJECT_ROOT),
            stdout=subprocess.PIPE,
            stderr=subprocess.STDOUT,
            text=True,
            bufsize=1,
            env=env,
        )
        t = threading.Thread(target=_stream_output, args=(_gen_process,), daemon=True)
        t.start()
        return {"status": "started", "pid": _gen_process.pid}


@router.post("/stop")
async def stop_generator():
    global _gen_process
    with _lock:
        if _gen_process is None or _gen_process.poll() is not None:
            _gen_process = None
            return {"status": "not_running"}
        _gen_process.terminate()
        try:
            _gen_process.wait(timeout=3)
        except subprocess.TimeoutExpired:
            _gen_process.kill()
        _gen_process = None
        return {"status": "stopped"}


@router.post("/chaos")
async def run_chaos_experiments():
    proc = subprocess.run(
        [sys.executable, "-m", "chaos.runner"],
        cwd=str(PROJECT_ROOT),
        capture_output=True,
        text=True,
        timeout=60,
    )
    return {
        "status": "completed" if proc.returncode == 0 else "failed",
        "returncode": proc.returncode,
        "chaos_results": _load_chaos_results(),
    }
