"""Train and evaluate ScamRadar's multilingual TF-IDF + Logistic Regression baseline."""

from __future__ import annotations

import json
from datetime import datetime, timezone
from pathlib import Path

import joblib
import numpy as np
import pandas as pd
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import (
    accuracy_score,
    classification_report,
    confusion_matrix,
    f1_score,
    precision_score,
    recall_score,
    roc_auc_score,
)
from sklearn.model_selection import StratifiedKFold, cross_val_score, train_test_split
from sklearn.pipeline import FeatureUnion

from preprocess import preprocess_text

BASE_DIR = Path(__file__).resolve().parent
DATA_PATH = BASE_DIR / "data" / "scam_dataset.csv"
ARTIFACTS_DIR = BASE_DIR / "artifacts"


def build_vectorizer() -> FeatureUnion:
    """Combine word and character n-grams to capture English, Hindi, and Hinglish patterns."""
    word_vec = TfidfVectorizer(
        ngram_range=(1, 2),
        min_df=1,
        max_features=8000,
        sublinear_tf=True,
        token_pattern=r"(?u)\b[\w\u0900-\u097F]+\b",
    )
    char_vec = TfidfVectorizer(
        analyzer="char_wb",
        ngram_range=(3, 5),
        min_df=2,
        max_features=12000,
        sublinear_tf=True,
    )
    return FeatureUnion([("word", word_vec), ("char", char_vec)])


