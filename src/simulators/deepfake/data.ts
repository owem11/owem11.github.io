export type ScenarioId = 'rv_ra' | 'rv_fa' | 'fv_ra' | 'fv_fa';
export type BranchMode = 'both' | 'visual' | 'audio';
export type PipelineBranch = 'visual' | 'acoustic' | 'fusion';

export interface ScenarioSpec {
  id: ScenarioId;
  shortLabel: string;
  title: string;
  badge: string;
  samples: number;
  videoFake: boolean;
  audioFake: boolean;
  visualScore: number;
  audioScore: number;
  fusedScore: number;
  note: string;
}

export const SCENARIOS: ScenarioSpec[] = [
  {
    id: 'rv_ra',
    shortLabel: 'RV-RA · Real',
    title: 'Real + Real',
    badge: 'RV-RA · Authentic',
    samples: 96,
    videoFake: false,
    audioFake: false,
    visualScore: 0.04,
    audioScore: 0.05,
    fusedScore: 0.02,
    note: 'Smooth biological facial motion and natural organic high-frequency taper.',
  },
  {
    id: 'rv_fa',
    shortLabel: 'RV-FA · Half-Fake',
    title: 'Real Video + Fake Audio',
    badge: 'RV-FA · Half-Fake',
    samples: 1054,
    videoFake: false,
    audioFake: true,
    visualScore: 0.07,
    audioScore: 0.98,
    fusedScore: 0.99,
    note: '100% genuine video dubbed with a cloned voice. Visual-only detectors clear this as Authentic; ResNet-18 catches the 8 kHz vocoder cutoff.',
  },
  {
    id: 'fv_ra',
    shortLabel: 'FV-RA · Half-Fake',
    title: 'Fake Video + Real Audio',
    badge: 'FV-RA · Half-Fake',
    samples: 1054,
    videoFake: true,
    audioFake: false,
    visualScore: 0.96,
    audioScore: 0.06,
    fusedScore: 0.98,
    note: 'Face-swapped video paired with authentic speech. Audio-only detectors miss it; Xception-LSTM catches temporal micro-flickering.',
  },
  {
    id: 'fv_fa',
    shortLabel: 'FV-FA · Full Fake',
    title: 'Fake + Fake',
    badge: 'FV-FA · Full Forgery',
    samples: 2108,
    videoFake: true,
    audioFake: true,
    visualScore: 0.98,
    audioScore: 0.99,
    fusedScore: 0.999,
    note: 'Both facial sequence and acoustic spectrum exhibit generative artifacts; highest cross-modal confidence.',
  },
];

export interface PipelineNodeSpec {
  id: string;
  branch: PipelineBranch;
  label: string;
  sublabel: string;
  stage: 1 | 2 | 3 | 4;
  tensor: string;
  detail: string;
}

