---
title: "Speaker verification and speech recognition under load"
slug: speaker-verification-distilled
category: speech-nlp
categoryLabel: "Speech & NLP"
org: "Meeting.ai"
year: "2025"
stack: [ASR, Distillation, Speaker verification]
description: "I measured latency across 10+ concurrent speech recognition sessions, trained a smaller speaker verification model and built a way to correct speaker labels."
hasWriteup: true
writeupUrl: /projects/speaker-verification-distilled/
featured: true
figureCaption: "Meeting.ai meeting assistant"
image: /images/projects/meeting-ai-embed.jpg
order: 2
---

A live meeting transcript needs to answer two questions as people speak. What did someone say, and who said it? As an AI Engineer Intern at Meeting.ai, I worked on the latency of automatic speech recognition (ASR) and the reliability of speaker assignments.

## Measuring latency under load

A single recording tells you how long transcription takes in isolation. I wanted to know where a delay would first appear when several meetings shared the pipeline. I built a load test that ran 10+ simultaneous ASR sessions and measured latency at each stage. This let me look for stages where queues grew as more sessions joined.

## Distilling the speaker verification model

The pipeline also compares voices as the meeting progresses. I used knowledge distillation to train a smaller student model to reproduce the larger teacher’s predictions. The goal was to fit speaker verification into the time available between incoming speech segments.

## Correcting ambiguous labels

Two similar voices can end up in the same cluster. A single speaker can also sound different enough over the course of a meeting to appear in two clusters. I built a workflow that surfaces uncertain assignments and lets users correct the speaker label in the transcript.
