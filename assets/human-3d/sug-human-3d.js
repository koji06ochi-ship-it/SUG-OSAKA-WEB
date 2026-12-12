import * as THREE from './lib/three/three.module.js';
import { OrbitControls } from './lib/three/jsm/controls/OrbitControls.js';
import { GLTFLoader } from './lib/three/jsm/loaders/GLTFLoader.js';
import { DRACOLoader } from './lib/three/jsm/loaders/DRACOLoader.js';

const DEFAULT_BASE_URL = new URL('./', import.meta.url).href;

const MEASUREMENT_POINTS = [
  {
    key: 'head',
    label: '頭部',
    en: 'Head / Cranium',
    positions: [[0, 1.65, 0.05]],
  },
  {
    key: 'shoulder',
    label: '肩関節',
    en: 'Shoulder Joints',
    positions: [
      [-0.19, 1.39, -0.02],
      [0.19, 1.39, -0.02],
    ],
  },
  {
    key: 'thorax',
    label: '胸郭',
    en: 'Thorax / Ribcage',
    positions: [[0, 1.30, 0.07]],
  },
  {
    key: 'pelvis',
    label: '骨盤',
    en: 'Pelvis',
    positions: [[0, 0.91, 0.00]],
  },
  {
    key: 'knee',
    label: '膝関節',
    en: 'Knee Joints',
    positions: [
      [-0.084, 0.443, 0.015],
      [0.084, 0.443, 0.015],
    ],
  },
  {
    key: 'ankle',
    label: '足関節',
    en: 'Ankle Joints',
    positions: [
      [-0.075, 0.067, -0.03],
      [0.075, 0.067, -0.03],
    ],
  },
];

const ANATOMY_JP_MAP = [
  [/pectoralis major/i, '大胸筋'],
  [/pectoralis minor/i, '小胸筋'],
  [/rectus abdominis/i, '腹直筋'],
  [/external oblique/i, '外腹斜筋'],
  [/internal oblique/i, '内腹斜筋'],
  [/transversus abdominis/i, '腹横筋'],
  [/serratus anterior/i, '前鋸筋'],
  [/deltoid/i, '三角筋'],
  [/biceps brachii/i, '上腕二頭筋'],
  [/triceps brachii/i, '上腕三頭筋'],
  [/brachialis/i, '上腕筋'],
  [/brachioradialis/i, '腕橈骨筋'],
  [/trapezius/i, '僧帽筋'],
  [/latissimus dorsi/i, '広背筋'],
  [/rhomboid/i, '菱形筋'],
  [/erector spinae|iliocostalis|longissimus|spinalis/i, '脊柱起立筋'],
  [/gluteus maximus/i, '大殿筋'],
  [/gluteus medius/i, '中殿筋'],
  [/gluteus minimus/i, '小殿筋'],
  [/iliopsoas|psoas major|iliacus/i, '腸腰筋'],
  [/rectus femoris/i, '大腿直筋'],
  [/vastus lateralis/i, '外側広筋'],
  [/vastus medialis/i, '内側広筋'],
  [/vastus intermedius/i, '中間広筋'],
  [/sartorius/i, '縫工筋'],
  [/biceps femoris/i, '大腿二頭筋'],
  [/semitendinosus/i, '半腱様筋'],
  [/semimembranosus/i, '半膜様筋'],
  [/adductor/i, '内転筋群'],
  [/gracilis/i, '薄筋'],
  [/gastrocnemius/i, '腓腹筋'],
  [/soleus/i, 'ヒラメ筋'],
  [/tibialis anterior/i, '前脛骨筋'],
  [/sternocleidomastoid/i, '胸鎖乳突筋'],
  [/masseter/i, '咬筋'],
  [/temporalis/i, '側頭筋'],
  [/frontal bone/i, '前頭骨（頭部）'],
  [/parietal bone/i, '頭頂骨'],
  [/occipital bone/i, '後頭骨'],
  [/temporal bone/i, '側頭骨'],
  [/mandible/i, '下顎骨'],
  [/maxilla/i, '上顎骨'],
  [/cranium|skull/i, '頭蓋骨'],
  [/sternum|manubrium/i, '胸骨（胸郭）'],
  [/costal|rib/i, '肋骨（胸郭）'],
  [/clavicle/i, '鎖骨'],
  [/scapula/i, '肩甲骨'],
  [/humerus/i, '上腕骨'],
  [/radius/i, '橈骨'],
  [/ulna/i, '尺骨'],
  [/cervical vertebra/i, '頸椎'],
  [/thoracic vertebra/i, '胸椎'],
  [/lumbar vertebra/i, '腰椎'],
  [/sacrum/i, '仙骨'],
  [/coccyx/i, '尾骨'],
  [/hip bone|ilium|ischium|pubis|pelvis/i, '寛骨（骨盤）'],
  [/femur/i, '大腿骨'],
  [/patella/i, '膝蓋骨（膝関節）'],
  [/tibia/i, '脛骨'],
  [/fibula/i, '腓骨'],
  [/talus/i, '距骨（足関節）'],
  [/calcaneus/i, '踵骨'],
  [/human body|integument/i, '人体外皮（全身シルエット）'],
];

function translateAnatomyName(rawName) {
  if (!rawName) return '人体構造';
  const cleaned = rawName.replace(/\.\d+$/, '').trim();
  for (const [regex, jp] of ANATOMY_JP_MAP) {
    if (regex.test(cleaned)) {
      return `${jp}（${cleaned}）`;
    }
  }
  return cleaned;
}

function isWebGLAvailable() {
  try {
    const canvas = document.createElement('canvas');
    return !!(
      window.WebGLRenderingContext &&
      (canvas.getContext('webgl2') || canvas.getContext('webgl') || canvas.getContext('experimental-webgl'))
    );
  } catch {
    return false;
  }
}

