
# Machine Learning Pipeline

Responsibilities:
1. Validate dataset metadata and labels.
2. Establish reproducible, leakage-resistant data splits.
3. Extract features using a documented preprocessing pipeline.
4. Train a baseline classifier.
5. Evaluate class-specific metrics and confusion matrices.
6. Record model version, configuration and evaluation results.

Keep large data files and trained binaries out of Git.
Never claim clinical validity from a single F1 score.

# Fixture Dataset

This directory intentionally contains **no audio files**. The fixture is
generated deterministically at run time from a fixed random seed by
`acoustic_ml.data.generate_fixture()`. This has three consequences:

1. **No audio is committed** to the repository, which avoids accidental
   inclusion of sensitive recordings in Git history.
2. **The fixture is fully reproducible:** identical seed → identical data.
3. **The fixture is not clinical evidence.** It is a synthetic 2-class
   waveform generator used to exercise the pipeline. Any metric computed
   on it is a pipeline-correctness signal, not a research result.

See `docs/MODEL_CARD.md` for the intended use and limitations.