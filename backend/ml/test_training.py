
import unittest
import tempfile
from pathlib import Path

import pandas as pd

from .train_model import load_dataset


class PreprocessingTests(unittest.TestCase):
    def test_symptom_slots_become_named_binary_features(self):
        with tempfile.TemporaryDirectory() as folder:
            path = Path(folder) / 'fixture.csv'

            pd.DataFrame({
                'Disease': ['A', 'B', 'A', 'B'],
                'Symptom_1': ['fever', 'cough', 'cough', 'fever'],
                'Symptom_2': ['cough', None, None, None],
            }).to_csv(path, index=False)

            X, y, report = load_dataset(path)

        self.assertEqual(list(X.columns), ['cough', 'fever'])
        self.assertEqual(X.iloc[0].tolist(), [1, 1])
        self.assertEqual(X.iloc[1].tolist(), [1, 0])
        self.assertEqual(X.iloc[2].tolist(), [1, 0])
        self.assertEqual(X.iloc[3].tolist(), [0, 1])

        self.assertEqual(y.tolist(), ['A', 'B', 'A', 'B'])
        self.assertEqual(report['features'], 2)
        self.assertEqual(report['rows'], 4)