export class SUGHumanAnalysisViewer {
  constructor(container, options = {}) {
    this.container = typeof container === 'string' ? document.querySelector(container) : container;
    if (!this.container) {
      throw new Error('SUGHumanAnalysisViewer: container element not found.');
    }

    this.baseUrl = options.baseUrl || DEFAULT_BASE_URL;
    this.initialMode = options.initialMode || 'BODY';
    this.autoRotateDelayMs = typeof options.autoRotateDelayMs === 'number' ? options.autoRotateDelayMs : 5000;
    this.forceFallback = Boolean(options.forceFallback);

    this.currentMode = this.initialMode;
    this.disposed = false;
    this.isVisible = true;
    this.isDocumentVisible = !document.hidden;
    this.rafId = null;
    this.autoRotateTimer = null;
    this.activeTransition = null;

    this.modelGroups = {
      body: null,
      skeleton: null,
      muscle: null,
    };
    this.loadingPromises = {};
    this.selectedMesh = null;
    this.selectedMeshOrigMaterial = null;
    this.selectedMetricKey = null;

    this.metrics = {
      head: '未測定',
      shoulder: '未測定',
      thorax: '未測定',
      pelvis: '未測定',
      knee: '未測定',
      ankle: '未測定',
    };

    // Performance / dynamic resolution scaling
    this.maxDpr = Math.min(window.devicePixelRatio || 1, 2);
    this.currentDpr = this.maxDpr;
    this.frameTimes = [];
    this.lastFrameTime = performance.now();
    this.measuredFps = 0;

    this._buildDOM();

    if (this.forceFallback || !isWebGLAvailable()) {
      this._renderFallback();
      return;
    }

    try {
      this._initThree();
      this._buildEnvironment();
      this._buildMeasurementMarkers();
      this._bindEvents();
      this._startLoop();
      this.setMode(this.initialMode);
    } catch (err) {
      console.error('SUGHumanAnalysisViewer WebGL init failed:', err);
      this._renderFallback();
    }
  }

  _url(rel) {
    return new URL(rel, this.baseUrl).href;
  }

  _buildDOM() {
    this.container.innerHTML = '';
    this.rootEl = document.createElement('section');
    this.rootEl.className = 'sug-ha-root';
    this.rootEl.setAttribute('aria-label', 'S.u.G AI HUMAN ANALYSIS 3D');

    this.rootEl.innerHTML = `
      <div class="sug-ha-header">
        <div class="sug-ha-title-wrap">
          <span class="sug-ha-dot" aria-hidden="true"></span>
          <h2 class="sug-ha-title">AI HUMAN ANALYSIS 3D</h2>
        </div>
        <span class="sug-ha-status" data-role="status">AUTO ROTATE</span>
      </div>

      <div class="sug-ha-modes" role="tablist" aria-label="表示モード">
        <button type="button" class="sug-ha-mode-btn" data-mode="BODY" role="tab">BODY</button>
        <button type="button" class="sug-ha-mode-btn" data-mode="MUSCLE" role="tab">MUSCLE</button>
        <button type="button" class="sug-ha-mode-btn" data-mode="SKELETON" role="tab">SKELETON</button>
        <button type="button" class="sug-ha-mode-btn" data-mode="SCAN" role="tab">SCAN</button>
      </div>

      <div class="sug-ha-stage" data-role="stage">
        <div class="sug-ha-callout" data-role="callout">
          <span class="sug-ha-callout-label">TARGET PART</span>
          <span class="sug-ha-callout-value" data-role="part-name">部位をタップして表示</span>
        </div>

        <div class="sug-ha-views">
          <div class="sug-ha-view-group">
            <button type="button" class="sug-ha-view-btn" data-view="FRONT">FRONT</button>
            <button type="button" class="sug-ha-view-btn" data-view="SIDE">SIDE</button>
            <button type="button" class="sug-ha-view-btn" data-view="BACK">BACK</button>
          </div>
          <button type="button" class="sug-ha-view-btn sug-ha-reset-btn" data-view="RESET">RESET</button>
        </div>

        <div class="sug-ha-loader" data-role="loader">
          <div class="sug-ha-spinner"></div>
          <div class="sug-ha-loader-text" data-role="loader-text">LOADING 3D MODEL...</div>
        </div>
      </div>

      <div class="sug-ha-metrics" data-role="metrics">
        ${MEASUREMENT_POINTS.map(
          (p) => `
          <button type="button" class="sug-ha-metric-card" data-metric="${p.key}">
            <span class="sug-ha-metric-head">
              <span class="sug-ha-metric-name">${p.label}</span>
              <span class="sug-ha-metric-space is-empty" data-metric-space="${p.key}"></span>
            </span>
            <span class="sug-ha-metric-val is-unmeasured" data-metric-val="${p.key}">未測定</span>
          </button>
        `
        ).join('')}
      </div>

      <div class="sug-ha-footer">
        <span>ドラッグで回転 / ピンチで拡大縮小 / 部位タップで名称表示</span>
        <span>3D Data: Z-Anatomy - The libre 3D atlas of anatomy (CC BY-SA 4.0) / BodyParts3D - DBCLS (CC BY-SA 2.1 JP)</span>
      </div>
    `;

    this.container.appendChild(this.rootEl);

    this.statusEl = this.rootEl.querySelector('[data-role="status"]');
    this.stageEl = this.rootEl.querySelector('[data-role="stage"]');
    this.partNameEl = this.rootEl.querySelector('[data-role="part-name"]');
    this.loaderEl = this.rootEl.querySelector('[data-role="loader"]');
    this.loaderTextEl = this.rootEl.querySelector('[data-role="loader-text"]');
    this.modeBtns = Array.from(this.rootEl.querySelectorAll('.sug-ha-mode-btn'));
    this.viewBtns = Array.from(this.rootEl.querySelectorAll('.sug-ha-view-btn'));
    this.metricCards = Array.from(this.rootEl.querySelectorAll('.sug-ha-metric-card'));
  }

  _renderFallback() {
    this.statusEl.textContent = 'STATIC PREVIEW';
    this.loaderEl.classList.add('is-hidden');
    const views = this.stageEl.querySelector('.sug-ha-views');
    if (views) views.style.display = 'none';
    const callout = this.stageEl.querySelector('.sug-ha-callout');
    if (callout) callout.style.display = 'none';

    const fb = document.createElement('div');
    fb.className = 'sug-ha-fallback';
    fb.innerHTML = `
      <img src="${this._url('fallback/human-fallback.png')}" alt="S.u.G AI HUMAN ANALYSIS 3D 静止画プレビュー" />
      <p class="sug-ha-fallback-note">3D表示が利用できないため静止画プレビューを表示しています</p>
    `;
    this.stageEl.appendChild(fb);
  }

