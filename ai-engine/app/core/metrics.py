import time
from collections import deque
from threading import Lock


class TelemetryCollector:
    """Tracks real execution telemetry for TinyFish, LLM calls, and Celery job timings."""

    def __init__(self) -> None:
        self._lock = Lock()
        self.tinyfish_success_count = 0
        self.tinyfish_failure_count = 0
        self.tinyfish_last_status = "IDLE"
        self.llm_calls = 0
        self.llm_failures = 0
        self.llm_latencies_ms: deque[float] = deque(maxlen=100)
        self.active_workers = 0

    def record_tinyfish(self, success: bool, status_label: str) -> None:
        with self._lock:
            if success:
                self.tinyfish_success_count += 1
            else:
                self.tinyfish_failure_count += 1
            self.tinyfish_last_status = status_label

    def record_llm(self, success: bool, latency_ms: float) -> None:
        with self._lock:
            self.llm_calls += 1
            if not success:
                self.llm_failures += 1
            self.llm_latencies_ms.append(round(latency_ms, 2))

    def worker_started(self) -> None:
        with self._lock:
            self.active_workers += 1

    def worker_finished(self) -> None:
        with self._lock:
            self.active_workers = max(0, self.active_workers - 1)

    def snapshot(self) -> dict:
        with self._lock:
            avg_llm = (
                round(sum(self.llm_latencies_ms) / len(self.llm_latencies_ms), 2)
                if self.llm_latencies_ms
                else 0.0
            )
            return {
                "tinyfish_success_count": self.tinyfish_success_count,
                "tinyfish_failure_count": self.tinyfish_failure_count,
                "tinyfish_connectivity": self.tinyfish_last_status,
                "llm_calls": self.llm_calls,
                "llm_failures": self.llm_failures,
                "llm_avg_latency_ms": avg_llm,
                "active_workers": self.active_workers,
                "captured_at": time.time(),
            }


telemetry = TelemetryCollector()
