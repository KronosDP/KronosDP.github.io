---
title: "NVIDIA AI Research Intern"
question: "Can RWKV-7 learn regular languages?"
slug: sequence-model-capacity-regular-languages
org: "NVIDIA · AI Research Intern · Jan-Jun 2025"
role: "NVIDIA AI Research Intern, NVAITC–MATH4AI"
dateRange: "Jan–Jun 2025"
duration: "6 months, remote"
modelsCompared: ["RWKV-7", "GRU", "RNN", "LSTM", "Transformer"]
stack: ["Python", "PyTorch", "CUDA C++"]
summary: >
  In a research collaboration between Universitas Indonesia and the NVIDIA AI Technology Center,
  I tested five models on strings up to 300 tokens long. At 290–300 tokens, RWKV-7 peaked at 100% accuracy on substring recognition and 70% on parity.
figureCaption: "Peak test accuracy by task. Models trained on 90–100 tokens and tested on 290–300. Adapted from Figure 4.2 of my June 2025 report."
image: /images/research/rwkv-l1-l4-comparison.png
benchmarkIntro: >
  I built a Python and PyTorch benchmark to test whether a rule learned on short strings still held on longer ones.
  In the first experiment I trained on 40–50 tokens, validated on 90–100 and tested on 190–200.
  In the second, those ranges were 90–100, 190–200 and 290–300. Across the four tasks and two length settings,
  the datasets contained 502,585 training examples, 491,374 validation examples and 472,506 test examples.
languages:
  - code: L1
    description: "Repetition. Accept zero or more copies of the pair ab, including the empty string."
  - code: L2
    description: "Parity. Accept strings over a and b when the number of a’s is even."
  - code: L3
    description: "Substring. Accept strings over a, b and c that contain the consecutive letters abbccc."
  - code: L4
    description: "Union. Accept a string if it satisfies the repetition rule (L1) or the substring rule (L3)."
hardNegativesIntro: >
  I mixed random invalid strings with near misses made by inserting, deleting or substituting one to three
  characters in valid strings. These L1 examples show how a single substitution breaks the repeated pair.
hardNegativeExamples:
  - verdict: accept
    sequence: "a b a b a b"
    note: "three copies of ab"
  - verdict: reject
    sequence: "a b a b a a"
    note: "last pair is aa"
  - verdict: reject
    sequence: "a b b b a b"
    note: "middle pair is bb"
cudaIntro: >
  RWKV updates a recurrent state at each step. I wrote wkv_kernel.cu as a custom CUDA C++ extension for
  PyTorch, fusing the operations in the forward and backward passes of the weighted key-value computation.
  I used mixed precision during training and varied input length and model size across runs.
resultsNote: >
  After training on 90–100 tokens, RWKV-7 reached 100% peak test accuracy on substring recognition at
  290–300 tokens, compared with 50% for GRU. On parity, the two were much closer at 70% and 68%.
  GRU led on the union task at 100% versus 96% for RWKV-7.
  These are the best observed scores for each task in this length setting. They do not estimate typical performance across runs.
prevProjectSlug: multimodal-emotion-detection
nextProjectSlug: speaker-verification-distilled
order: 1
---
