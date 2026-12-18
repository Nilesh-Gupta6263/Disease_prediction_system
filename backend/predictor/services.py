from functools import lru_cache
from pathlib import Path
import joblib
import numpy as np


ARTIFACT = Path(__file__).resolve().parent.parent/'ml' / \
    'saved_models'/'disease_model.joblib'


class DiseasePredictor:
    def __init__(self, artifact):
        self.artifact = artifact
        self.symptoms = artifact.get('features', []) if artifact else []
        self.available = bool(artifact)

    def predict(self, symptoms):
        normalized = list(dict.fromkeys(
            s.strip().lower().replace(' ', '_') for s in symptoms))
        unknown = sorted(set(normalized)-set(self.symptoms))
        if unknown:
            raise ValueError('Unsupported symptoms: '+', '.join(unknown))
        if len(normalized) < 2:
            raise ValueError('Select at least two supported symptoms.')
        row = np.zeros((1, len(self.symptoms)), dtype=np.uint8)
        index = {s: i for i, s in enumerate(self.symptoms)}
        for s in normalized:
            row[0, index[s]] = 1
        model = self.artifact['model']
        labels = self.artifact['labels']
        if hasattr(model, 'predict_proba'):
            scores = model.predict_proba(row)[0]
        elif hasattr(model, 'decision_function'):
            raw = np.asarray(model.decision_function(row)).reshape(-1)
            scores = raw-raw.min()+1e-9
            scores = scores/scores.sum()
        else:
            scores = np.ones(len(labels))
        order = np.argsort(scores)[::-1][:3]
        ranked = [{'disease': str(labels[i]), 'score': round(
            float(scores[i]), 4)} for i in order]
        return {'prediction': ranked[0]['disease'], 'candidates': ranked, 'symptoms': normalized, 'model_version': self.artifact.get('model_version', '1.0'), 'score_note': 'Ranking scores are not necessarily calibrated probabilities or clinical confidence.'}


@lru_cache(maxsize=1)
def get_predictor(): return DiseasePredictor(
    joblib.load(ARTIFACT) if ARTIFACT.exists() else None)
