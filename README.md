
# A-Triage — Edge-AI Acoustic Triage Framework

An academic prototype for respiratory acoustic classification and triage
support in low-resource settings.

## Architecture

- `backend/`: FastAPI application, authentication, persistence and services.
- `ml/`: dataset validation, training and model evaluation.
- `edge_simulator/`: local inference and authenticated telemetry transmission.
- `dashboard/`: Next.js and TypeScript interface.
- `data-prep/`: audio preprocessing and validation.
- `dataset/`: documented data layout; sensitive payloads are excluded from Git.
- `firmware/`: future ESP32 hardware implementation.
- `docs/`: setup, architecture, security and evaluation documentation.

## Development status

This repository scaffold is not a clinically validated medical device.
Model performance, dataset suitability and intended-use limitations must be
evaluated before any clinical claims or deployment.

## Setup

See `docs/SETUP.md`.

## Security

Never commit real `.env` files, passwords, access tokens, private recordings
or sensitive patient metadata.

