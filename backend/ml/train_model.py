from pathlib import Path
import hashlib
import json
import re
import tempfile
import zipfile
import joblib
import numpy as np
import pandas as pd
import requests
from sklearn.tree import DecisionTreeClassifier
from sklearn.ensemble import RandomForestClassifier
from sklearn.svm import SVC
from sklearn.linear_model import LogisticRegression
from sklearn.preprocessing import LabelEncoder
from sklearn.model_selection import GroupShuffleSplit
from sklearn.metrics import accuracy_score, precision_recall_fscore_support, confusion_matrix
from sklearn.base import clone
ROOT = Path(__file__).resolve().parent
DATASET = 'dv5z3v2xyd'
def norm(s): return '_'.join(str(s).strip().lower().replace('?', '').split())


def load_dataset(path):
    df = pd.read_csv(path)
    df = df.dropna(how='all').drop_duplicates().reset_index(drop=True)
    df.columns = [str(c).strip() for c in df.columns]
    candidates = [c for c in df if norm(
        c) in {'disease', 'diagnosis', 'prognosis', 'label', 'condition'}]
    target = candidates[0] if candidates else df.columns[-1]
    y = df[target].astype('string').str.strip()
    valid = y.notna() & y.ne('')
    df = df.loc[valid]
    y = y.loc[valid].astype(str)
    raw = df.drop(columns=[target])
    slots = [c for c in raw if re.fullmatch(r'symptom_?\d+', norm(c))]
    listcols = [c for c in raw if norm(
        c) in {'symptom', 'symptoms', 'symptom_list'}]
    if slots or listcols:
        rows = []
        for _, row in raw[[listcols[0]] if listcols else slots].iterrows():
            vals = []
            for v in row.fillna('').astype(str):
                vals += re.split(r'[,;|]', v) if listcols else [v]
            rows.append([norm(v.strip(" []'\"")) for v in vals if norm(
                v.strip(" []'\"")) not in {'', '0', 'none', 'nan'}])
        features = sorted({s for r in rows for s in r})
        X = pd.DataFrame(0, index=df.index, columns=features, dtype=np.uint8)
        for idx, row in zip(df.index, rows):
            for s in row:
                if s in X:
                    X.at[idx, s] = 1
    else:
        X = pd.DataFrame(index=df.index)
        for c in raw:
            numeric = pd.to_numeric(raw[c], errors='coerce')
            if numeric.notna().mean() > .95:
                X[norm(c)] = (numeric.fillna(0) > 0).astype(np.uint8)
            else:
                X[norm(c)] = raw[c].fillna('').astype(str).str.strip().str.lower().map(
                    lambda x: int(x not in {'', '0', 'no', 'false', 'nan', 'none'})).astype(np.uint8)
    X = X.loc[:, X.nunique(dropna=False) > 1].fillna(0).astype(np.uint8)
    if X.shape[1] < 2:
        raise ValueError('At least two varying symptom features are required.')
    counts = y.value_counts()
    return X, y, {'rows': len(df), 'features': len(X.columns), 'target_column': target, 'class_counts': counts.sort_index().to_dict(), 'max_min_class_ratio': float(counts.max()/counts.min())}


def fetch_csv(dest):
    url = f'https://data.mendeley.com/public-api/datasets/{DATASET}/files?version=1'
    r = requests.get(url, timeout=30)
    r.raise_for_status()
    files = r.json()
    files = files.get('files', files.get('results', [])
                      ) if isinstance(files, dict) else files
    f = next((x for x in files if x.get(
        'filename', '').lower().endswith('.csv')), None)
    if not f:
        raise RuntimeError(
            'No CSV exposed for this dataset; download the original CSV manually.')
    d = f.get('content_details', {})
    download = d.get('download_url') or f.get('download_url')
    if not download:
        raise RuntimeError('Dataset file has no public download URL.')
    blob = requests.get(download, timeout=120)
    blob.raise_for_status()
    dest.parent.mkdir(parents=True, exist_ok=True)
    if blob.content[:2] == b'PK':
        with tempfile.TemporaryDirectory() as td:
            zpath = Path(td)/'source.zip'
            zpath.write_bytes(blob.content)
            with zipfile.ZipFile(zpath) as z:
                names = [n for n in z.namelist() if n.lower().endswith('.csv')]
                if not names:
                    raise RuntimeError('Downloaded archive has no CSV.')
                dest.write_bytes(z.read(names[0]))
    else:
        dest.write_bytes(blob.content)