def train_and_evaluate() -> dict:
    ARTIFACTS_DIR.mkdir(parents=True, exist_ok=True)
    df = pd.read_csv(DATA_PATH)
    df = df.dropna(subset=["text", "label"]).drop_duplicates(subset=["text"]).reset_index(drop=True)
    df["clean_text"] = df["text"].astype(str).apply(preprocess_text)

    X = df["clean_text"].values
    y = df["label"].astype(int).values
    languages = df["language"].astype(str).values

    X_train, X_test, y_train, y_test, lang_train, lang_test = train_test_split(
        X,
        y,
        languages,
        test_size=0.25,
        random_state=42,
        stratify=y,
    )

    vectorizer = build_vectorizer()
    X_train_vec = vectorizer.fit_transform(X_train)
    X_test_vec = vectorizer.transform(X_test)

    classifier = LogisticRegression(
        C=2.0,
        max_iter=1000,
        class_weight="balanced",
        random_state=42,
    )
    classifier.fit(X_train_vec, y_train)

    y_pred = classifier.predict(X_test_vec)
    y_prob = classifier.predict_proba(X_test_vec)[:, 1]

    cm = confusion_matrix(y_test, y_pred)
    tn, fp, fn, tp = cm.ravel().tolist()

    # 5-fold stratified CV on full dataset using fresh pipeline vectorization inside fold loop
    skf = StratifiedKFold(n_splits=5, shuffle=True, random_state=42)
    cv_f1_scores: list[float] = []
    for train_idx, val_idx in skf.split(X, y):
        fold_vec = build_vectorizer()
        X_tr = fold_vec.fit_transform(X[train_idx])
        X_va = fold_vec.transform(X[val_idx])
        fold_clf = LogisticRegression(C=2.0, max_iter=1000, class_weight="balanced", random_state=42)
        fold_clf.fit(X_tr, y[train_idx])
        preds = fold_clf.predict(X_va)
        cv_f1_scores.append(float(f1_score(y[val_idx], preds)))

    per_language = {}
    for lang in sorted(set(lang_test)):
        mask = lang_test == lang
        if int(mask.sum()) > 0:
            per_language[lang] = {
                "samples": int(mask.sum()),
                "accuracy": round(float(accuracy_score(y_test[mask], y_pred[mask])), 4),
                "f1_score": round(float(f1_score(y_test[mask], y_pred[mask], zero_division=0)), 4),
            }

    # Extract top informative word features for explainability inspection
    word_vectorizer = vectorizer.transformer_list[0][1]
    word_feature_names = word_vectorizer.get_feature_names_out()
    word_coefs = classifier.coef_[0][: len(word_feature_names)]
    top_scam_idx = np.argsort(word_coefs)[-20:][::-1]
    top_safe_idx = np.argsort(word_coefs)[:20]

    # Refit final model on full dataset after reporting honest holdout & CV metrics
    final_vectorizer = build_vectorizer()
    X_all_vec = final_vectorizer.fit_transform(X)
    final_classifier = LogisticRegression(
        C=2.0,
        max_iter=1000,
        class_weight="balanced",
        random_state=42,
    )
    final_classifier.fit(X_all_vec, y)

    joblib.dump(final_classifier, ARTIFACTS_DIR / "model.joblib")
    joblib.dump(final_vectorizer, ARTIFACTS_DIR / "vectorizer.joblib")

    metrics = {
        "model_type": "TF-IDF (Word 1-2 + CharWB 3-5) + Logistic Regression",
        "evaluated_at": datetime.now(timezone.utc).isoformat(),
        "dataset": {
            "total_samples": int(len(df)),
            "scam_samples": int((y == 1).sum()),
            "legitimate_samples": int((y == 0).sum()),
            "train_samples": int(len(X_train)),
            "test_samples": int(len(X_test)),
            "languages": df["language"].value_counts().to_dict(),
            "categories": df["category"].value_counts().to_dict(),
        },
        "holdout_metrics": {
            "accuracy": round(float(accuracy_score(y_test, y_pred)), 4),
            "precision": round(float(precision_score(y_test, y_pred, zero_division=0)), 4),
            "recall": round(float(recall_score(y_test, y_pred, zero_division=0)), 4),
            "f1_score": round(float(f1_score(y_test, y_pred, zero_division=0)), 4),
            "roc_auc": round(float(roc_auc_score(y_test, y_prob)), 4),
            "confusion_matrix": {
                "matrix": cm.tolist(),
                "tn": tn,
                "fp": fp,
                "fn": fn,
                "tp": tp,
            },
        },
        "cross_validation_5fold": {
            "mean_f1": round(float(np.mean(cv_f1_scores)), 4),
            "std_f1": round(float(np.std(cv_f1_scores)), 4),
            "fold_f1_scores": [round(s, 4) for s in cv_f1_scores],
        },
        "per_language_holdout": per_language,
        "top_scam_indicators": [
            {"feature": str(word_feature_names[i]), "weight": round(float(word_coefs[i]), 4)}
            for i in top_scam_idx
        ],
        "top_safe_indicators": [
            {"feature": str(word_feature_names[i]), "weight": round(float(word_coefs[i]), 4)}
            for i in top_safe_idx
        ],
    }

    metadata = {
        "model_name": "scamradar-tfidf-logreg",
        "version": "1.0.0",
        "trained_at": metrics["evaluated_at"],
        "languages": ["en", "hi", "hinglish"],
        "labels": {"0": "Legitimate", "1": "Scam"},
        "limitations": (
            "Baseline statistical classifier trained on curated multilingual examples. "
            "Must be combined with rule, URL, and UPI checks; novel or adversarial scams may evade detection."
        ),
    }

    (ARTIFACTS_DIR / "metrics.json").write_text(json.dumps(metrics, indent=2), encoding="utf-8")
    (ARTIFACTS_DIR / "metadata.json").write_text(json.dumps(metadata, indent=2), encoding="utf-8")

    print("=== ScamRadar ML Baseline Evaluation ===")
    print(f"Dataset samples: {len(df)} (Scam: {(y == 1).sum()}, Legitimate: {(y == 0).sum()})")
    print(f"Holdout Accuracy : {metrics['holdout_metrics']['accuracy']:.4f}")
    print(f"Holdout Precision: {metrics['holdout_metrics']['precision']:.4f}")
    print(f"Holdout Recall   : {metrics['holdout_metrics']['recall']:.4f}")
    print(f"Holdout F1-Score : {metrics['holdout_metrics']['f1_score']:.4f}")
    print(f"Holdout ROC-AUC  : {metrics['holdout_metrics']['roc_auc']:.4f}")
    print(f"5-Fold CV Mean F1: {metrics['cross_validation_5fold']['mean_f1']:.4f} +/- {metrics['cross_validation_5fold']['std_f1']:.4f}")
    print(f"Confusion Matrix : TN={tn}, FP={fp}, FN={fn}, TP={tp}")
    print("\nClassification Report (Holdout):")
    print(classification_report(y_test, y_pred, target_names=["Legitimate", "Scam"], zero_division=0))
    return metrics


if __name__ == "__main__":
    train_and_evaluate()
