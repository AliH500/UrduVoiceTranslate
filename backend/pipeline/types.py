from dataclasses import dataclass


@dataclass
class PipelineResult:
    audio: bytes
    transcript: str
    speaker_id: int | None
    loudness_db: float | None