  _initThree() {
    const w = this.stageEl.clientWidth || 375;
    const h = this.stageEl.clientHeight || 440;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x03060c);
    this.scene.fog = new THREE.FogExp2(0x03060c, 0.085);

    this.camera = new THREE.PerspectiveCamera(36, w / h, 0.1, 30);
    this.defaultCamPos = new THREE.Vector3(0, 1.05, 3.55);
    this.defaultTarget = new THREE.Vector3(0, 0.86, 0);
    this.camera.position.copy(this.defaultCamPos);

    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance',
    });
    this.renderer.setPixelRatio(this.currentDpr);
    this.renderer.setSize(w, h, false);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.12;

    this.canvas = this.renderer.domElement;
    this.canvas.className = 'sug-ha-canvas';
    this.stageEl.insertBefore(this.canvas, this.stageEl.firstChild);

    this.controls = new OrbitControls(this.camera, this.canvas);
    this.controls.target.copy(this.defaultTarget);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.065;
    this.controls.enablePan = false;
    this.controls.minDistance = 1.15;
    this.controls.maxDistance = 4.4;
    this.controls.minPolarAngle = 0.2;
    this.controls.maxPolarAngle = Math.PI * 0.53;
    this.controls.autoRotate = true;
    this.controls.autoRotateSpeed = 1.05;
    this.controls.touches = {
      ONE: THREE.TOUCH.ROTATE,
      TWO: THREE.TOUCH.DOLLY_ROTATE,
    };

    // Lights
    const hemi = new THREE.HemisphereLight(0xbbe8ff, 0x0a1322, 0.85);
    this.scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xf2f8ff, 1.8);
    keyLight.position.set(1.8, 3.2, 2.5);
    this.scene.add(keyLight);

    const rimCyan = new THREE.DirectionalLight(0x38e4ff, 1.6);
    rimCyan.position.set(-2.2, 1.8, -2.0);
    this.scene.add(rimCyan);

    const fillPink = new THREE.DirectionalLight(0xff4d94, 0.65);
    fillPink.position.set(2.0, 0.9, -1.6);
    this.scene.add(fillPink);

    // Loaders
    this.dracoLoader = new DRACOLoader();
    this.dracoLoader.setDecoderPath(this._url('lib/draco/gltf/'));
    this.gltfLoader = new GLTFLoader();
    this.gltfLoader.setDRACOLoader(this.dracoLoader);

    this.raycaster = new THREE.Raycaster();
    this.pointer = new THREE.Vector2();

    this.rootModelGroup = new THREE.Group();
    this.scene.add(this.rootModelGroup);

    this._initSharedMaterials();
  }

  _initSharedMaterials() {
    this.scanUniforms = {
      uScanY: { value: 0.85 },
      uTime: { value: 0 },
    };

    // Silver-white semi-transparent body
    this.bodyBaseMaterial = new THREE.MeshStandardMaterial({
      color: new THREE.Color(0xb8d4f0),
      emissive: new THREE.Color(0x071828),
      emissiveIntensity: 0.25,
      roughness: 0.35,
      metalness: 0.3,
      transparent: true,
      opacity: 0.16,
      depthWrite: false,
      side: THREE.FrontSide,
    });

    // Neon Fresnel contour shader for body silhouette
    this.bodyNeonMaterial = new THREE.ShaderMaterial({
      uniforms: {
        uColor: { value: new THREE.Color(0x38e4ff) },
        uRimColor: { value: new THREE.Color(0xeef6ff) },
        uScanY: this.scanUniforms.uScanY,
        uTime: this.scanUniforms.uTime,
        uScanMode: { value: 0.0 },
      },
      vertexShader: `
        varying vec3 vNormalW;
        varying vec3 vViewDir;
        varying vec3 vWorldPos;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldPos = wp.xyz;
          vNormalW = normalize(mat3(modelMatrix) * normal);
          vViewDir = normalize(cameraPosition - wp.xyz);
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        uniform vec3 uColor;
        uniform vec3 uRimColor;
        uniform float uScanY;
        uniform float uTime;
        uniform float uScanMode;
        varying vec3 vNormalW;
        varying vec3 vViewDir;
        varying vec3 vWorldPos;
        void main() {
          float ndotv = clamp(abs(dot(normalize(vNormalW), normalize(vViewDir))), 0.0, 1.0);
          float fresnel = pow(1.0 - ndotv, 3.0);
          float scanDist = abs(vWorldPos.y - uScanY);
          float scanBand = exp(-scanDist * 48.0) * 0.65;
          float holoLines = uScanMode > 0.5 ? smoothstep(0.55, 1.0, 0.5 + 0.5 * sin(vWorldPos.y * 150.0 - uTime * 4.5)) * 0.28 : 0.0;
          vec3 col = mix(uColor, uRimColor, fresnel * 0.5) + uColor * scanBand * 0.8;
          float alpha = clamp(fresnel * 0.85 + scanBand * 0.45 + holoLines * (0.35 + fresnel * 0.65), 0.0, 0.9);
          gl_FragColor = vec4(col, alpha);
        }
      `,
      transparent: true,
      depthWrite: false,
      blending: THREE.NormalBlending,
      side: THREE.FrontSide,
    });

    // Scan wireframe overlay
    this.scanWireMaterial = new THREE.MeshBasicMaterial({
      color: new THREE.Color(0x38e4ff),
      wireframe: true,
      transparent: true,
      opacity: 0.22,
      depthWrite: false,
    });

    // Muscle pink material
    this.muscleMaterial = new THREE.MeshStandardMaterial({
      color: new THREE.Color(0xff5298),
      emissive: new THREE.Color(0x36081d),
      emissiveIntensity: 0.35,
      roughness: 0.42,
      metalness: 0.12,
    });

    // Skeleton silver-white material
    this.skeletonMaterial = new THREE.MeshStandardMaterial({
      color: new THREE.Color(0xe6eef8),
      emissive: new THREE.Color(0x0a1c2e),
      emissiveIntensity: 0.25,
      roughness: 0.36,
      metalness: 0.22,
    });

    // Ghosted inner skeleton for BODY / SCAN modes
    this.skeletonGhostMaterial = new THREE.MeshBasicMaterial({
      color: new THREE.Color(0x7cd8ff),
      transparent: true,
      opacity: 0.18,
      depthWrite: false,
    });

    // Highlight material for tapped part
    this.highlightMaterial = new THREE.MeshStandardMaterial({
      color: new THREE.Color(0x38e4ff),
      emissive: new THREE.Color(0x38e4ff),
      emissiveIntensity: 0.65,
      roughness: 0.25,
      metalness: 0.2,
    });
  }

  _buildEnvironment() {
    this.envGroup = new THREE.Group();
    this.scene.add(this.envGroup);

    // Analysis grid on floor
    const grid = new THREE.GridHelper(3.4, 24, 0x38e4ff, 0x0e2a42);
    grid.position.y = 0.001;
    grid.material.transparent = true;
    grid.material.opacity = 0.35;
    this.envGroup.add(grid);

    // Circular hologram rings on floor
    this.holoRings = [];
    const ringSpecs = [
      { inner: 0.42, outer: 0.445, opacity: 0.65, speed: 0.25 },
      { inner: 0.68, outer: 0.695, opacity: 0.42, speed: -0.18 },
      { inner: 0.96, outer: 0.985, opacity: 0.55, speed: 0.12 },
      { inner: 1.25, outer: 1.26, opacity: 0.26, speed: -0.08 },
    ];

    ringSpecs.forEach((spec, idx) => {
      const geo = new THREE.RingGeometry(spec.inner, spec.outer, 72, 1, 0, idx % 2 === 0 ? Math.PI * 1.82 : Math.PI * 2);
      const mat = new THREE.MeshBasicMaterial({
        color: idx === 1 ? 0xff4d94 : 0x38e4ff,
        transparent: true,
        opacity: spec.opacity,
        side: THREE.DoubleSide,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      const ring = new THREE.Mesh(geo, mat);
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = 0.003 + idx * 0.0005;
      ring.userData.rotSpeed = spec.speed;
      this.envGroup.add(ring);
      this.holoRings.push(ring);
    });

    // Subtle glowing floor disc
    const discGeo = new THREE.CircleGeometry(0.95, 64);
    const discMat = new THREE.MeshBasicMaterial({
      color: 0x0b3954,
      transparent: true,
      opacity: 0.16,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const disc = new THREE.Mesh(discGeo, discMat);
    disc.rotation.x = -Math.PI / 2;
    disc.position.y = 0.0015;
    this.envGroup.add(disc);

    // Vertical moving scanline ring + laser disc
    this.scanLineGroup = new THREE.Group();
    const scanRingGeo = new THREE.RingGeometry(0.38, 0.415, 64);
    const scanRingMat = new THREE.MeshBasicMaterial({
      color: 0x38e4ff,
      transparent: true,
      opacity: 0.82,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.scanRingMesh = new THREE.Mesh(scanRingGeo, scanRingMat);
    this.scanRingMesh.rotation.x = -Math.PI / 2;
    this.scanLineGroup.add(this.scanRingMesh);

    const scanDiscGeo = new THREE.CircleGeometry(0.39, 48);
    const scanDiscMat = new THREE.MeshBasicMaterial({
      color: 0x38e4ff,
      transparent: true,
      opacity: 0.08,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.scanDiscMesh = new THREE.Mesh(scanDiscGeo, scanDiscMat);
    this.scanDiscMesh.rotation.x = -Math.PI / 2;
    this.scanLineGroup.add(this.scanDiscMesh);

    this.scene.add(this.scanLineGroup);
  }

  _buildMeasurementMarkers() {
    this.markerGroup = new THREE.Group();
    this.markerMeshes = [];
    this.scene.add(this.markerGroup);

    const coreGeo = new THREE.SphereGeometry(0.017, 16, 16);
    const haloGeo = new THREE.RingGeometry(0.025, 0.034, 24);

    for (const point of MEASUREMENT_POINTS) {
      for (const pos of point.positions) {
        const coreMat = new THREE.MeshBasicMaterial({
          color: 0x38e4ff,
          transparent: true,
          opacity: 0.95,
        });
        const core = new THREE.Mesh(coreGeo, coreMat);
        core.position.set(pos[0], pos[1], pos[2]);
        core.userData = {
          isMarker: true,
          metricKey: point.key,
          label: point.label,
          en: point.en,
        };

        const haloMat = new THREE.MeshBasicMaterial({
          color: 0x38e4ff,
          transparent: true,
          opacity: 0.55,
          side: THREE.DoubleSide,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
        });
        const halo = new THREE.Mesh(haloGeo, haloMat);
        halo.userData.isHalo = true;
        core.add(halo);

        this.markerGroup.add(core);
        this.markerMeshes.push(core);
      }
    }
  }

  _bindEvents() {
    // Mode buttons
    this.modeBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        this.setMode(btn.dataset.mode);
      });
    });

    // View preset buttons
    this.viewBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        const view = btn.dataset.view;
        if (view === 'RESET') {
          this.resetView();
        } else {
          this.setCameraPreset(view);
        }
      });
    });

    // Metric cards click -> highlight corresponding 3D marker
    this.metricCards.forEach((card) => {
      card.addEventListener('click', () => {
        const key = card.dataset.metric;
        this._selectMetric(key);
      });
    });

    // OrbitControls 5-second auto-rotate resume
    this.controls.addEventListener('start', () => {
      this.controls.autoRotate = false;
      this.activeTransition = null;
      this._clearAutoRotateTimer();
      this.statusEl.textContent = 'INTERACTIVE';
    });

    this.controls.addEventListener('end', () => {
      this._scheduleAutoRotateResume();
    });

    // Tap vs drag detection on canvas
    let downX = 0;
    let downY = 0;
    let downTime = 0;

    this._onPointerDown = (e) => {
      downX = e.clientX;
      downY = e.clientY;
      downTime = performance.now();
    };

    this._onPointerUp = (e) => {
      const dx = e.clientX - downX;
      const dy = e.clientY - downY;
      const dt = performance.now() - downTime;
      if (Math.hypot(dx, dy) < 7 && dt < 450) {
        this._handleTap(e.clientX, e.clientY);
      }
    };

    this.canvas.addEventListener('pointerdown', this._onPointerDown);
    this.canvas.addEventListener('pointerup', this._onPointerUp);

    // ResizeObserver for responsive container
    this.resizeObserver = new ResizeObserver(() => this._handleResize());
    this.resizeObserver.observe(this.stageEl);

    // IntersectionObserver & visibilitychange to pause rendering when hidden
    this.intersectionObserver = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        this.isVisible = entry ? entry.isIntersecting : true;
        this._syncLoopState();
      },
      { threshold: 0.05 }
    );
    this.intersectionObserver.observe(this.rootEl);

    this._onVisibilityChange = () => {
      this.isDocumentVisible = !document.hidden;
      this._syncLoopState();
    };
    document.addEventListener('visibilitychange', this._onVisibilityChange);
  }

  _clearAutoRotateTimer() {
    if (this.autoRotateTimer) {
      clearTimeout(this.autoRotateTimer);
      this.autoRotateTimer = null;
    }
  }

  _scheduleAutoRotateResume() {
    this._clearAutoRotateTimer();
    this.statusEl.textContent = 'RESUME IN 5S';
    this.autoRotateTimer = setTimeout(() => {
      if (!this.disposed && this.controls) {
        this.controls.autoRotate = true;
        this.statusEl.textContent = 'AUTO ROTATE';
      }
    }, this.autoRotateDelayMs);
  }

  _handleResize() {
    if (this.disposed || !this.renderer || !this.camera) return;
    const w = this.stageEl.clientWidth;
    const h = this.stageEl.clientHeight;
    if (w <= 0 || h <= 0) return;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h, false);
  }

  _syncLoopState() {
    if (this.disposed) return;
    const shouldRun = this.isVisible && this.isDocumentVisible;
    if (shouldRun && !this.rafId) {
      this.lastFrameTime = performance.now();
      this._startLoop();
    } else if (!shouldRun && this.rafId) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  _startLoop() {
    if (this.disposed || this.rafId) return;
    const tick = (now) => {
      if (this.disposed) return;
      this.rafId = requestAnimationFrame(tick);

      const dt = Math.min((now - this.lastFrameTime) / 1000, 0.1);
      this.lastFrameTime = now;

      // Dynamic resolution scaling check
      this._updateAdaptiveResolution(dt);

      // Smooth camera transition
      if (this.activeTransition) {
        const t = Math.min((now - this.activeTransition.startTime) / this.activeTransition.duration, 1);
        const ease = 1 - Math.pow(1 - t, 3);
        this.camera.position.lerpVectors(this.activeTransition.fromPos, this.activeTransition.toPos, ease);
        this.controls.target.lerpVectors(this.activeTransition.fromTarget, this.activeTransition.toTarget, ease);
        if (t >= 1) {
          this.activeTransition = null;
        }
      }

      this.controls.update();

      // Animate scanline (0.04m -> 1.72m)
      const sec = now * 0.001;
      const scanY = 0.05 + (0.5 + 0.5 * Math.sin(sec * 1.45)) * 1.66;
      this.scanUniforms.uScanY.value = scanY;
      this.scanUniforms.uTime.value = sec;
      if (this.scanLineGroup) {
        this.scanLineGroup.position.y = scanY;
      }

      // Rotate floor hologram rings
      for (const ring of this.holoRings) {
        ring.rotation.z += ring.userData.rotSpeed * dt;
      }

      // Billboard & pulse cyan measurement markers
      const pulse = 1 + 0.16 * Math.sin(sec * 3.5);
      for (const m of this.markerMeshes) {
        const isSel = this.selectedMetricKey && m.userData.metricKey === this.selectedMetricKey;
        m.scale.setScalar(isSel ? pulse * 1.45 : pulse);
        const halo = m.children[0];
        if (halo) {
          halo.quaternion.copy(this.camera.quaternion);
        }
      }

      this.renderer.render(this.scene, this.camera);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  _updateAdaptiveResolution(dt) {
    if (dt <= 0) return;
    this.frameTimes.push(dt);
    if (this.frameTimes.length < 30) return;
    const avgDt = this.frameTimes.reduce((a, b) => a + b, 0) / this.frameTimes.length;
    this.frameTimes.length = 0;
    this.measuredFps = Math.round(1 / avgDt);

    if (this.measuredFps < 42 && this.currentDpr > 1.0) {
      this.currentDpr = Math.max(1.0, +(this.currentDpr - 0.25).toFixed(2));
      this.renderer.setPixelRatio(this.currentDpr);
    } else if (this.measuredFps > 56 && this.currentDpr < this.maxDpr) {
      this.currentDpr = Math.min(this.maxDpr, +(this.currentDpr + 0.25).toFixed(2));
      this.renderer.setPixelRatio(this.currentDpr);
    }
  }

  async _loadGLB(key, filename, label) {
    if (this.modelGroups[key]) return this.modelGroups[key];
    if (this.loadingPromises[key]) return this.loadingPromises[key];

    this.loaderEl.classList.remove('is-hidden');
    this.loaderTextEl.textContent = `LOADING ${label}...`;

    const url = this._url(`models/${filename}`);
    this.loadingPromises[key] = new Promise((resolve, reject) => {
      this.gltfLoader.load(
        url,
        (gltf) => {
          const group = gltf.scene;
          group.traverse((obj) => {
            if (obj.isMesh && obj.geometry && !obj.geometry.attributes.normal) {
              obj.geometry.computeVertexNormals();
            }
          });
          group.visible = false;
          this.rootModelGroup.add(group);
          this.modelGroups[key] = group;
          resolve(group);
        },
        (xhr) => {
          if (xhr.total > 0) {
            const pct = Math.min(100, Math.round((xhr.loaded / xhr.total) * 100));
            this.loaderTextEl.textContent = `LOADING ${label}... ${pct}%`;
          }
        },
        (err) => {
          reject(err);
        }
      );
    });

    try {
      const result = await this.loadingPromises[key];
      return result;
    } catch (err) {
      delete this.loadingPromises[key];
      throw err;
    } finally {
      this.loaderEl.classList.add('is-hidden');
    }
  }

  async setMode(mode) {
    const normalized = String(mode || 'BODY').toUpperCase();
    this.currentMode = normalized;
    this._clearPartSelection();

    this.modeBtns.forEach((btn) => {
      const active = btn.dataset.mode === normalized;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-selected', active ? 'true' : 'false');
    });

    // Prioritize lightweight body_shell.glb (78.7 KB); lazy-load heavy meshes only when requested
    try {
      if (normalized === 'BODY' || normalized === 'SCAN') {
        await this._loadGLB('body', 'body_shell.glb', 'BODY SHELL');
      } else if (normalized === 'MUSCLE') {
        await this._loadGLB('muscle', 'muscle.glb', 'MUSCLE');
      } else if (normalized === 'SKELETON') {
        await this._loadGLB('skeleton', 'skeleton.glb', 'SKELETON');
      }
    } catch (err) {
      console.error('SUGHumanAnalysisViewer model load failed:', err);
      if (!this.disposed && !this._fallbackRendered) {
        this._fallbackRendered = true;
        this._renderFallback();
      }
      return;
    }

    if (!this.disposed) {
      this._applyModeVisibility();
      this.rootEl.dispatchEvent(new CustomEvent('sug:mode-change', { detail: { mode: normalized } }));
    }
  }

  _applyModeVisibility() {
    const mode = this.currentMode;

    // Hide all first
    Object.values(this.modelGroups).forEach((g) => {
      if (g) g.visible = false;
    });

    // Clean any temporary body neon/wire clone
    if (this.bodyNeonGroup) {
      this.bodyNeonGroup.visible = false;
    }

    if (mode === 'BODY') {
      this.bodyNeonMaterial.uniforms.uScanMode.value = 0.0;
      if (this.modelGroups.body) {
        this.modelGroups.body.visible = true;
        this.modelGroups.body.traverse((obj) => {
          if (obj.isMesh) {
            obj.material = this.bodyBaseMaterial;
            obj.renderOrder = 2;
          }
        });
        this._ensureBodyNeonOverlay(false);
      }
      if (this.modelGroups.skeleton) {
        this.modelGroups.skeleton.visible = true;
        this.modelGroups.skeleton.traverse((obj) => {
          if (obj.isMesh) {
            obj.material = this.skeletonGhostMaterial;
            obj.renderOrder = 1;
          }
        });
      }
      if (this.scanDiscMesh) this.scanDiscMesh.material.opacity = 0.08;
    } else if (mode === 'MUSCLE') {
      if (this.modelGroups.muscle) {
        this.modelGroups.muscle.visible = true;
        this.modelGroups.muscle.traverse((obj) => {
          if (obj.isMesh) {
            obj.material = this.muscleMaterial;
            obj.renderOrder = 1;
          }
        });
      }
      if (this.scanDiscMesh) this.scanDiscMesh.material.opacity = 0.06;
    } else if (mode === 'SKELETON') {
      if (this.modelGroups.skeleton) {
        this.modelGroups.skeleton.visible = true;
        this.modelGroups.skeleton.traverse((obj) => {
          if (obj.isMesh) {
            obj.material = this.skeletonMaterial;
            obj.renderOrder = 1;
          }
        });
      }
      if (this.scanDiscMesh) this.scanDiscMesh.material.opacity = 0.06;
    } else if (mode === 'SCAN') {
      this.bodyNeonMaterial.uniforms.uScanMode.value = 1.0;
      if (this.modelGroups.body) {
        this.modelGroups.body.visible = true;
        this.modelGroups.body.traverse((obj) => {
          if (obj.isMesh) {
            obj.material = this.scanWireMaterial;
            obj.renderOrder = 2;
          }
        });
        this._ensureBodyNeonOverlay(true);
      }
      if (this.modelGroups.skeleton) {
        this.modelGroups.skeleton.visible = true;
        this.modelGroups.skeleton.traverse((obj) => {
          if (obj.isMesh) {
            obj.material = this.skeletonGhostMaterial;
            obj.renderOrder = 1;
          }
        });
      }
      if (this.scanDiscMesh) this.scanDiscMesh.material.opacity = 0.16;
    }
  }

  _ensureBodyNeonOverlay() {
    if (!this.modelGroups.body) return;
    if (!this.bodyNeonGroup) {
      this.bodyNeonGroup = this.modelGroups.body.clone(true);
      this.bodyNeonGroup.traverse((obj) => {
        if (obj.isMesh) {
          obj.material = this.bodyNeonMaterial;
          obj.renderOrder = 3;
          obj.userData = { ...obj.userData, isOverlay: true };
        }
      });
      this.rootModelGroup.add(this.bodyNeonGroup);
    }
    this.bodyNeonGroup.visible = true;
  }

  setCameraPreset(preset) {
    const p = String(preset || 'FRONT').toUpperCase();
    const target = this.defaultTarget.clone();
    let toPos;
    if (p === 'FRONT') {
      toPos = new THREE.Vector3(0, 1.05, 3.55);
    } else if (p === 'SIDE') {
      toPos = new THREE.Vector3(3.55, 1.05, 0);
    } else if (p === 'BACK') {
      toPos = new THREE.Vector3(0, 1.05, -3.55);
    } else {
      toPos = this.defaultCamPos.clone();
    }

    this.controls.autoRotate = false;
    this._scheduleAutoRotateResume();

    this.activeTransition = {
      fromPos: this.camera.position.clone(),
      toPos,
      fromTarget: this.controls.target.clone(),
      toTarget: target,
      startTime: performance.now(),
      duration: 480,
    };

    this.viewBtns.forEach((b) => {
      b.classList.toggle('is-active', b.dataset.view === p);
    });
  }

  resetView() {
    this._clearPartSelection();
    this.selectedMetricKey = null;
    this.metricCards.forEach((c) => c.classList.remove('is-selected'));

    this.viewBtns.forEach((b) => b.classList.remove('is-active'));
    this.activeTransition = {
      fromPos: this.camera.position.clone(),
      toPos: this.defaultCamPos.clone(),
      fromTarget: this.controls.target.clone(),
      toTarget: this.defaultTarget.clone(),
      startTime: performance.now(),
      duration: 480,
    };
    this._clearAutoRotateTimer();
    this.controls.autoRotate = true;
    this.statusEl.textContent = 'AUTO ROTATE';
    this.partNameEl.textContent = '部位をタップして表示';
  }

  _clearPartSelection() {
    if (this.selectedMesh && this.selectedMeshOrigMaterial) {
      this.selectedMesh.material = this.selectedMeshOrigMaterial;
    }
    this.selectedMesh = null;
    this.selectedMeshOrigMaterial = null;
  }

  _handleTap(clientX, clientY) {
    const rect = this.canvas.getBoundingClientRect();
    this.pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    this.pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;

    this.raycaster.setFromCamera(this.pointer, this.camera);

    // 1. Check measurement markers first
    const markerHits = this.raycaster.intersectObjects(this.markerMeshes, false);
    if (markerHits.length > 0) {
      const hit = markerHits[0].object;
      this._selectMetric(hit.userData.metricKey);
      return;
    }

    // 2. Check active anatomical meshes
    const targets = [];
    if (this.currentMode === 'MUSCLE' && this.modelGroups.muscle) {
      targets.push(this.modelGroups.muscle);
    } else if (this.currentMode === 'SKELETON' && this.modelGroups.skeleton) {
      targets.push(this.modelGroups.skeleton);
    } else if (this.modelGroups.body) {
      targets.push(this.modelGroups.body);
    }

    const hits = this.raycaster.intersectObjects(targets, true);
    if (hits.length > 0) {
      const mesh = hits[0].object;
      if (mesh.isMesh) {
        this._clearPartSelection();
        if (this.currentMode === 'MUSCLE' || this.currentMode === 'SKELETON') {
          this.selectedMesh = mesh;
          this.selectedMeshOrigMaterial = mesh.material;
          mesh.material = this.highlightMaterial;
        }
        const rawName = mesh.userData?.nameDetail || mesh.userData?.name || mesh.parent?.userData?.nameDetail || mesh.name;
        const display = translateAnatomyName(rawName);
        this.partNameEl.textContent = display;
        this.rootEl.dispatchEvent(
          new CustomEvent('sug:part-select', {
            detail: { rawName, displayName: display, mode: this.currentMode },
          })
        );
      }
    }
  }

  _selectMetric(key) {
    this.selectedMetricKey = key;
    this.metricCards.forEach((c) => {
      c.classList.toggle('is-selected', c.dataset.metric === key);
    });
    const pt = MEASUREMENT_POINTS.find((p) => p.key === key);
    if (pt) {
      const val = this.metrics[key] || '未測定';
      this.partNameEl.textContent = `${pt.label}（${pt.en}）：${val}`;
    }
  }

  /**
   * Public API: update measurement values from MediaPipe or existing HP functions.
   * Unmeasured, null, or missing values revert to "未測定" (never leaving stale numbers).
   * @param {Object|null} data
   * @param {{ space?: '2D'|'3D'|'2d'|'3d', clearMissing?: boolean }} options
   */
  updateMetrics(data = {}, options = {}) {
    if (data === null) {
      data = {
        head: '未測定',
        shoulder: '未測定',
        thorax: '未測定',
        pelvis: '未測定',
        knee: '未測定',
        ankle: '未測定',
      };
    }
    if (typeof data !== 'object') return;

    const defaultSpace = options.space ? String(options.space).toUpperCase() : '';
    const mapping = {
      head: data.head,
      shoulder: data.shoulder ?? data.shoulderDiff,
      thorax: data.thorax,
      pelvis: data.pelvis ?? data.pelvisDiff,
      knee: data.knee ?? data.rightKnee ?? data.leftKnee,
      ankle: data.ankle,
    };

    for (const [key, entry] of Object.entries(mapping)) {
      if (entry === undefined) {
        if (!options.clearMissing) continue;
      }
      const valEl = this.rootEl.querySelector(`[data-metric-val="${key}"]`);
      const spaceEl = this.rootEl.querySelector(`[data-metric-space="${key}"]`);
      if (!valEl) continue;

      let rawVal = entry;
      let entrySpace = defaultSpace;
      if (entry && typeof entry === 'object' && 'value' in entry) {
        rawVal = entry.value;
        entrySpace = entry.space ? String(entry.space).toUpperCase() : defaultSpace;
      }

      if (rawVal === undefined || rawVal === null || rawVal === '' || rawVal === '未測定') {
        this.metrics[key] = '未測定';
        valEl.textContent = '未測定';
        valEl.classList.add('is-unmeasured');
        if (spaceEl) {
          spaceEl.textContent = '';
          spaceEl.className = 'sug-ha-metric-space is-empty';
        }
      } else {
        const str = String(rawVal);
        this.metrics[key] = entrySpace ? `${str} (${entrySpace === '3D' ? '3D推定角度' : '2D推定'})` : str;
        valEl.textContent = str;
        valEl.classList.remove('is-unmeasured');
        if (spaceEl) {
          if (entrySpace === '3D') {
            spaceEl.textContent = '3D推定角度';
            spaceEl.className = 'sug-ha-metric-space is-3d';
          } else if (entrySpace === '2D') {
            spaceEl.textContent = '2D推定';
            spaceEl.className = 'sug-ha-metric-space is-2d';
          } else {
            spaceEl.textContent = '';
            spaceEl.className = 'sug-ha-metric-space is-empty';
          }
        }
      }
    }
  }

  /**
   * Public API: compute metrics from MediaPipe Pose landmarks.
   * - landmarks2D: image-plane normalized coordinates -> labeled as "2D推定"
   * - worldLandmarks3D (optional): metric 3D world coordinates -> labeled as "3D推定角度"
   * Any disappeared or low-visibility landmark (<= 0.5) immediately reverts to "未測定".
   */
  setPoseLandmarks(landmarks2D, worldLandmarks3D = null, videoW = 0, videoH = 0) {
    const update = {
      head: '未測定',
      shoulder: '未測定',
      thorax: '未測定',
      pelvis: '未測定',
      knee: '未測定',
      ankle: '未測定',
    };

    const has2D = Array.isArray(landmarks2D) && landmarks2D.length >= 29;
    const has3D = Array.isArray(worldLandmarks3D) && worldLandmarks3D.length >= 29;
    if (!has2D && !has3D) {
      this.updateMetrics(update, { clearMissing: true });
      return;
    }

    const vis = (arr, idx) => (arr && arr[idx] && (arr[idx].visibility ?? 1) >= 0.5 && (arr[idx].presence ?? 1) >= 0.5 ? arr[idx] : null);
    const ref2D = has2D ? landmarks2D : worldLandmarks3D;

    const nose = vis(ref2D, 0);
    const ls2 = vis(ref2D, 11);
    const rs2 = vis(ref2D, 12);
    const lh2 = vis(ref2D, 23);
    const rh2 = vis(ref2D, 24);
    const lk2 = vis(ref2D, 25);
    const rk2 = vis(ref2D, 26);
    const la2 = vis(ref2D, 27);
    const ra2 = vis(ref2D, 28);

    const ls3 = has3D ? vis(worldLandmarks3D, 11) : null;
    const rs3 = has3D ? vis(worldLandmarks3D, 12) : null;
    const lh3 = has3D ? vis(worldLandmarks3D, 23) : null;
    const rh3 = has3D ? vis(worldLandmarks3D, 24) : null;
    const lk3 = has3D ? vis(worldLandmarks3D, 25) : null;
    const rk3 = has3D ? vis(worldLandmarks3D, 26) : null;
    const la3 = has3D ? vis(worldLandmarks3D, 27) : null;
    const ra3 = has3D ? vis(worldLandmarks3D, 28) : null;

    if (nose) {
      update.head = { value: '検出済', space: has3D ? '3D' : '2D' };
    }
    if (ls3 && rs3) {
      const deg = (Math.atan2(ls3.y - rs3.y, Math.hypot(ls3.x - rs3.x, ls3.z - rs3.z)) * 180) / Math.PI;
      update.shoulder = { value: `${deg >= 0 ? '+' : ''}${deg.toFixed(1)}°`, space: '3D' };
    } else if (ls2 && rs2) {
      const deg = (Math.atan2((ls2.y - rs2.y) * (videoH || 1), Math.abs(ls2.x - rs2.x) * (videoW || 1)) * 180) / Math.PI;
      update.shoulder = { value: `${deg >= 0 ? '+' : ''}${deg.toFixed(1)}°`, space: '2D' };
    }
    if ((ls2 && rs2 && lh2 && rh2) || (ls3 && rs3 && lh3 && rh3)) {
      update.thorax = { value: '検出済', space: ls3 && rs3 && lh3 && rh3 ? '3D' : '2D' };
    }
    if (lh3 && rh3) {
      const deg = (Math.atan2(lh3.y - rh3.y, Math.hypot(lh3.x - rh3.x, lh3.z - rh3.z)) * 180) / Math.PI;
      update.pelvis = { value: `${deg >= 0 ? '+' : ''}${deg.toFixed(1)}°`, space: '3D' };
    } else if (lh2 && rh2) {
      const deg = (Math.atan2((lh2.y - rh2.y) * (videoH || 1), Math.abs(lh2.x - rh2.x) * (videoW || 1)) * 180) / Math.PI;
      update.pelvis = { value: `${deg >= 0 ? '+' : ''}${deg.toFixed(1)}°`, space: '2D' };
    }
    if (lh3 && lk3 && la3) {
      const angle = this._angleDeg3D(lh3, lk3, la3);
      update.knee = { value: `L ${angle.toFixed(0)}°`, space: '3D' };
    } else if (rh3 && rk3 && ra3) {
      const angle = this._angleDeg3D(rh3, rk3, ra3);
      update.knee = { value: `R ${angle.toFixed(0)}°`, space: '3D' };
    } else if (lh2 && lk2 && la2) {
      const angle = this._angleDeg2D(lh2, lk2, la2, videoW, videoH);
      update.knee = { value: `L ${angle.toFixed(0)}°`, space: '2D' };
    } else if (rh2 && rk2 && ra2) {
      const angle = this._angleDeg2D(rh2, rk2, ra2, videoW, videoH);
      update.knee = { value: `R ${angle.toFixed(0)}°`, space: '2D' };
    }
    if (la3 || ra3) {
      update.ankle = { value: '検出済', space: '3D' };
    } else if (la2 || ra2) {
      update.ankle = { value: '検出済', space: '2D' };
    }

    this.updateMetrics(update, { clearMissing: true });
  }

  _angleDeg2D(a, b, c, videoW = 0, videoH = 0) {
    const w = videoW > 0 ? videoW : 1, h = videoH > 0 ? videoH : 1;
    const ba = { x: (a.x - b.x) * w, y: (a.y - b.y) * h };
    const bc = { x: (c.x - b.x) * w, y: (c.y - b.y) * h };
    const dot = ba.x * bc.x + ba.y * bc.y;
    const mag = Math.hypot(ba.x, ba.y) * Math.hypot(bc.x, bc.y);
    if (!mag) return 0;
    return (Math.acos(Math.max(-1, Math.min(1, dot / mag))) * 180) / Math.PI;
  }

  _angleDeg3D(a, b, c) {
    const ba = { x: a.x - b.x, y: a.y - b.y, z: (a.z || 0) - (b.z || 0) };
    const bc = { x: c.x - b.x, y: c.y - b.y, z: (c.z || 0) - (b.z || 0) };
    const dot = ba.x * bc.x + ba.y * bc.y + ba.z * bc.z;
    const mag = Math.hypot(ba.x, ba.y, ba.z) * Math.hypot(bc.x, bc.y, bc.z);
    if (!mag) return 0;
    return (Math.acos(Math.max(-1, Math.min(1, dot / mag))) * 180) / Math.PI;
  }

  getDebugStats() {
    return {
      mode: this.currentMode,
      fps: this.measuredFps,
      pixelRatio: this.currentDpr,
      loadedModels: Object.keys(this.modelGroups).filter((k) => Boolean(this.modelGroups[k])),
      autoRotate: this.controls ? this.controls.autoRotate : false,
    };
  }

  dispose() {
    if (this.disposed) return;
    this.disposed = true;
    if (this.rafId) cancelAnimationFrame(this.rafId);
    this._clearAutoRotateTimer();

    if (this.resizeObserver) this.resizeObserver.disconnect();
    if (this.intersectionObserver) this.intersectionObserver.disconnect();
    if (this._onVisibilityChange) document.removeEventListener('visibilitychange', this._onVisibilityChange);
    if (this.canvas) {
      this.canvas.removeEventListener('pointerdown', this._onPointerDown);
      this.canvas.removeEventListener('pointerup', this._onPointerUp);
    }

    if (this.controls) this.controls.dispose();
    if (this.dracoLoader) this.dracoLoader.dispose();

    if (this.scene) {
      this.scene.traverse((obj) => {
        if (obj.geometry) obj.geometry.dispose();
        if (obj.material) {
          const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
          for (const m of mats) {
            if (m.map) m.map.dispose();
            m.dispose();
          }
        }
      });
    }
    if (this.renderer) {
      this.renderer.dispose();
    }
  }
}

window.SUGHumanAnalysisViewer = SUGHumanAnalysisViewer;
