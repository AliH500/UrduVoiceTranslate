"""
Pipeline composition layer.

Each milestone adds a module to this package; `process` composes them into a
single call. `backend/ws.py` imports only `process` and `PipelineResult` from
here and stays untouched as stages are added.
"""

from .echo import process as _echo
from .types import PipelineResult


def process(frame: bytes) -> PipelineResult:
    return _echo(frame)


__all__ = ["PipelineResult", "process"]
