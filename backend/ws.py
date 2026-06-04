"""
WebSocket endpoint. Stays unchanged across milestones — all pipeline evolution
happens inside `backend/pipeline/`.

Protocol:
  - Binary frames in both directions.
  - Upstream: raw mono float32-le PCM at 16 kHz (capture worklet on the client).
  - Downstream: pipeline output audio (echo in Milestone 1; TTS later).
"""

import asyncio
import logging

from fastapi import APIRouter, WebSocket
from fastapi.websockets import WebSocketDisconnect

from .pipeline import process

logger = logging.getLogger(__name__)

router = APIRouter()

RECEIVE_TIMEOUT_SECONDS = 30.0


@router.websocket("/ws")
async def audio_ws(ws: WebSocket) -> None:
    await ws.accept()
    try:
        while True:
            try:
                frame = await asyncio.wait_for(
                    ws.receive_bytes(), timeout=RECEIVE_TIMEOUT_SECONDS
                )
            except asyncio.TimeoutError:
                logger.info("ws idle for %.0fs; closing", RECEIVE_TIMEOUT_SECONDS)
                await ws.close(code=1000)
                return

            result = process(frame)
            if result.audio:
                await ws.send_bytes(result.audio)
    except WebSocketDisconnect:
        return
