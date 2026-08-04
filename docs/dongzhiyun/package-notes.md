# 东之韵 MinerU Stable Source Package

This repository copy is prepared as a clean collaboration baseline for 东之韵.

## Base
- Upstream base: infiniflow/ragflow v0.26.4 era source
- Upstream base image: infiniflow/ragflow:v0.26.4
- Local stable image name: ragflow-mineru-stable:v0.26.4
- Docker startup directory: docker

## Included local changes
- Cloud MinerU parser integration with DeepDOC fallback when MinerU is unavailable or result download fails.
- Docker configuration for the local stable image.
- Compatibility fixes for model type aliases and Elasticsearch fusion expression handling.
- User-facing rebrand to 东之韵 with independent logo assets and a teal, ink, and warm-gold UI palette.

## Sensitive configuration
- The real docker/.env file is intentionally excluded.
- Use docker/.env.example as a starting point and create docker/.env locally.
- MinerU token/JWT and other API credentials are not included. Each collaborator must configure their own credentials.

## Typical startup
From the docker directory, copy .env.example to .env, fill required credentials, then run Docker Compose with the repository's normal startup command.