export const PIPELINE_NODES: PipelineNodeSpec[] = [
  // Visual Branch (#3B82F6)
  {
    id: 'v_input',
    branch: 'visual',
    label: 'Input Video',
    sublabel: 'MP4',
    stage: 1,
    tensor: '3s clip',
    detail: 'Decodes incoming video stream into RGB frame sequence synchronized with the audio track.',
  },
  {
    id: 'v_frames',
    branch: 'visual',
    label: 'Frame Extract',
    sublabel: '10×299×299×3',
    stage: 1,
    tensor: '[10, 3, 299, 299]',
    detail: 'Uniformly samples 10 aligned facial crops normalized for XceptionNet spatial encoding.',
  },
  {
    id: 'v_xception',
    branch: 'visual',
    label: 'XceptionNet',
    sublabel: 'Depthwise Sep.',
    stage: 2,
    tensor: 'F_spatial [10, 2048]',
    detail: 'Depthwise separable convolutions separate facial shape from cross-channel color blending artifacts.',
  },
  {
    id: 'v_lstm',
    branch: 'visual',
    label: 'LSTM',
    sublabel: 'Temporal Jitter',
    stage: 2,
    tensor: 'h_10 [512]',
    detail: 'Models inter-frame transitions to flag subtle landmark micro-flickering and blink desync.',
  },
  {
    id: 'v_emb',
    branch: 'visual',
    label: 'Visual Emb.',
    sublabel: '512-D',
    stage: 3,
    tensor: 'E_v ∈ ℝ^512',
    detail: 'Compact visual representation forwarded untouched into the late-fusion concatenation stage.',
  },

  // Acoustic Branch (#F59E0B)
  {
    id: 'a_input',
    branch: 'acoustic',
    label: 'Input Audio',
    sublabel: '16 kHz · 3s',
    stage: 1,
    tensor: '48,000 samples',
    detail: 'Resamples speech waveform to mono 16 kHz for consistent spectral resolution across codecs.',
  },
  {
    id: 'a_stft',
    branch: 'acoustic',
    label: 'STFT Transform',
    sublabel: 'Windowed FFT',
    stage: 1,
    tensor: 'F_bins × T_frames',
    detail: 'Short-time Fourier transform converts temporal speech into time-frequency energy magnitudes.',
  },
  {
    id: 'a_mel',
    branch: 'acoustic',
    label: 'Mel-Spec.',
    sublabel: '64×94 Image',
    stage: 2,
    tensor: '[1, 64, 94]',
    detail: 'Log Mel-scaled spectrogram exposes high-frequency vocoder phase cutoffs right above 8 kHz.',
  },
  {
    id: 'a_resnet',
    branch: 'acoustic',
    label: 'ResNet-18',
    sublabel: 'Skip Connections',
    stage: 2,
    tensor: 'F_spectral [512]',
    detail: 'Residual CNN extracts spectral texture cues without losing sharp harmonic band boundaries.',
  },
  {
    id: 'a_emb',
    branch: 'acoustic',
    label: 'Acoustic Emb.',
    sublabel: '512-D',
    stage: 3,
    tensor: 'E_a ∈ ℝ^512',
    detail: 'Compact acoustic embedding aligned for late-fusion concatenation with the visual stream.',
  },

  // Fusion Head (#8B5CF6 / #FF3358)
  {
    id: 'f_concat',
    branch: 'fusion',
    label: 'Late Fusion',
    sublabel: 'Concat 1024-D',
    stage: 3,
    tensor: '[E_v ‖ E_a] ∈ ℝ^1024',
    detail: 'Joins independent visual and acoustic embeddings so a single corrupted modality still triggers detection.',
  },
  {
    id: 'f_mlp',
    branch: 'fusion',
    label: 'MLP Engine',
    sublabel: 'Dense·BN·Drop 0.5',
    stage: 4,
    tensor: '1024 → 256 → 1',
    detail: 'Regularized fully-connected head with BatchNorm, ReLU, and Dropout (0.5) learns cross-modal weights.',
  },
  {
    id: 'f_sigmoid',
    branch: 'fusion',
    label: 'Sigmoid',
    sublabel: 'P(Fake) ≥ 0.5',
    stage: 4,
    tensor: 'p ∈ [0, 1]',
    detail: 'Maps final logit to calibrated forgery probability thresholded at 0.50 (99.62% global accuracy).',
  },
];

export const CONFUSION_MATRIX = {
  tn: 95,
  fp: 1,
  fn: 15,
  tp: 4201,
};

export const CLASS_METRICS = [
  { label: 'Authentic', precision: '0.86', recall: '0.99', f1: '0.92', support: 96 },
  { label: 'Forged', precision: '1.00', recall: '1.00', f1: '1.00', support: 4216 },
];

export const GLOBAL_METRICS = {
  accuracy: '99.62%',
  auc: '0.999',
  fpr: '1.04%',
  latencyMs: 115,
  paramsM: 34.6,
};

