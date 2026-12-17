"""QR Code decoding service using OpenCV and Pillow without ever executing payloads."""

from __future__ import annotations

import io
from typing import Any

import cv2
import numpy as np
from PIL import Image


def decode_qr_bytes(image_bytes: bytes) -> dict[str, Any]:
    """Decode QR code payload from raw image bytes safely."""
    try:
        pil_img = Image.open(io.BytesIO(image_bytes)).convert("RGB")
    except Exception as exc:
        return {"decoded": False, "error": f"Invalid image file: {exc}"}

    np_img = np.array(pil_img)
    bgr_img = cv2.cvtColor(np_img, cv2.COLOR_RGB2BGR)
    detector = cv2.QRCodeDetector()

    data, _, _ = detector.detectAndDecode(bgr_img)
    if not data:
        # Retry on upscaled grayscale image for small/low-res QR uploads
        gray = cv2.cvtColor(bgr_img, cv2.COLOR_BGR2GRAY)
        upscaled = cv2.resize(gray, None, fx=2.0, fy=2.0, interpolation=cv2.INTER_CUBIC)
        data, _, _ = detector.detectAndDecode(upscaled)

    if not data:
        return {
            "decoded": False,
            "error": "No readable QR code found in the uploaded image. Try a clearer, cropped image.",
        }

    payload = data.strip()
    lowered = payload.lower()
    if lowered.startswith("upi://"):
        payload_type = "upi"
    elif lowered.startswith(("http://", "https://")):
        payload_type = "url"
    else:
        payload_type = "text"

    return {
        "decoded": True,
        "payload": payload,
        "payload_type": payload_type,
    }
