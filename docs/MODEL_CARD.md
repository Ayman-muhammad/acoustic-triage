
# Model Card

## Model identity
To be completed after training.

## Intended use
Research and academic triage-support evaluation only.

## Training data
Document sources, licenses, collection conditions and exclusions.

## Evaluation
Report held-out evaluation methodology, class-wise precision and recall,
F1, confusion matrix, uncertainty and subgroup performance where supportable.

## Limitations
Document dataset shift, recording-device variation, class imbalance and
the lack of clinical validation.

## Safety
This model must not be represented as a clinically validated diagnostic
device without appropriate evidence, validation and regulatory assessment.

# Model Card — A-Triage Baseline Classifier

## Model identity

- **Model id:** `baseline-rf-v1`
- **Model version:** `1`
- **Training script:** `ml/scripts/train_baseline.py`
- **Training config:** `ml/configs/baseline.yaml`
- **Feature version:** `mfcc-v1` (13 MFCC coefficients, mean across frames)
- **Score semantic:** `calibrated_probability`

## Intended use

Research and pipeline demonstration only. The model exists to prove that:

1. Signal features can be extracted from raw audio deterministically.
2. A classifier can be trained, calibrated, and persisted.
3. The backend can load a trusted artifact and serve predictions without
   exposing the model to arbitrary inputs.

The model **does not** diagnose disease. It is not trained on real
respiratory audio. It is not clinically validated.

## Training data

The baseline model is trained on a **synthetic 2-class fixture**
(200 × 1-second waveforms, 100 per class, seed 42) that is generated
in-memory. No real audio is used. No real patients are involved.

The fixture is designed so that class 0 has low-frequency dominant energy
and class 1 has higher-frequency energy with more noise. The distinction
is learnable but has no clinical meaning.

## Evaluation

Metrics are computed only on the held-out test split produced by
`acoustic_ml.data.split_dataset`. The default split is 70% / 15% / 15%
with stratification by label (no subject grouping, because the fixture
has no subjects).

Reported metrics (Brier score is the calibration metric):

| Metric | Value |
|---|---|
| Precision | computed at training time, printed by `train_baseline.py` |
| Recall | same |
| F1 | same |
| ROC-AUC | same |
| Brier | same |
| Confusion matrix | same |

**These numbers are not evidence of clinical performance.** They are
evidence that the pipeline is doing what it claims, on data it was
designed to solve.

## Limitations

- **Synthetic data only.** The model has never seen real respiratory
  audio. Its behavior on real data is unknown.
- **Feature version is fixed.** Changing the MFCC parameters invalidates
  the artifact. Any such change requires a new feature version, a new
  fixture, a new training run, and a new artifact.
- **No subgroup evaluation.** No demographic or clinical subgroup exists
  in the synthetic fixture, so subgroup performance cannot be reported.
- **Calibration is Platt-scaled on the training set.** Calibration under
  distribution shift is not guaranteed.
- **Model artifact is loaded from a trusted directory** with a content
  hash. Any change to the artifact must regenerate the `.sha256` file and
  produce a fresh training log.

## Safety

This model must not be represented as a clinically validated diagnostic
device. Any deployment in a clinical setting requires:

1. Real, ethically sourced respiratory audio.
2. Independent validation on a held-out, subject-disjoint dataset.
3. Calibration on a validation split separate from the test split.
4. Regulatory assessment appropriate to the jurisdiction.
5. Ongoing monitoring for distribution shift and performance degradation.

None of these have been performed for the current baseline model.