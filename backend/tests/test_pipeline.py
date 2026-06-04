from backend.pipeline import PipelineResult, process


def test_echo_returns_pipeline_result_with_audio_intact():
    frame = b"\x00\x01\x02\x03" * 4096
    result = process(frame)
    assert isinstance(result, PipelineResult)
    assert result.audio == frame
    assert result.transcript == ""
    assert result.speaker_id is None
    assert result.loudness_db is None


def test_echo_handles_empty_frame():
    result = process(b"")
    assert isinstance(result, PipelineResult)
    assert result.audio == b""
