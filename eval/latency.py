import time
import numpy as np


def measure_latency(screener, queries):
    times_ms = []
    for q in queries:
        t0 = time.perf_counter()
        screener.screen(q)
        times_ms.append((time.perf_counter() - t0) * 1000.0)
    arr = np.asarray(times_ms)
    return {"n": len(queries), "median_ms": float(np.median(arr)),
            "p95_ms": float(np.percentile(arr, 95)), "max_ms": float(arr.max())}