// Figure 4.1: 50 epochs BCE loss curve (train 0.75 -> 0.015, val 0.82 -> 0.07)
export const BCE_LOSS_CURVE = Array.from({ length: 50 }, (_, idx) => {
  const e = idx + 1;
  const t = idx / 49;
  const train =
    0.015 + 0.735 * Math.exp(-t * 6.4) + Math.sin(idx * 0.9) * 0.008 * (1 - t);
  const val =
    0.07 + 0.75 * Math.exp(-t * 5.2) + Math.cos(idx * 1.15) * 0.018 * (1 - t * 0.45);
  return {
    epoch: e,
    train: Math.max(0.012, Number(train.toFixed(3))),
    val: Math.max(0.055, Number(val.toFixed(3))),
  };
});

// Figure 4.2: Deterministic seeded t-SNE scatter (~160 points)
function buildTsnePoints() {
  const pts: Array<{ x: number; y: number; forged: boolean }> = [];
  let seed = 421337;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  const gauss = () => (rand() + rand() + rand() - 1.5) * 1.25;

  // Authentic blue cluster around (-1.5, 1.0)
  for (let i = 0; i < 42; i += 1) {
    pts.push({
      x: -1.5 + gauss() * 0.58,
      y: 1.0 + gauss() * 0.58,
      forged: false,
    });
  }
  // Forged orange cluster around (1.5, -1.0)
  for (let i = 0; i < 118; i += 1) {
    pts.push({
      x: 1.5 + gauss() * 0.85,
      y: -1.0 + gauss() * 0.82,
      forged: true,
    });
  }
  return pts;
}

export const TSNE_POINTS = buildTsnePoints();

// Table 4.4: SOTA Benchmark
export const SOTA_BENCHMARK = [
  { model: 'Chugh et al.', method: 'Early Fusion', acc: 83.5 },
  { model: 'Mitra et al.', method: 'Spatial Key-Frame Ext.', acc: 91.2 },
  { model: 'Yang et al.', method: 'Joint Learning', acc: 94.8 },
  { model: 'Hashmi et al.', method: 'Ensemble', acc: 97.4 },
  { model: 'Wang et al.', method: 'Cross-Modal Alignment', acc: 98.1 },
  { model: 'Proposed (Ours)', method: 'Late Fusion', acc: 99.62, proposed: true },
];

// Table 4.5: Ablation Study
export const ABLATION_STUDY = [
  { name: 'Visual-Only (Xception-LSTM)', precision: '0.61', recall: '0.54', acc: 58.2 },
  { name: 'Audio-Only (ResNet-18)', precision: '0.58', recall: '0.62', acc: 61.45 },
  { name: 'Late-Fusion Combined', precision: '1.00', recall: '1.00', acc: 99.62, highlight: true },
];

// Table 4.6: Complexity & Efficiency
export const COMPLEXITY_ROWS = [
  { model: 'Joint 3D-CNN Early Fusion', params: 85.4, flops: 112.5, latency: 450 },
  { model: 'Cross-Attention Early Fusion', params: 110.2, flops: 145.8, latency: 620 },
  { model: 'Ours (Late Fusion)', params: 34.6, flops: 48.2, latency: 115, highlight: true },
];

// Table 4.2: Training Environment (zero student IDs or emails)
export const TRAINING_ENV = [
  ['Platform', 'Kaggle Cloud'],
  ['GPU Hardware', 'Dual NVIDIA Tesla T4 (2 × 16 GB GDDR6)'],
  ['OS / Runtime', 'Ubuntu 20.04.5 LTS · Python 3.10.12'],
  ['Framework', 'PyTorch 2.1.0'],
  ['Batch Size / Epochs', '32 · 50 Epochs'],
  ['Optimizer / LR', 'Adam (lr = 0.0001)'],
  ['Scheduler', 'ReduceLROnPlateau (patience 3)'],
  ['Objective', 'Binary Cross-Entropy (BCE) Loss'],
];

export const FUTURE_SCOPE = [
  'Compression-Augmented Training',
  'FGSM Adversarial Robustness',
  'INT8 Mobile Quantization',
  'Grad-CAM Explainability',
];
