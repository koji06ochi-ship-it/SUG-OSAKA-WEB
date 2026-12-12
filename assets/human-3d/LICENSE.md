# ライセンス・出典・帰属表示（LICENSE & ATTRIBUTION）

本モジュール（`SUG_3D_HUMAN_ANALYSIS`）に含まれる3D解剖学モデルおよびライブラリは、以下のオープンライセンス素材を使用しています。商用利用が可能ですが、3Dモデルデータおよび改変物の再配布・公開時には**帰属表示（Attribution）**および**継承条件（ShareAlike）**を遵守してください。

---

## 1. 解剖学的3Dデータ

### (A) Z-Anatomy / Body Anatomy 3D Viewer（骨格・筋系モデル：`skeleton.glb`, `muscle.glb`）
- **原典**: Z-Anatomy (`https://www.z-anatomy.com/` / `https://github.com/Z-Anatomy/Models-of-human-anatomy`)
- **最適化ベース**: `hpfrei/body-anatomy-3d-viewer` (`https://github.com/hpfrei/body-anatomy-3d-viewer`)
- **ライセンス**: Creative Commons Attribution-ShareAlike 4.0 International (CC BY-SA 4.0)
  - URL: `https://creativecommons.org/licenses/by-sa/4.0/`
- **改変内容**:
  - 元データ `body.glb` から骨格メッシュのみを抽出し `skeleton.glb` を生成、筋系メッシュのみを抽出し `muscle.glb` を生成。
  - メタデータ内の冗長な長文説明を削除し、`type` / `name` / `nameDetail` のみを保持したうえでDracoメッシュ圧縮を適用。
  - 商用制限（NC）を含む一部内臓・感覚器パーツは含まれていません（筋骨格系のみ抽出）。

### (B) BodyParts3D（人体外皮モデル：`body_shell.glb` / FMA7163 skin）
- **原典**: BodyParts3D, Copyright © 2008 Life Science Integrated Database Center (DBCLS)
  - URL: `https://dbarchive.biosciencedbc.jp/data/bodyparts3d/` / `https://github.com/Kevin-Mattheus-Moerman/BodyParts3D`
- **ライセンス**: Creative Commons Attribution-ShareAlike 2.1 Japan (CC BY-SA 2.1 JP)
  - URL: `https://creativecommons.org/licenses/by-sa/2.1/jp/`
- **改変内容**:
  - `FMA7163.stl`（skin）をメッシュ簡略化（約35,000ポリゴン）し、Y-up・身長約1.725mの正規化座標へ変換後、Draco圧縮を適用して `body_shell.glb` を生成。

### 継承条件（ShareAlike）に関する重要事項
- 本モジュールの3Dモデルデータ（`models/*.glb`）および本モジュールのコードは、CC BY-SA 4.0 / CC BY-SA 2.1 JP の継承条件に従い、同一または互換のライセンスのもとで帰属表示を明記して公開・利用してください。
- 既存HPへの組み込み時は、モジュール内フッターまたはサイト内クレジット表記に以下の帰属表示を残してください：
  `3D Data: Z-Anatomy - The libre 3D atlas of anatomy (CC BY-SA 4.0) / BodyParts3D - DBCLS (CC BY-SA 2.1 JP)`

---

## 2. バンドルライブラリ（ローカル同梱・外部CDN不要）

- **Three.js** (`lib/three/`): MIT License (`https://github.com/mrdoob/three.js`)
- **Draco 3D Graphics Compression** (`lib/draco/gltf/`): Apache License 2.0 (`https://github.com/google/draco`)
