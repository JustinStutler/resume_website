---
id: deep-learning-capstone
title: "Deep Learning Computer Vision Capstone: Song Genre from Album Art"
short_title: Vision Capstone
tags: [projects, deep-learning, computer-vision, cnn, resnet, pytorch, ablation-study, music-genre, capstone, clip, album-art, image-classification, kaggle]
type: wiki
parent: projects
related: [transformer-rl-agent, house-prices, skills-ai-machine-learning, projects]
summary: Deep Learning capstone (USF, Spring 2026), an ablation study of CNNs vs. ResNets plus a CLIP baseline for predicting music genre from album art.
hook: Can a neural network guess a song's genre just from its album cover? My Deep Learning capstone pits CNNs, ResNets, and CLIP against that question.
sources: [resume, sop]
last_updated: 2026-12-09
---
# Deep Learning Computer Vision Capstone: Song Genre from Album Art

Course: Graduate Capstone, University of South Florida (Spring 2026)
Status: Completed
Date: January 30, 2026 to March 1, 2026

## Project Overview

My graduate capstone project at USF compared shallow and deep CNNs and ResNets for predicting music genre from album artwork. Each architecture was trained under four conditions, with each technique tested in isolation, for 16 custom runs plus a frozen CLIP ViT-B/32 linear probe.

## Dataset

- 20k Album Covers within 20 Genres, from Kaggle: 20,000 JPGs at 300x300, balanced with 1,000 images per genre
- 20 genre classes: Blues, Classical, Country, Death Metal, Doom Metal, Electronic, Folk, Grime, Heavy Metal, Hip Hop, Indie, Jazz, Latin, Pop, Punk, R&B, Rock, Soul, Techno, Thrash Metal
- Splits: stratified sampling 80/10/10 (train/val/test) with random_state=42
- No predefined splits in the original dataset; splits performed in the notebook
- Processing: resize to 224x224 with ImageNet normalization; augmentation only on the training split
- CLIP uses its own normalization and the same split indices

## Model Architectures

Four custom architectures were tested, each under four training conditions:

### Custom Models
- CNN-10: 3 convolutional blocks (3-32-64-128)
- CNN-18: 5 convolutional blocks (up to 512 channels)
- ResNet-10: 7x7 stem and 2 residual layers (64-128)
- ResNet-18: standard ResNet-18 layout (64-128-256-512)
- Shared adaptive pooling and linear head for 20 classes

### Foundation Model
- CLIP (ViT-B/32): OpenAI's contrastive language-image pretraining model used via linear probing, freezing the CLIP vision encoder and training only a linear classification head on top

### Shared Components
All custom models share the same training loop, optimizer, and evaluation pipeline, enabling fair comparison.

## Training Conditions (Ablation Study)

Each of the 4 architectures was trained under 4 conditions, yielding 16 custom model runs plus 1 CLIP run (17 total):

1. Baseline: no regularization or augmentation
2. Batch Normalization: added batch norm layers to stabilize and accelerate training
3. Data Augmentation: random resized crop (0.8-1.0), horizontal flip (p=0.5), and rotation up to 15 degrees, applied only during training
4. Dropout: dropout 0.5, tested in isolation

## Training Configuration

| Setting | Value |
|---|---|
| Optimizer | Adam |
| Learning Rate | 0.001 |
| Loss | CrossEntropyLoss |
| Batch Size | 32 |
| Max Epochs | 21 |
| Early Stopping | Patience of 5 on validation loss; best weights restored |
| Hardware | NVIDIA GPU via CUDA |
| Framework | PyTorch |

Seed 42 was added after the original run; these results are not claimed to be seeded. The split used random_state=42.

## Results

- Best custom models: ResNet-18 with batch normalization (19.85% top-1) and CNN-18 with dropout (19.80% top-1, best F1 0.189)
- CLIP linear probe: 44.45% top-1 accuracy, 82.2% top-5 accuracy

CLIP more than doubled the best custom top-1 accuracy. ResNet-18 with batch normalization had the highest custom top-1 accuracy, while CNN-18 with dropout had the highest weighted F1. Both custom models reached about 20% top-1; random chance is 5%.

### Full results

Test-set top-1 accuracy (%) / top-5 accuracy (%) / weighted F1 for all 16 custom runs.

| Model | Baseline | Batch norm | Augmentation | Dropout |
| --- | --- | --- | --- | --- |
| cnn_10 | 17.10 / 49.85 / .155 | 15.40 / 48.30 / .132 | 14.70 / 48.60 / .135 | 14.30 / 49.05 / .122 |
| cnn_18 | 18.95 / 52.45 / .168 | 17.95 / 53.25 / .152 | 18.40 / 54.40 / .170 | 19.80 / 52.30 / .189 |
| resnet_10 | 14.65 / 48.45 / .137 | 19.35 / 53.60 / .177 | 15.35 / 50.95 / .131 | 16.65 / 49.85 / .149 |
| resnet_18 | 10.90 / 41.20 / .086 | **19.85** / 53.55 / .185 | 5.00 / 25.00 / .005 (collapse) | 13.70 / 44.05 / .127 |

### Key findings

- Batch norm was the most impactful technique for deep models: ResNet-18 went
  from worst (10.9%) to best custom (19.85%).
- Without batch norm, CNNs beat ResNets; deeper models overfit at baseline.
- Data augmentation caused mode collapse in ResNet-18 without batch norm
  (predicts one genre for everything, 5% = chance).
- Dropout helps overfitting models (CNN-18, ResNet-10) and hurts underfitting
  ones (CNN-10).
- Pretrained features win: CLIP doubled every custom model; the bottleneck is
  feature quality, not architecture.
- Confusions follow visual similarity: Doom/Death/Heavy metal cluster;
  Country/Folk/Soul/Blues cluster.

## Evaluation Metrics

- Top-1 and Top-k Accuracy
- Confusion matrices
- F1 Score, Precision, Recall
- Loss curves and accuracy comparison plots
- Top N most confused genre pairs

## Research Focus

- Systematic ablation study isolating the contribution of each architectural choice and regularization technique
- Comparison of shallow and deep CNNs and ResNets under baseline, batch normalization, augmentation and dropout conditions
- Foundation model vs. trained-from-scratch comparison

## Technologies Used

Python | PyTorch | Hugging Face Transformers | scikit-learn | NumPy | Matplotlib | Seaborn | Computer Vision | Deep Learning | CNNs | ResNets | CLIP | Image Classification | Ablation Studies | Kaggle | CUDA | Adam Optimizer | Early Stopping
