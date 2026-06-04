"""Milestone 1: pass-through echo. No ML; returns the input frame unchanged."""

from .types import PipelineResult


def process(frame: bytes) -> PipelineResult:
    return PipelineResult(
        audio=frame,
        transcript="",
        speaker_id=None,
        loudness_db=None,
    )