def main():
    import argparse
    p = argparse.ArgumentParser()
    p.add_argument('--source', type=Path)
    args = p.parse_args()
    source = args.source or ROOT/'dataset'/'source.csv'
    if not source.exists():
        fetch_csv(source)
    X, y, summary = load_dataset(source)
    if y.value_counts().min() < 2:
        raise SystemExit(
            'Every disease needs at least two cleaned records for a holdout evaluation.')
    groups = pd.util.hash_pandas_object(X, index=False).astype(str).to_numpy()
    tr = te = None
    for seed in range(42, 142):
        a, b = next(GroupShuffleSplit(n_splits=1, test_size=.2,
                    random_state=seed).split(X, y, groups))
        if set(y.iloc[a]) == set(y) and set(y.iloc[b]):
            tr, te = a, b
            break
    if tr is None:
        raise SystemExit(
            'Could not create a group-separated holdout containing all training classes.')
    enc = LabelEncoder().fit(y.iloc[tr])
    yt = enc.transform(y.iloc[tr])
    yv = y.iloc[te]
    models = {'decision_tree': DecisionTreeClassifier(class_weight='balanced', random_state=42), 'random_forest': RandomForestClassifier(n_estimators=300, class_weight='balanced_subsample',
                                                                                                                                         random_state=42, n_jobs=-1), 'svm_rbf': SVC(probability=True, class_weight='balanced', random_state=42), 'logistic_regression': LogisticRegression(max_iter=2000, class_weight='balanced')}
    metrics = {}
    for name, m in models.items():
        m.fit(X.iloc[tr], yt)
        pred = enc.inverse_transform(m.predict(X.iloc[te]))
        pr, re, fs, _ = precision_recall_fscore_support(
            yv, pred, average='weighted', zero_division=0)
        metrics[name] = {'accuracy': float(accuracy_score(yv, pred)), 'weighted_precision': float(pr), 'weighted_recall': float(re), 'weighted_f1': float(
            fs), 'confusion_labels': sorted(y.unique()), 'confusion_matrix': confusion_matrix(yv, pred, labels=sorted(y.unique())).tolist()}
    best = max(metrics, key=lambda n: (
        metrics[n]['weighted_f1'], metrics[n]['accuracy']))
    final_encoder = LabelEncoder().fit(y)
    final_model = clone(models[best]).fit(X, final_encoder.transform(y))
    out = ROOT/'saved_models'/'disease_model.joblib'
    out.parent.mkdir(parents=True, exist_ok=True)
    joblib.dump({'model': final_model, 'features': list(X.columns), 'labels': list(final_encoder.classes_),
                'model_version': '1.0', 'selected_model': best, 'source_doi': '10.17632/dv5z3v2xyd.1'}, out)
    report = {'dataset': 'SymbiPredict, Mendeley Data, DOI 10.17632/dv5z3v2xyd.1, CC BY 4.0', 'sha256': hashlib.sha256(source.read_bytes()).hexdigest(), 'cleaning': summary, 'train_rows': len(
        tr), 'test_rows': len(te), 'feature_groups': len(np.unique(groups)), 'models': metrics, 'selection_metric': 'weighted F1 then accuracy', 'selected_model': best, 'clinical_validation': False}
    path = ROOT/'reports'/'evaluation.json'
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(report, indent=2), encoding='utf-8')
    print(json.dumps({'selected_model': best, 'metrics': metrics[best], 'model_file': str(
        out), 'report': str(path)}, indent=2))


if __name__ == '__main__':
    main()
