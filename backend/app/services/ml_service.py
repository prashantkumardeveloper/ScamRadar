"""Reusable ML prediction service wrapping trained TF-IDF + Logistic Regression artifacts."""

from __future__ import annotations

import json
import logging
import sys
from pathlib import Path
from typing import Any

import joblib
import numpy as np

from app.core.config import PROJECT_ROOT, get_settings

logger = logging.getLogger(__name__)

# Ensure ml/preprocess.py is importable
ML_DIR = PROJECT_ROOT / "ml"
if str(ML_DIR) not in sys.path:
    sys.path.insert(0, str(ML_DIR))

from preprocess import preprocess_text  # noqa: E402


class MLPredictionService:
    def __init__(self) -> None:
        self._model = None
        self._vectorizer = None
        self._metadata: dict[str, Any] = {}
        self._metrics: dict[str, Any] = {}
        self._loaded = False

    def load(self, force: bool = False) -> bool:
        if self._loaded and not force:
            return self._model is not None and self._vectorizer is not None

        self._loaded = True
        settings = get_settings()
        model_path = Path(settings.ML_MODEL_PATH)
        vec_path = Path(settings.ML_VECTORIZER_PATH)
        meta_path = Path(settings.ML_METADATA_PATH)
        metrics_path = Path(settings.ML_METRICS_PATH)

        if not model_path.exists() or not vec_path.exists():
            logger.warning("ML artifacts missing (%s, %s). Limited rule-based mode active.", model_path, vec_path)
            self._model = None
            self._vectorizer = None
            return False

        try:
            self._model = joblib.load(model_path)
            self._vectorizer = joblib.load(vec_path)
            if meta_path.exists():
                self._metadata = json.loads(meta_path.read_text(encoding="utf-8"))
            if metrics_path.exists():
                self._metrics = json.loads(metrics_path.read_text(encoding="utf-8"))
            return True
        except Exception as exc:
            logger.exception("Failed to load ML artifacts: %s", exc)
            self._model = None
            self._vectorizer = None
            return False

    @property
    def is_available(self) -> bool:
        return self.load()

    def get_metrics(self) -> dict[str, Any]:
        self.load()
        return self._metrics

    def get_metadata(self) -> dict[str, Any]:
        self.load()
        return self._metadata

    def predict(self, text: str) -> dict[str, Any]:
        """Return scam probability and top contributing word n-grams, or unavailable status."""
        if not self.load():
            return {
                "ml_available": False,
                "scam_probability": None,
                "model_name": None,
                "top_indicators": [],
            }

        clean = preprocess_text(text)
        if not clean:
            return {
                "ml_available": True,
                "scam_probability": 0.0,
                "model_name": self._metadata.get("model_name", "scamradar-tfidf-logreg"),
                "top_indicators": [],
            }

        features = self._vectorizer.transform([clean])
        prob = float(self._model.predict_proba(features)[0][1])

        # Compute per-feature contributions from the word vectorizer slice
        top_indicators: list[dict[str, Any]] = []
        try:
            word_vec = self._vectorizer.transformer_list[0][1]
            word_names = word_vec.get_feature_names_out()
            word_count = len(word_names)
            word_x = features[0, :word_count].toarray()[0]
            word_coefs = self._model.coef_[0][:word_count]
            contrib = word_x * word_coefs
            nonzero_idx = np.where(contrib > 0.01)[0]
            sorted_idx = nonzero_idx[np.argsort(contrib[nonzero_idx])[::-1]][:6]
            top_indicators = [
                {
                    "token": str(word_names[i]),
                    "contribution": round(float(contrib[i]), 4),
                }
                for i in sorted_idx
            ]
        except Exception:
            top_indicators = []

        return {
            "ml_available": True,
            "scam_probability": round(prob, 4),
            "model_name": self._metadata.get("model_name", "scamradar-tfidf-logreg"),
            "top_indicators": top_indicators,
        }


ml_service = MLPredictionService()
