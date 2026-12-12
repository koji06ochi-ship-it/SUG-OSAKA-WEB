# S.u.G OSAKA 既存HP 組み込みガイド

本モジュールは既存HPを直接編集せず、独立したESモジュールとしてそのまま組み込めるよう設計されています。

## 1. ファイル配置
`SUG_3D_HUMAN_ANALYSIS/` フォルダ一式を既存HPの公開ディレクトリ（例：`assets/human-3d/`）へ配置してください。外部CDNへの通信は一切不要です。

## 2. HTMLへの読み込み
`<head>` 内にCSSを読み込み、表示したい位置（例：`#human-analysis` セクション内の静止人体画像・プレースホルダーの置換先）へマウント用要素を配置します。

```html
<link rel="stylesheet" href="./assets/human-3d/sug-human-3d.css" />

<div id="sug-human-analysis-mount"></div>

<script type="module">
  import { SUGHumanAnalysisViewer } from './assets/human-3d/sug-human-3d.js';

  const viewer = new SUGHumanAnalysisViewer('#sug-human-analysis-mount', {
    initialMode: 'BODY',
    autoRotateDelayMs: 5000,
  });

  window.SUGHumanAnalysis = viewer;
</script>
```

## 3. 既存HPの横スワイプ（カルーセル等）との共存
- 3D描画領域（`.sug-ha-canvas`）のみ `touch-action: none` を設定し、外側の `.sug-ha-root`・ヘッダー・モードボタン・測定カード領域は `touch-action: pan-x pan-y` としています。
- 親要素にスワイプリスナーがある場合は、`e.target.closest('.sug-ha-canvas')` が真のときのみスワイプ判定をスキップしてください。

## 4. MediaPipe Pose / 既存分析関数との連携
初期状態ではすべての測定部位（頭部・肩関節・胸郭・骨盤・膝関節・足関節）が `未測定` として表示されます。実測値が得られたタイミングでのみ以下のAPIを呼び出してください。

```javascript
// 1) 既存HPの分析値オブジェクトを渡す場合（2D推定と3D角度を明示可能）
window.SUGHumanAnalysis?.updateMetrics({
  shoulder: '+1.8°', // または shoulderDiff
  pelvis: '-0.6°',   // または pelvisDiff
  knee: '174°',      // または rightKnee / leftKnee
}, { space: '2D' }); // '2D' (2D推定) または '3D' (3D角度)

// 2) MediaPipe Pose の 2D landmarks / 3D worldLandmarks を渡す場合
// ※ 消失・低信頼度(<=0.5)の部位は自動的に「未測定」へリセットされます
window.SUGHumanAnalysis?.setPoseLandmarks(
  results.poseLandmarks,      // 2D画像上の推定座標 -> 「2D推定」表示
  results.poseWorldLandmarks  // 3D空間座標（任意）-> 「3D角度」表示
);
```

## 5. メモリ解放（SPA遷移時など）
```javascript
window.SUGHumanAnalysis?.dispose();
```
