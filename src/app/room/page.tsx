"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";

type HotspotId = "desk" | "rack" | "bookshelf" | "contact";

interface HotspotInfo {
  id: HotspotId;
  title: string;
  subtitle: string;
  cameraPos: [number, number, number];
  targetPos: [number, number, number];
  items: { label: string; desc: string }[];
}

const HOTSPOTS: Record<HotspotId, HotspotInfo> = {
  desk: {
    id: "desk",
    title: "Workstation & Projects",
    subtitle: "Dual Monitor Setup",
    cameraPos: [0.2, 2.1, 2.6],
    targetPos: [0, 1.35, -1.6],
    items: [
      {
        label: "IT-SUPPORT PRO v3.1",
        desc: "All-in-one Windows & Office CLI toolkit (Network, SMART SSD, Activation, Printer, Repair).",
      },
      {
        label: "3D Room Tour Portfolio",
        desc: "Interactive Three.js workspace built with Next.js & TypeScript.",
      },
      {
        label: "Web & Automation Tools",
        desc: "Custom scripts & web utilities for fast IT troubleshooting.",
      },
    ],
  },
  rack: {
    id: "rack",
    title: "Network & Server Rack",
    subtitle: "Infrastructure & Skills",
    cameraPos: [1.5, 1.9, 1.6],
    targetPos: [2.2, 1.2, -1.4],
    items: [
      {
        label: "Networking",
        desc: "LAN/WAN, DHCP, DNS, VLAN, MikroTik, WiFi & Ethernet troubleshooting.",
      },
      {
        label: "System Administration",
        desc: "Windows 7–11, Windows Server, Active Directory, Registry & DISM/SFC.",
      },
      {
        label: "Hardware & Peripherals",
        desc: "PC/Laptop diagnostics, SSD SMART health, shared printer & driver deployment.",
      },
    ],
  },
  bookshelf: {
    id: "bookshelf",
    title: "About Me",
    subtitle: "Isfan Fajar Anugrah, S.Kom",
    cameraPos: [-1.2, 2.0, 1.6],
    targetPos: [-2.2, 1.3, -1.2],
    items: [
      {
        label: "Pengalaman Kerja",
        desc: "IT Support & Systems Engineering Assistant di RSUD Kota Cilegon (Mar 2022 – Sekarang), melayani 200+ pengguna.",
      },
      {
        label: "Pendidikan",
        desc: "Universitas Serang Raya — S.Kom, Sistem Informasi (2015 – 2020).",
      },
      {
        label: "Sertifikasi Utama",
        desc: "AWS Cloud & Gen AI (Dicoding), Linux & Python Fundamental (Aguna), Digital Talent Scholarship (Komdigi).",
      },
    ],
  },
  contact: {
    id: "contact",
    title: "Contact & Links",
    subtitle: "Cilegon, Banten",
    cameraPos: [0.8, 1.8, 2.0],
    targetPos: [0.8, 1.0, -1.3],
    items: [
      {
        label: "Email & WhatsApp",
        desc: "isfanfajara@gmail.com • +62 822-9818-0777",
      },
      {
        label: "LinkedIn & GitHub",
        desc: "linkedin.com/in/isfan-fajar-anugrah-1b4191280 • github.com/fajarisfan",
      },
    ],
  },
};

const OVERVIEW_CAMERA: [number, number, number] = [4.6, 3.6, 4.8];
const OVERVIEW_TARGET: [number, number, number] = [0, 1.0, -0.4];

export default function RoomTourPage() {
  const mountRef = useRef<HTMLDivElement>(null);
  const [activeId, setActiveId] = useState<HotspotId | null>(null);
  const [hoveredId, setHoveredId] = useState<HotspotId | null>(null);
  const [showFpkSim, setShowFpkSim] = useState(false);
  const [showBuildGame, setShowBuildGame] = useState(false);
  const [buildMode, setBuildMode] = useState<"pc" | "server">("pc");
  const [installedParts, setInstalledParts] = useState<string[]>([]);
  const [isNight, setIsNight] = useState(false);
  const [serverPower, setServerPower] = useState<"on" | "off" | "booting">("on");
  const [pcPower, setPcPower] = useState(true);
  const [rgbOn, setRgbOn] = useState(true);
  const [autoTour, setAutoTour] = useState(false);
  const [avatarError, setAvatarError] = useState(false);
  const [timeStr, setTimeStr] = useState("00:00:00");
  const isNightRef = useRef(false);
  const pcPowerRef = useRef(true);
  const rgbOnRef = useRef(true);
  const serverPowerRef = useRef<"on" | "off" | "booting">("on");
  const bootStartRef = useRef(0);

  useEffect(() => {
    isNightRef.current = isNight;
  }, [isNight]);
  useEffect(() => {
    pcPowerRef.current = pcPower;
  }, [pcPower]);
  useEffect(() => {
    rgbOnRef.current = rgbOn;
  }, [rgbOn]);

  useEffect(() => {
    if (!autoTour) return;
    const order: HotspotId[] = ["desk", "rack", "bookshelf", "contact"];
    let idx = 0;
    focusHotspot(order[0]);
    const id = setInterval(() => {
      idx = (idx + 1) % order.length;
      focusHotspot(order[idx]);
    }, 4500);
    return () => clearInterval(id);
  }, [autoTour]);
  const toggleServerPower = () => {
    if (serverPowerRef.current === "off") {
      serverPowerRef.current = "booting";
      bootStartRef.current = performance.now();
      setServerPower("booting");
      setTimeout(() => {
        if (serverPowerRef.current === "booting") {
          serverPowerRef.current = "on";
          setServerPower("on");
        }
      }, 1500);
    } else if (serverPowerRef.current === "on") {
      serverPowerRef.current = "off";
      setServerPower("off");
    }
  };

  useEffect(() => {
    const updateClock = () => {
      setTimeStr(new Date().toLocaleTimeString("id-ID", { hour12: false }));
    };
    updateClock();
    const id = setInterval(updateClock, 1000);
    return () => clearInterval(id);
  }, []);

  const cameraGoalRef = useRef<{
    pos: THREE.Vector3;
    target: THREE.Vector3;
    active: boolean;
  }>({
    pos: new THREE.Vector3(...OVERVIEW_CAMERA),
    target: new THREE.Vector3(...OVERVIEW_TARGET),
    active: false,
  });

  const focusHotspot = (id: HotspotId | null) => {
    setActiveId(id);
    if (id) {
      const h = HOTSPOTS[id];
      cameraGoalRef.current = {
        pos: new THREE.Vector3(...h.cameraPos),
        target: new THREE.Vector3(...h.targetPos),
        active: true,
      };
    } else {
      cameraGoalRef.current = {
        pos: new THREE.Vector3(...OVERVIEW_CAMERA),
        target: new THREE.Vector3(...OVERVIEW_TARGET),
        active: true,
      };
    }
  };

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xeef2f6);
    scene.fog = new THREE.Fog(0xeef2f6, 10, 22);

    const camera = new THREE.PerspectiveCamera(
      45,
      container.clientWidth / container.clientHeight,
      0.1,
      50
    );
    camera.position.set(...OVERVIEW_CAMERA);

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    container.appendChild(renderer.domElement);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    scene.environment = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;
    controls.target.set(...OVERVIEW_TARGET);
    controls.minDistance = 2.0;
    controls.maxDistance = 9.5;
    controls.maxPolarAngle = Math.PI / 2 - 0.05;

    controls.addEventListener("start", () => {
      cameraGoalRef.current.active = false;
    });

    // Natural daylight lighting
    const hemiLight = new THREE.HemisphereLight(0xffffff, 0xd8cfc4, 0.9);
    hemiLight.position.set(0, 6, 0);
    scene.add(hemiLight);

    const dirLight = new THREE.DirectionalLight(0xfff8ee, 1.3);
    dirLight.position.set(4, 6, 4);
    dirLight.castShadow = true;
    dirLight.shadow.mapSize.set(2048, 2048);
    dirLight.shadow.camera.near = 0.5;
    dirLight.shadow.camera.far = 18;
    dirLight.shadow.camera.left = -5;
    dirLight.shadow.camera.right = 5;
    dirLight.shadow.camera.top = 5;
    dirLight.shadow.camera.bottom = -5;
    scene.add(dirLight);

    // Helper to tag interactive objects
    const interactives: THREE.Object3D[] = [];
    const tagObject = (obj: THREE.Object3D, id: HotspotId) => {
      obj.traverse((child) => {
        child.userData.hotspotId = id;
      });
      interactives.push(obj);
    };

    // --- ROOM STRUCTURE ---
    // Procedural wooden plank floor
    const floorCanvas = document.createElement("canvas");
    floorCanvas.width = 512;
    floorCanvas.height = 512;
    const fCtx = floorCanvas.getContext("2d")!;
    fCtx.fillStyle = "#c8a986";
    fCtx.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 8; i++) {
      fCtx.fillStyle = i % 2 === 0 ? "rgba(139,90,43,0.08)" : "rgba(255,255,255,0.05)";
      fCtx.fillRect(0, i * 64, 512, 64);
      fCtx.fillStyle = "rgba(92,64,51,0.18)";
      fCtx.fillRect(0, i * 64, 512, 2);
    }
    const floorTex = new THREE.CanvasTexture(floorCanvas);
    floorTex.wrapS = THREE.RepeatWrapping;
    floorTex.wrapT = THREE.RepeatWrapping;
    floorTex.repeat.set(3, 3);
    floorTex.colorSpace = THREE.SRGBColorSpace;

    const floor = new THREE.Mesh(
      new THREE.BoxGeometry(6.4, 0.1, 5.2),
      new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.65 })
    );
    floor.position.set(0, -0.05, 0);
    floor.receiveShadow = true;
    scene.add(floor);

    // Baseboards along back & left walls
    const baseboardMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.6 });
    const backBaseboard = new THREE.Mesh(new THREE.BoxGeometry(6.4, 0.12, 0.04), baseboardMat);
    backBaseboard.position.set(0, 0.06, -2.47);
    scene.add(backBaseboard);
    const leftBaseboard = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.12, 5.2), baseboardMat);
    leftBaseboard.position.set(-3.07, 0.06, 0);
    scene.add(leftBaseboard);

    // Blue rug under desk
    const rug = new THREE.Mesh(
      new THREE.BoxGeometry(3.2, 0.02, 2.2),
      new THREE.MeshStandardMaterial({ color: 0x1e3a8a, roughness: 0.95 })
    );
    rug.position.set(0, 0.01, -0.6);
    rug.receiveShadow = true;
    scene.add(rug);

    // Back wall
    const wallMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.9 });
    const backWall = new THREE.Mesh(new THREE.BoxGeometry(6.4, 3.2, 0.12), wallMat);
    backWall.position.set(0, 1.6, -2.54);
    backWall.receiveShadow = true;
    scene.add(backWall);

    // Back wall posters (Cock Sparrer, The Casualties, Persija Jakarta)
    const texLoader = new THREE.TextureLoader();
    const makeImagePoster = (url: string, w: number, h: number, x: number, y: number, z: number, rotY = 0) => {
      const tex = texLoader.load(url);
      tex.colorSpace = THREE.SRGBColorSpace;
      const mesh = new THREE.Mesh(
        new THREE.PlaneGeometry(w, h),
        new THREE.MeshStandardMaterial({ map: tex, roughness: 0.65 })
      );
      mesh.position.set(x, y, z);
      mesh.rotation.y = rotY;
      scene.add(mesh);
    };
    makeImagePoster("/posters/cock-sparrer.jpg", 0.72, 0.96, -1.45, 2.05, -2.47);
    makeImagePoster("/posters/the-casualties.jpg", 0.72, 0.96, 1.45, 2.05, -2.47);
    makeImagePoster("/posters/persija.jpg", 0.78, 0.78, -3.07, 1.85, -1.25, Math.PI / 2);

    // Left wall
    const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.12, 3.2, 5.2), wallMat);
    leftWall.position.set(-3.14, 1.6, 0);
    leftWall.receiveShadow = true;
    scene.add(leftWall);

    // Realistic Window on left wall with mullions & dynamic Day/Night sky
    const oldWindowGroup = new THREE.Group();
    const windowFrame = new THREE.Mesh(
      new THREE.BoxGeometry(0.16, 1.4, 1.8),
      new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.5 })
    );
    windowFrame.position.set(-3.12, 1.8, 0.4);
    oldWindowGroup.add(windowFrame);

    // Window mullions (crossbars)
    const mullionMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.5 });
    const vMullion = new THREE.Mesh(new THREE.BoxGeometry(0.19, 1.32, 0.04), mullionMat);
    vMullion.position.set(-3.12, 1.8, 0.4);
    oldWindowGroup.add(vMullion);
    const hMullion = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.04, 1.72), mullionMat);
    hMullion.position.set(-3.12, 1.8, 0.4);
    oldWindowGroup.add(hMullion);
    scene.add(oldWindowGroup);

    const skyCanvas = document.createElement("canvas");
    skyCanvas.width = 256;
    skyCanvas.height = 192;
    const skyCtx = skyCanvas.getContext("2d")!;
    const skyTex = new THREE.CanvasTexture(skyCanvas);
    skyTex.colorSpace = THREE.SRGBColorSpace;

    const drawSky = (night: boolean) => {
      const grad = skyCtx.createLinearGradient(0, 0, 0, 192);
      if (night) {
        grad.addColorStop(0, "#020617");
        grad.addColorStop(1, "#1e293b");
        skyCtx.fillStyle = grad;
        skyCtx.fillRect(0, 0, 256, 192);
        // Stars & Moon
        skyCtx.fillStyle = "#f8fafc";
        for (let i = 0; i < 28; i++) {
          skyCtx.fillRect((i * 53) % 250, (i * 37) % 130, 2, 2);
        }
        skyCtx.beginPath();
        skyCtx.arc(200, 46, 16, 0, Math.PI * 2);
        skyCtx.fillStyle = "#fef08a";
        skyCtx.fill();
        // City silhouette
        skyCtx.fillStyle = "#0f172a";
        [0, 35, 65, 105, 145, 185, 220].forEach((bx, idx) => {
          skyCtx.fillRect(bx, 140 + (idx % 3) * 12, 32, 60);
        });
      } else {
        grad.addColorStop(0, "#38bdf8");
        grad.addColorStop(1, "#bae6fd");
        skyCtx.fillStyle = grad;
        skyCtx.fillRect(0, 0, 256, 192);
        // Soft clouds
        skyCtx.fillStyle = "rgba(255,255,255,0.85)";
        [
          [60, 60, 22],
          [82, 55, 26],
          [104, 62, 20],
          [175, 90, 18],
          [195, 86, 22],
        ].forEach(([cx, cy, r]) => {
          skyCtx.beginPath();
          skyCtx.arc(cx, cy, r, 0, Math.PI * 2);
          skyCtx.fill();
        });
      }
      skyTex.needsUpdate = true;
    };
    drawSky(false);

    const windowGlassMat = new THREE.MeshStandardMaterial({
      map: skyTex,
      emissive: 0xffffff,
      emissiveMap: skyTex,
      emissiveIntensity: 0.5,
      roughness: 0.15,
    });
    const windowGlass = new THREE.Mesh(new THREE.BoxGeometry(0.17, 1.26, 1.66), windowGlassMat);
    windowGlass.position.set(-3.12, 1.8, 0.4);
    scene.add(windowGlass);

    // Framed Arsenal Poster on left wall
    makeImagePoster("/posters/arsenal.jpg", 0.58, 0.78, -3.07, 1.85, -0.68, Math.PI / 2);

    // --- GLTF WORKSTATION (/models/standing-desk.glb & /models/gaming-pc.glb) ---
    const gltfLoader = new GLTFLoader();
    const deskGroup = new THREE.Group();
    const metalMat = new THREE.MeshStandardMaterial({ color: 0x181a1f, roughness: 0.35, metalness: 0.8 });
    const rgbMats: THREE.MeshStandardMaterial[] = [];
    const kbRgbMats: THREE.MeshStandardMaterial[] = [];
    const spinningFans: THREE.Object3D[] = [];
    const monitorScreenMats: THREE.MeshStandardMaterial[] = [];
    let deskSurfaceY = 0.96;
    let loadedPc: THREE.Object3D | null = null;
    let pcMinY = 0;
    let pcGlow: THREE.PointLight | null = null;
    let mouseMesh: THREE.Object3D | null = null;
    const mouseBasePos = new THREE.Vector3();
    const mouseOffset = { x: 0, z: 0 };
    let fanSpeed = 0.12;

    const toolkitTex = texLoader.load("/posters/it-toolkit.png");
    toolkitTex.colorSpace = THREE.SRGBColorSpace;
    toolkitTex.flipY = false;

    // Windows 11 Desktop CanvasTexture (Bloom wallpaper + icons + centered taskbar)
    const w11Canvas = document.createElement("canvas");
    w11Canvas.width = 512;
    w11Canvas.height = 288;
    const w11 = w11Canvas.getContext("2d")!;
    const bgGrad = w11.createLinearGradient(0, 0, 512, 288);
    bgGrad.addColorStop(0, "#0f172a");
    bgGrad.addColorStop(0.5, "#1d4ed8");
    bgGrad.addColorStop(1, "#0284c7");
    w11.fillStyle = bgGrad;
    w11.fillRect(0, 0, 512, 288);
    // Win11 Bloom petals
    w11.fillStyle = "rgba(56, 189, 248, 0.45)";
    w11.beginPath();
    w11.ellipse(256, 135, 90, 55, -0.3, 0, Math.PI * 2);
    w11.fill();
    w11.fillStyle = "rgba(96, 165, 250, 0.55)";
    w11.beginPath();
    w11.ellipse(270, 145, 65, 45, 0.4, 0, Math.PI * 2);
    w11.fill();
    // Desktop icons
    [
      { label: "This PC", color: "#38bdf8", y: 20 },
      { label: "Recycle", color: "#94a3b8", y: 64 },
      { label: "VS Code", color: "#0ea5e9", y: 108 },
      { label: "IT-PRO", color: "#22c55e", y: 152 },
    ].forEach((ic) => {
      w11.fillStyle = ic.color;
      w11.fillRect(18, ic.y, 20, 20);
      w11.fillStyle = "#f8fafc";
      w11.font = "9px sans-serif";
      w11.fillText(ic.label, 14, ic.y + 31);
    });
    // Taskbar
    w11.fillStyle = "rgba(15, 23, 42, 0.85)";
    w11.fillRect(0, 260, 512, 28);
    // Centered Start + App icons
    [200, 224, 248, 272, 296].forEach((ix, idx) => {
      w11.fillStyle = idx === 0 ? "#38bdf8" : idx === 1 ? "#facc15" : idx === 2 ? "#0ea5e9" : idx === 3 ? "#4ade80" : "#f472b6";
      w11.fillRect(ix, 266, 14, 14);
    });
    const win11Tex = new THREE.CanvasTexture(w11Canvas);
    win11Tex.colorSpace = THREE.SRGBColorSpace;
    win11Tex.flipY = false;

    gltfLoader.load(
      "/models/standing-desk.glb",
      (gltf) => {
        const model = gltf.scene;
        const box = new THREE.Box3().setFromObject(model);
        const size = box.getSize(new THREE.Vector3());
        const scale = 2.4 / Math.max(size.x, 0.001);
        model.scale.setScalar(scale);
        model.rotation.y = Math.PI;

        const scaledBox = new THREE.Box3().setFromObject(model);
        const center = scaledBox.getCenter(new THREE.Vector3());
        model.position.set(-center.x, -scaledBox.min.y, -1.55 - center.z);

        let screenIdx = 0;
        model.traverse((child) => {
          if ((child as THREE.Mesh).isMesh) {
            const m = child as THREE.Mesh;
            m.castShadow = true;
            m.receiveShadow = true;
            const mat = m.material as THREE.MeshStandardMaterial;
            const n = (m.name + " " + (m.parent?.name || "") + " " + (mat?.name || "")).toLowerCase();
            const mBox = new THREE.Box3().setFromObject(m);
            const mCenter = mBox.getCenter(new THREE.Vector3());
            const mSize = mBox.getSize(new THREE.Vector3());
            const isScreenByName = n.includes("screen") || n.includes("display") || n.includes("monitor");
            const isScreenByPos = mCenter.y > 1.35 && mSize.y > 0.25 && mSize.x > 0.35 && mSize.z < 0.12;
            if (
              n.includes("cup") ||
              n.includes("drink") ||
              n.includes("straw") ||
              n.includes("soda") ||
              n.includes("mug")
            ) {
              m.visible = false;
              return;
            }
            if (n.includes("mouse") && !n.includes("pad")) {
              mouseMesh = m;
              mouseBasePos.copy(m.position);
            }
            if (n.includes("keyboard") || n.includes("key")) {
              const kbMat = new THREE.MeshStandardMaterial({
                color: 0x181a1f,
                emissive: 0x38bdf8,
                emissiveIntensity: 0.7,
                roughness: 0.4,
              });
              m.material = kbMat;
              kbRgbMats.push(kbMat);
              return;
            }
            if (mat?.name === "Screen" && !n.includes("keyboard") && !n.includes("key") && !n.includes("cable")) {
              m.geometry.computeBoundingBox();
              const gb = m.geometry.boundingBox!;
              const pos = m.geometry.attributes.position;
              const uvs = new Float32Array(pos.count * 2);
              const dx = Math.max(gb.max.x - gb.min.x, 0.001);
              const dy = Math.max(gb.max.y - gb.min.y, 0.001);
              const dz = Math.max(gb.max.z - gb.min.z, 0.001);
              for (let i = 0; i < pos.count; i++) {
                if (dy < dx && dy < dz) {
                  // Y is thickness -> use X and Z
                  uvs[i * 2] = (pos.getX(i) - gb.min.x) / dx;
                  uvs[i * 2 + 1] = 1 - (pos.getZ(i) - gb.min.z) / dz;
                } else if (dx < dy && dx < dz) {
                  // X is thickness -> use Z and Y
                  uvs[i * 2] = (pos.getZ(i) - gb.min.z) / dz;
                  uvs[i * 2 + 1] = 1 - (pos.getY(i) - gb.min.y) / dy;
                } else {
                  // Z is thickness -> use X and Y
                  uvs[i * 2] = (pos.getX(i) - gb.min.x) / dx;
                  uvs[i * 2 + 1] = 1 - (pos.getY(i) - gb.min.y) / dy;
                }
              }
              m.geometry.setAttribute("uv", new THREE.BufferAttribute(uvs, 2));
              const scrTex = screenIdx++ % 2 === 0 ? win11Tex : toolkitTex;
              const scrMat = new THREE.MeshStandardMaterial({
                map: scrTex,
                emissive: new THREE.Color(0xffffff),
                emissiveMap: scrTex,
                emissiveIntensity: 0.9,
                roughness: 0.2,
              });
              m.material = scrMat;
              monitorScreenMats.push(scrMat);
            } else if (mat && mat.emissive && mat.emissive.getHex() !== 0) {
              rgbMats.push(mat);
            }
          }
        });
        tagObject(model, "desk");
        deskGroup.add(model);

        // Raycast downward to find exact desk surfaceY
        model.updateMatrixWorld(true);
        const downRay = new THREE.Raycaster(
          new THREE.Vector3(0, 1.35, -1.55),
          new THREE.Vector3(0, -1, 0)
        );
        const hits = downRay.intersectObject(model, true);
        if (hits.length > 0) {
          deskSurfaceY = hits[0].point.y;
          clockBody.position.y = deskSurfaceY + 0.045;
          clockScreen.position.y = deskSurfaceY + 0.045;
          if (loadedPc) {
            loadedPc.position.y = deskSurfaceY - pcMinY;
          }
        }
      },
      undefined,
      () => {
        // Fallback minimal desk if standing-desk.glb not found
        const fb = new THREE.Mesh(
          new THREE.BoxGeometry(2.4, 0.08, 1.0),
          new THREE.MeshStandardMaterial({ color: 0xd6b384, roughness: 0.45 })
        );
        fb.position.set(0, 0.78, -1.6);
        deskGroup.add(fb);
      }
    );

    gltfLoader.load("/models/gaming-pc.glb", (gltf) => {
      const pc = gltf.scene;
      const box = new THREE.Box3().setFromObject(pc);
      const size = box.getSize(new THREE.Vector3());
      const scale = 0.34 / Math.max(size.y, 0.001);
      pc.scale.setScalar(scale);
      pc.rotation.y = Math.PI / 2;

      const scaledBox = new THREE.Box3().setFromObject(pc);
      const center = scaledBox.getCenter(new THREE.Vector3());
      pcMinY = scaledBox.min.y;
      loadedPc = pc;
      pc.position.set(1.04 - center.x, deskSurfaceY - pcMinY, -1.72 - center.z);

      pc.traverse((child) => {
        if ((child as THREE.Mesh).isMesh) {
          const m = child as THREE.Mesh;
          m.castShadow = true;
          const n = m.name.toLowerCase();
          if (n.includes("fan") || n.includes("rotor") || n.includes("blade")) {
            spinningFans.push(m);
          }
          const mat = m.material as THREE.MeshStandardMaterial;
          if (mat && mat.emissive && mat.emissive.getHex() !== 0) {
            rgbMats.push(mat);
          }
        }
      });
      pcGlow = new THREE.PointLight(0x38bdf8, 0.9, 0.7);
      pcGlow.position.set(1.04, 1.12, -1.72);
      deskGroup.add(pcGlow);
      tagObject(pc, "desk");
      deskGroup.add(pc);
    }, undefined, (err) => {
      console.error("Failed to load /models/gaming-pc.glb:", err);
    });

    // Guaranteed Dual Screen Overlays (Left: Windows 11, Right: IT-SUPPORT PRO)
    [
      { x: -0.37, rotY: 0.14, tex: win11Tex },
      { x: 0.37, rotY: -0.14, tex: toolkitTex },
    ].forEach(({ x, rotY, tex }) => {
      const scrMat = new THREE.MeshStandardMaterial({
        map: tex,
        emissive: new THREE.Color(0xffffff),
        emissiveMap: tex,
        emissiveIntensity: 0.9,
        roughness: 0.15,
      });
      monitorScreenMats.push(scrMat);
      const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.34), scrMat);
      scr.position.set(x, 1.73, -1.58);
      scr.rotation.y = rotY;
      deskGroup.add(scr);
    });

    scene.add(deskGroup);

    // Dual Monitors with CanvasTexture UI
    const makeMonitorTexture = (type: "fpk" | "toolkit") => {
      const canvas = document.createElement("canvas");
      canvas.width = 512;
      canvas.height = 288;
      const ctx = canvas.getContext("2d")!;
      ctx.fillStyle = "#0c0c0c";
      ctx.fillRect(0, 0, 512, 288);

      // Title bar
      ctx.fillStyle = "#1f1f1f";
      ctx.fillRect(0, 0, 512, 26);
      ctx.fillStyle = "#cfcfcf";
      ctx.font = "bold 12px monospace";
      ctx.fillText(
        type === "fpk" ? "Administrator: fpk-api :: office" : "IT-SUPPORT PRO v3.1 & Ticketing IT",
        12,
        17
      );

      ctx.font = "12px monospace";
      if (type === "fpk") {
        const lines: [string, string][] = [
          ["#61d6d6", "[auth] policy=no_env status=loaded"],
          ["#4ee08a", "[net]  lan=http://192.168.3.200:8000"],
          ["#4ee08a", "INFO:  Uvicorn running on http://0.0.0.0:8000"],
          ["#61d6d6", "[fpk]  recv RekapFPK.pdf pages=18"],
          ["#f2d96b", "{'No.SEP': '9999R0000000V000120', 'Disetujui': 2450000}"],
          ["#4ee08a", "{'type': 'done', 'status': 'cocok', 'selisih': 0}"],
          ["#4ee08a", "INFO:  POST /api/proses-stream 200 OK"],
        ];
        lines.forEach(([color, text], i) => {
          ctx.fillStyle = color;
          ctx.fillText(text, 14, 54 + i * 28);
        });
      } else {
        const lines: [string, string][] = [
          ["#38bdf8", "IT-SUPPORT PRO v3.1  |  WIN7 - WIN11"],
          ["#e2e8f0", "[1] Network Monitor   [6] SMART SSD Health"],
          ["#e2e8f0", "[11] Windows MAK      [12] Office Pro Plus MAK"],
          ["#facc15", "----------------------------------------------"],
          ["#4ade80", "TICKETING IT DASHBOARD:"],
          ["#e2e8f0", "#TK-1042  Printer Spooler Error    [RESOLVED]"],
          ["#fb923c", "#TK-1043  APIPA 169.254.x.x Fix    [IN PROGRESS]"],
        ];
        lines.forEach(([color, text], i) => {
          ctx.fillStyle = color;
          ctx.fillText(text, 14, 54 + i * 28);
        });
      }
      const tex = new THREE.CanvasTexture(canvas);
      tex.colorSpace = THREE.SRGBColorSpace;
      return tex;
    };

    const makeMonitor = (x: number, rotY: number, type: "fpk" | "toolkit") => {
      const mGroup = new THREE.Group();
      const frame = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.47, 0.025), metalMat);
      frame.position.set(0, 0.36, 0);
      frame.castShadow = true;
      let tex: THREE.Texture;
      if (type === "toolkit") {
        tex = texLoader.load("/posters/it-toolkit.png");
      } else {
        tex = makeMonitorTexture(type);
      }
      tex.colorSpace = THREE.SRGBColorSpace;
      const scrMat = new THREE.MeshStandardMaterial({
        map: tex,
        emissive: 0xffffff,
        emissiveMap: tex,
        emissiveIntensity: 0.55,
        roughness: 0.2,
      });
      monitorScreenMats.push(scrMat);
      const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 0.44), scrMat);
      screen.position.set(0, 0.36, 0.015);
      mGroup.add(frame, screen);
      mGroup.position.set(x, 0.82, -1.84);
      mGroup.rotation.y = rotY;
      return mGroup;
    };

    // Old procedural monitors removed (using standing-desk.glb only)

    // Old procedural keyboard, mousepad, and mouse removed (using standing-desk.glb)

    // Old procedural mug removed

    // Old procedural pcGroup removed (using /models/gaming-pc.glb only)

    // 3D Real-Time Digital Desk Clock on left desk surface
    const clockBody = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.09, 0.06), metalMat);
    clockBody.position.set(-0.82, 1.01, -1.35);
    clockBody.rotation.y = 0.25;
    clockBody.castShadow = true;
    deskGroup.add(clockBody);

    const clockCanvas = document.createElement("canvas");
    clockCanvas.width = 256;
    clockCanvas.height = 96;
    const clockCtx = clockCanvas.getContext("2d")!;
    const clockTex = new THREE.CanvasTexture(clockCanvas);
    clockTex.colorSpace = THREE.SRGBColorSpace;
    const clockScreen = new THREE.Mesh(
      new THREE.PlaneGeometry(0.19, 0.065),
      new THREE.MeshStandardMaterial({
        map: clockTex,
        emissive: 0xffffff,
        emissiveMap: clockTex,
        emissiveIntensity: 1.1,
      })
    );
    clockScreen.position.set(-0.812, 1.01, -1.318);
    clockScreen.rotation.y = 0.25;
    deskGroup.add(clockScreen);

    let lastClockSec = -1;
    const update3DClock = () => {
      const now = new Date();
      if (now.getSeconds() === lastClockSec) return;
      lastClockSec = now.getSeconds();
      clockCtx.fillStyle = "#090d16";
      clockCtx.fillRect(0, 0, 256, 96);
      clockCtx.fillStyle = "#38bdf8";
      clockCtx.font = "bold 44px monospace";
      clockCtx.textAlign = "center";
      clockCtx.textBaseline = "middle";
      clockCtx.fillText(now.toLocaleTimeString("id-ID", { hour12: false }), 128, 50);
      clockTex.needsUpdate = true;
    };
    update3DClock();

    tagObject(deskGroup, "desk");
    scene.add(deskGroup);

    // --- ERGONOMIC OFFICE CHAIR ---
    const chairGroup = new THREE.Group();
    const chairMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.8 });
    const meshBackMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.65, metalness: 0.2 });

    // Beveled Ergonomic Seat & Curved Mesh Backrest
    const seatShape = new THREE.Shape();
    seatShape.moveTo(-0.25, -0.22);
    seatShape.lineTo(0.25, -0.22);
    seatShape.lineTo(0.27, 0.22);
    seatShape.lineTo(-0.27, 0.22);
    seatShape.closePath();
    const seatGeo = new THREE.ExtrudeGeometry(seatShape, { depth: 0.06, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02, bevelSegments: 3 });
    seatGeo.rotateX(Math.PI / 2);
    const seat = new THREE.Mesh(seatGeo, chairMat);
    seat.position.set(0, 0.51, -0.82);
    seat.castShadow = true;
    chairGroup.add(seat);

    // Curved mesh backrest + lumbar pillow + curved headrest
    const back = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.58, 0.05), meshBackMat);
    back.position.set(0, 0.84, -0.58);
    back.rotation.x = 0.08;
    back.castShadow = true;
    chairGroup.add(back);

    const lumbar = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.36, 12), chairMat);
    lumbar.rotation.z = Math.PI / 2;
    lumbar.position.set(0, 0.66, -0.62);
    chairGroup.add(lumbar);

    const headrest = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.13, 0.05), chairMat);
    headrest.position.set(0, 1.2, -0.56);
    headrest.rotation.x = -0.1;
    headrest.castShadow = true;
    chairGroup.add(headrest);

    // Left & Right Armrests
    [-0.29, 0.29].forEach((ax) => {
      const armSupport = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.2, 0.04), metalMat);
      armSupport.position.set(ax, 0.56, -0.82);
      const armPad = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.03, 0.28), chairMat);
      armPad.position.set(ax, 0.67, -0.82);
      chairGroup.add(armSupport, armPad);
    });

    // Hydraulic cylinder + 5-star base with caster wheels
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.4, 12), metalMat);
    pole.position.set(0, 0.26, -0.82);
    chairGroup.add(pole);

    for (let i = 0; i < 5; i++) {
      const angle = (i * Math.PI * 2) / 5;
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.03, 0.3), metalMat);
      leg.position.set(Math.sin(angle) * 0.14, 0.06, -0.82 + Math.cos(angle) * 0.14);
      leg.rotation.y = angle;
      const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.02, 10), metalMat);
      wheel.rotation.z = Math.PI / 2;
      wheel.position.set(Math.sin(angle) * 0.26, 0.025, -0.82 + Math.cos(angle) * 0.26);
      chairGroup.add(leg, wheel);
    }
    scene.add(chairGroup);

    // /models/Chair.glb override (case-sensitive for Linux/Vercel)
    gltfLoader.load("/models/Chair.glb", (gltf) => {
      const ch = gltf.scene;
      const box = new THREE.Box3().setFromObject(ch);
      const size = box.getSize(new THREE.Vector3());
      const scale = 1.15 / Math.max(size.y, 0.001);
      ch.scale.setScalar(scale);
      ch.rotation.y = Math.PI;
      const scaledBox = new THREE.Box3().setFromObject(ch);
      const center = scaledBox.getCenter(new THREE.Vector3());
      ch.position.set(-center.x, -scaledBox.min.y, -0.82 - center.z);
      ch.traverse((c) => {
        if ((c as THREE.Mesh).isMesh) {
          c.castShadow = true;
          c.receiveShadow = true;
        }
      });
      chairGroup.visible = false;
      scene.add(ch);
    });

    // --- ENTERPRISE SERVER RACK (Skills) ---
    const rackGroup = new THREE.Group();
    const rackSteelMat = new THREE.MeshStandardMaterial({
      color: 0x181a1f,
      metalness: 0.85,
      roughness: 0.35,
    });
    const rackBody = new THREE.Mesh(new THREE.BoxGeometry(0.76, 1.56, 0.62), rackSteelMat);
    rackBody.position.set(2.2, 0.78, -1.62);
    rackBody.castShadow = true;
    rackBody.receiveShadow = true;
    rackGroup.add(rackBody);

    // Tempered Glass Front Door + Silver Lock Handle
    const glassDoor = new THREE.Mesh(
      new THREE.BoxGeometry(0.7, 1.48, 0.015),
      new THREE.MeshPhysicalMaterial({
        color: 0x94a3b8,
        transmission: 0.85,
        roughness: 0.1,
        ior: 1.5,
        thickness: 0.02,
        transparent: true,
      })
    );
    glassDoor.position.set(2.2, 0.78, -1.24);
    rackGroup.add(glassDoor);

    const lockHandle = new THREE.Mesh(
      new THREE.BoxGeometry(0.025, 0.14, 0.025),
      new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.9, roughness: 0.2 })
    );
    lockHandle.position.set(2.51, 0.78, -1.22);
    rackGroup.add(lockHandle);

    // 1U Network Switch (Top) with RJ45 ports & blinking green/orange LEDs
    const swUnit = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.1, 0.05), rackSteelMat);
    swUnit.position.set(2.2, 1.38, -1.29);
    rackGroup.add(swUnit);

    const serverLeds: THREE.MeshStandardMaterial[] = [];
    for (let p = 0; p < 12; p++) {
      const port = new THREE.Mesh(
        new THREE.BoxGeometry(0.028, 0.028, 0.015),
        new THREE.MeshStandardMaterial({ color: 0x09090b, roughness: 0.6 })
      );
      port.position.set(1.94 + p * 0.042, 1.37, -1.26);
      rackGroup.add(port);

      const isOrange = p % 4 === 0;
      const ledColor = isOrange ? 0xf97316 : 0x22c55e;
      const ledMat = new THREE.MeshStandardMaterial({
        color: ledColor,
        emissive: ledColor,
        emissiveIntensity: 1.4,
      });
      serverLeds.push(ledMat);
      const led = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.01, 0.01), ledMat);
      led.position.set(1.94 + p * 0.042, 1.4, -1.255);
      rackGroup.add(led);
    }

    // 2U Server Blades (Middle) with drive bays & airflow grille
    for (let i = 0; i < 3; i++) {
      const y = 0.68 + i * 0.22;
      const blade = new THREE.Mesh(
        new THREE.BoxGeometry(0.66, 0.17, 0.05),
        new THREE.MeshStandardMaterial({ color: 0x27272a, metalness: 0.7, roughness: 0.4 })
      );
      blade.position.set(2.2, y, -1.29);
      rackGroup.add(blade);

      for (let d = 0; d < 4; d++) {
        const bay = new THREE.Mesh(
          new THREE.BoxGeometry(0.11, 0.09, 0.015),
          new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.5 })
        );
        bay.position.set(1.98 + d * 0.125, y, -1.26);
        rackGroup.add(bay);
      }

      const bLedMat = new THREE.MeshStandardMaterial({
        color: 0x22c55e,
        emissive: 0x22c55e,
        emissiveIntensity: 1.5,
      });
      serverLeds.push(bLedMat);
      const bLed = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.018, 0.015), bLedMat);
      bLed.position.set(2.47, y + 0.04, -1.255);
      rackGroup.add(bLed);
    }

    // 2U UPS Unit (Bottom) with dynamic LCD & clickable Power Button
    const upsBody = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.22, 0.05), rackSteelMat);
    upsBody.position.set(2.2, 0.34, -1.29);
    rackGroup.add(upsBody);

    const upsCanvas = document.createElement("canvas");
    upsCanvas.width = 192;
    upsCanvas.height = 64;
    const upsCtx = upsCanvas.getContext("2d")!;
    const upsTex = new THREE.CanvasTexture(upsCanvas);
    upsTex.colorSpace = THREE.SRGBColorSpace;
    const upsLcdMat = new THREE.MeshStandardMaterial({
      map: upsTex,
      emissive: 0xffffff,
      emissiveMap: upsTex,
      emissiveIntensity: 1.5,
    });
    const upsLcd = new THREE.Mesh(new THREE.PlaneGeometry(0.18, 0.07), upsLcdMat);
    upsLcd.position.set(2.06, 0.34, -1.26);
    rackGroup.add(upsLcd);

    const drawUpsLcd = (state: "on" | "off" | "booting") => {
      upsCtx.fillStyle = state === "off" ? "#09090b" : "#082f49";
      upsCtx.fillRect(0, 0, 192, 64);
      upsCtx.font = "bold 20px monospace";
      upsCtx.textAlign = "center";
      upsCtx.textBaseline = "middle";
      if (state === "off") {
        upsCtx.fillStyle = "#475569";
        upsCtx.fillText("SYSTEM OFFLINE", 96, 32);
        upsLcdMat.emissiveIntensity = 0.15;
      } else if (state === "booting") {
        upsCtx.fillStyle = "#facc15";
        upsCtx.fillText("BOOTING...", 96, 32);
        upsLcdMat.emissiveIntensity = 1.4;
      } else {
        upsCtx.fillStyle = "#38bdf8";
        upsCtx.fillText("ONLINE", 96, 32);
        upsLcdMat.emissiveIntensity = 1.6;
      }
      upsTex.needsUpdate = true;
    };
    drawUpsLcd("on");

    const upsPowerBtn = new THREE.Mesh(
      new THREE.CylinderGeometry(0.018, 0.018, 0.015, 16),
      new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xef4444, emissiveIntensity: 0.8 })
    );
    upsPowerBtn.rotation.x = Math.PI / 2;
    upsPowerBtn.position.set(2.42, 0.34, -1.26);
    upsPowerBtn.userData.isServerPower = true;
    rackGroup.add(upsPowerBtn);

    // Blue & Black Patch Cables from Server Rack to Desk
    const makeCable = (pts: THREE.Vector3[], color: number) => {
      const curve = new THREE.CatmullRomCurve3(pts);
      const mesh = new THREE.Mesh(
        new THREE.TubeGeometry(curve, 48, 0.005, 8, false),
        new THREE.MeshStandardMaterial({ color, roughness: 0.5 })
      );
      scene.add(mesh);
    };
    makeCable(
      [
        new THREE.Vector3(1.85, 1.35, -1.55),
        new THREE.Vector3(1.55, 0.35, -1.85),
        new THREE.Vector3(1.25, 0.45, -1.9),
        new THREE.Vector3(1.04, 1.05, -1.85),
      ],
      0x0284c7
    );
    makeCable(
      [
        new THREE.Vector3(1.85, 0.85, -1.62),
        new THREE.Vector3(1.52, 0.28, -1.88),
        new THREE.Vector3(1.22, 0.4, -1.92),
        new THREE.Vector3(1.02, 1.02, -1.85),
      ],
      0x111827
    );

    tagObject(rackGroup, "rack");
    scene.add(rackGroup);

    // /models/data-center-server-rack.glb override
    gltfLoader.load("/models/data-center-server-rack.glb", (gltf) => {
      const rack = gltf.scene;
      const box = new THREE.Box3().setFromObject(rack);
      const size = box.getSize(new THREE.Vector3());
      const scale = 1.6 / Math.max(size.y, 0.001);
      rack.scale.setScalar(scale);
      const scaledBox = new THREE.Box3().setFromObject(rack);
      const center = scaledBox.getCenter(new THREE.Vector3());
      rack.position.set(2.2 - center.x, -scaledBox.min.y, -1.62 - center.z);
      rack.traverse((c) => {
        if ((c as THREE.Mesh).isMesh) {
          const m = c as THREE.Mesh;
          m.castShadow = true;
          m.receiveShadow = true;
          const mat = m.material as THREE.MeshStandardMaterial;
          if (mat && mat.emissive && mat.emissive.getHex() !== 0) {
            serverLeds.push(mat);
          }
        }
      });
      // Add status LED bar on front of data-center-server-rack.glb
      for (let i = 0; i < 6; i++) {
        const ledMat = new THREE.MeshStandardMaterial({
          color: i % 3 === 0 ? 0xf97316 : 0x22c55e,
          emissive: i % 3 === 0 ? 0xf97316 : 0x22c55e,
          emissiveIntensity: 1.4,
        });
        serverLeds.push(ledMat);
        const led = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.012, 0.012), ledMat);
        led.position.set(2.05 + i * 0.06, 1.45, -1.32);
        scene.add(led);
      }
      rackGroup.visible = false;
      tagObject(rack, "rack");
      scene.add(rack);
    });

    // --- BOOKSHELF (About Me) ---
    const shelfGroup = new THREE.Group();
    const woodMat = new THREE.MeshStandardMaterial({ color: 0x8b5a2b, roughness: 0.65 });
    const shelfFrame = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.8, 0.42), woodMat);
    shelfFrame.position.set(-2.2, 0.9, -1.8);
    shelfFrame.castShadow = true;
    shelfFrame.receiveShadow = true;
    shelfGroup.add(shelfFrame);

    // Varied books + Mini Homelab Device
    const bookColors = [0xef4444, 0x3b82f6, 0x10b981, 0xf59e0b, 0x8b5cf6, 0x0f172a];
    for (let row = 0; row < 2; row++) {
      for (let b = 0; b < 5; b++) {
        const bh = 0.24 + ((row + b) % 3) * 0.04;
        const bt = 0.08 + ((row * b) % 3) * 0.02;
        const book = new THREE.Mesh(
          new THREE.BoxGeometry(bt, bh, 0.26),
          new THREE.MeshStandardMaterial({ color: bookColors[(row + b) % bookColors.length], roughness: 0.7 })
        );
        book.position.set(-2.5 + b * 0.15, 0.55 + row * 0.48, -1.65);
        book.castShadow = true;
        shelfGroup.add(book);
      }
    }
    // Mini Homelab NAS/Pi on top shelf
    const miniNas = new THREE.Mesh(
      new THREE.BoxGeometry(0.24, 0.14, 0.22),
      new THREE.MeshStandardMaterial({ color: 0x181a1f, metalness: 0.8, roughness: 0.35 })
    );
    miniNas.position.set(-2.2, 1.48, -1.68);
    shelfGroup.add(miniNas);
    const nasLed = new THREE.Mesh(
      new THREE.BoxGeometry(0.02, 0.01, 0.01),
      new THREE.MeshStandardMaterial({ color: 0x22c55e, emissive: 0x22c55e, emissiveIntensity: 1.5 })
    );
    nasLed.position.set(-2.12, 1.48, -1.568);
    shelfGroup.add(nasLed);
    tagObject(shelfGroup, "bookshelf");
    scene.add(shelfGroup);

    // /models/bookcase.glb override
    gltfLoader.load("/models/bookcase.glb", (gltf) => {
      const bc = gltf.scene;
      const box = new THREE.Box3().setFromObject(bc);
      const size = box.getSize(new THREE.Vector3());
      const scale = 1.8 / Math.max(size.y, 0.001);
      bc.scale.setScalar(scale);
      const scaledBox = new THREE.Box3().setFromObject(bc);
      const center = scaledBox.getCenter(new THREE.Vector3());
      bc.position.set(-2.2 - center.x, -scaledBox.min.y, -1.8 - center.z);
      bc.traverse((c) => {
        if ((c as THREE.Mesh).isMesh) {
          c.castShadow = true;
          c.receiveShadow = true;
        }
      });
      shelfGroup.visible = false;
      tagObject(bc, "bookshelf");
      scene.add(bc);
    });

    // --- NIGHT MODE WARM POINT LIGHT (physical desk lamp removed) ---
    const contactGroup = new THREE.Group();
    const lampHeadMat = new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xfde047, emissiveIntensity: 0.7 });
    const lampLight = new THREE.PointLight(0xfef08a, 1.6, 3.5);
    lampLight.position.set(0.88, 1.35, -1.72);
    contactGroup.add(lampLight);
    scene.add(contactGroup);

    // --- NATURAL PLANT (with /models/flower.glb override) ---
    const oldPlantGroup = new THREE.Group();
    const pot = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18, 0.14, 0.32, 20),
      new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.35 })
    );
    pot.position.set(-2.5, 0.16, 1.2);
    pot.castShadow = true;
    oldPlantGroup.add(pot);

    const soil = new THREE.Mesh(
      new THREE.CylinderGeometry(0.16, 0.16, 0.02, 16),
      new THREE.MeshStandardMaterial({ color: 0x3f2e21, roughness: 0.95 })
    );
    soil.position.set(-2.5, 0.31, 1.2);
    oldPlantGroup.add(soil);

    const leafMat = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.65, side: THREE.DoubleSide });
    for (let l = 0; l < 7; l++) {
      const angle = (l * Math.PI * 2) / 7;
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.01, 0.28, 6), leafMat);
      stem.position.set(-2.5 + Math.sin(angle) * 0.06, 0.42, 1.2 + Math.cos(angle) * 0.06);
      stem.rotation.z = -Math.sin(angle) * 0.35;
      stem.rotation.x = Math.cos(angle) * 0.35;
      oldPlantGroup.add(stem);

      const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8), leafMat);
      leaf.scale.set(0.6, 1.5, 0.18);
      leaf.position.set(-2.5 + Math.sin(angle) * 0.14, 0.54 + (l % 2) * 0.05, 1.2 + Math.cos(angle) * 0.14);
      leaf.rotation.y = angle;
      leaf.rotation.x = 0.5;
      leaf.castShadow = true;
      oldPlantGroup.add(leaf);
    }
    scene.add(oldPlantGroup);

    // Load /models/window.glb & /models/flower.glb
    gltfLoader.load("/models/window.glb", (gltf) => {
      const win = gltf.scene;
      const box = new THREE.Box3().setFromObject(win);
      const size = box.getSize(new THREE.Vector3());
      const scale = 1.4 / Math.max(size.y, 0.001);
      win.scale.setScalar(scale);
      win.rotation.y = Math.PI / 2;
      const scaledBox = new THREE.Box3().setFromObject(win);
      const center = scaledBox.getCenter(new THREE.Vector3());
      win.position.set(-3.08 - center.x, 1.8 - center.y, 0.4 - center.z);
      oldWindowGroup.visible = false;
      scene.add(win);
    });

    gltfLoader.load("/models/flower.glb", (gltf) => {
      const fl = gltf.scene;
      const box = new THREE.Box3().setFromObject(fl);
      const size = box.getSize(new THREE.Vector3());
      const scale = 0.65 / Math.max(size.y, 0.001);
      fl.scale.setScalar(scale);
      const scaledBox = new THREE.Box3().setFromObject(fl);
      const center = scaledBox.getCenter(new THREE.Vector3());
      fl.position.set(-2.5 - center.x, -scaledBox.min.y, 1.2 - center.z);
      fl.traverse((c) => {
        if ((c as THREE.Mesh).isMesh) {
          c.castShadow = true;
          c.receiveShadow = true;
        }
      });
      oldPlantGroup.visible = false;
      scene.add(fl);
    });

    // --- RAYCASTER FOR CLICK & HOVER ---
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let downPos = { x: 0, y: 0 };

    const getHitHotspot = (clientX: number, clientY: number): HotspotId | null => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(interactives, true);
      if (hits.length > 0) {
        return (hits[0].object.userData.hotspotId as HotspotId) ?? null;
      }
      return null;
    };

    const onPointerMove = (e: PointerEvent) => {
      const hit = getHitHotspot(e.clientX, e.clientY);
      setHoveredId(hit);
      renderer.domElement.style.cursor = hit ? "pointer" : "grab";
      mouseOffset.x = THREE.MathUtils.clamp(pointer.x * 0.04, -0.04, 0.04);
      mouseOffset.z = THREE.MathUtils.clamp(-pointer.y * 0.03, -0.03, 0.03);
    };

    const onPointerDown = (e: PointerEvent) => {
      downPos = { x: e.clientX, y: e.clientY };
    };

    const onPointerUp = (e: PointerEvent) => {
      const dist = Math.hypot(e.clientX - downPos.x, e.clientY - downPos.y);
      if (dist < 6) {
        const rect = renderer.domElement.getBoundingClientRect();
        pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
        raycaster.setFromCamera(pointer, camera);
        const hits = raycaster.intersectObjects(interactives, true);
        if (hits.length > 0 && hits[0].object.userData.isLamp) {
          setIsNight((prev) => !prev);
        } else if (hits.length > 0 && hits[0].object.userData.isServerPower) {
          toggleServerPower();
        } else if (hits.length > 0 && hits[0].object.userData.isPcPower) {
          setPcPower((prev) => !prev);
        }
        const hit = getHitHotspot(e.clientX, e.clientY);
        if (hit) focusHotspot(hit);
      }
    };

    renderer.domElement.addEventListener("pointermove", onPointerMove);
    renderer.domElement.addEventListener("pointerdown", onPointerDown);
    renderer.domElement.addEventListener("pointerup", onPointerUp);

    const onResize = () => {
      if (!container) return;
      camera.aspect = container.clientWidth / container.clientHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(container.clientWidth, container.clientHeight);
    };
    window.addEventListener("resize", onResize);

    // --- ANIMATION LOOP ---
    let animId = 0;
    let prevNight = false;
    let prevPower: "on" | "off" | "booting" = "on";
    const animate = () => {
      animId = requestAnimationFrame(animate);
      update3DClock();

      if (isNightRef.current !== prevNight) {
        prevNight = isNightRef.current;
        const n = prevNight;
        scene.background = new THREE.Color(n ? 0x090d16 : 0xeef2f6);
        scene.fog = new THREE.Fog(n ? 0x090d16 : 0xeef2f6, 10, 22);
        scene.environmentIntensity = n ? 0.15 : 1.0;
        hemiLight.intensity = n ? 0.08 : 0.9;
        dirLight.intensity = n ? 0.06 : 1.3;
        lampLight.intensity = n ? 3.0 : 1.0;
        lampHeadMat.emissiveIntensity = n ? 1.5 : 0.5;
        drawSky(n);
      }

      if (serverPowerRef.current !== prevPower) {
        prevPower = serverPowerRef.current;
        drawUpsLcd(prevPower);
      }

      const t = performance.now() * 0.005;
      const pcOn = pcPowerRef.current;
      const rgbActive = pcOn && rgbOnRef.current;
      fanSpeed = THREE.MathUtils.lerp(fanSpeed, pcOn ? 0.12 : 0, pcOn ? 0.06 : 0.04);
      if (fanSpeed > 0.0005) {
        spinningFans.forEach((fan) => {
          fan.rotation.z += fanSpeed;
        });
      }
      if (pcGlow) {
        pcGlow.intensity = rgbActive ? (isNightRef.current ? 1.4 : 0.9) : 0;
      }
      if (mouseMesh) {
        mouseMesh.position.x = THREE.MathUtils.lerp(mouseMesh.position.x, mouseBasePos.x + mouseOffset.x, 0.12);
        mouseMesh.position.z = THREE.MathUtils.lerp(mouseMesh.position.z, mouseBasePos.z + mouseOffset.z, 0.12);
      }
      rgbMats.forEach((mat) => {
        mat.emissiveIntensity = rgbActive ? (isNightRef.current ? 2.2 : 1.4) : 0;
      });
      kbRgbMats.forEach((mat, idx) => {
        if (rgbActive) {
          mat.emissive.setHSL(((t * 0.12 + idx * 0.03) % 1), 0.9, 0.5);
          mat.emissiveIntensity = isNightRef.current ? 1.4 : 0.7;
        } else {
          mat.emissiveIntensity = 0;
        }
      });
      monitorScreenMats.forEach((mat) => {
        mat.emissiveIntensity = pcOn ? 0.9 : 0;
        mat.color.setHex(pcOn ? 0xffffff : 0x050505);
      });
      if (serverPowerRef.current === "off") {
        serverLeds.forEach((mat) => {
          mat.emissiveIntensity = 0;
        });
      } else if (serverPowerRef.current === "booting") {
        const elapsed = (performance.now() - bootStartRef.current) / 1500;
        serverLeds.forEach((mat, i) => {
          mat.emissiveIntensity = i / serverLeds.length <= elapsed ? 1.5 : 0;
        });
      } else {
        serverLeds.forEach((mat, i) => {
          mat.emissiveIntensity = Math.sin(t * (1.5 + i * 0.6) + i * 2) > 0 ? 1.2 : 0.15;
        });
      }
      if (cameraGoalRef.current.active) {
        camera.position.lerp(cameraGoalRef.current.pos, 0.06);
        controls.target.lerp(cameraGoalRef.current.target, 0.06);
        if (camera.position.distanceTo(cameraGoalRef.current.pos) < 0.03) {
          cameraGoalRef.current.active = false;
        }
      }
      controls.update();
      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener("resize", onResize);
      renderer.domElement.removeEventListener("pointermove", onPointerMove);
      renderer.domElement.removeEventListener("pointerdown", onPointerDown);
      renderer.domElement.removeEventListener("pointerup", onPointerUp);
      controls.dispose();
      pmremGenerator.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  const activeInfo = activeId ? HOTSPOTS[activeId] : null;

  return (
    <div
      style={{
        position: "relative",
        width: "100vw",
        height: "100vh",
        overflow: "hidden",
        backgroundColor: "#eef2f6",
        userSelect: "none",
        fontFamily: "system-ui, -apple-system, sans-serif",
      }}
    >
      {/* 3D Canvas */}
      <div ref={mountRef} style={{ width: "100%", height: "100%" }} />

      {/* Top Bar */}
      <div
        style={{
          position: "absolute",
          top: 16,
          left: 16,
          right: 16,
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 12,
          pointerEvents: "none",
        }}
      >
        <div
          style={{
            pointerEvents: "auto",
            background: isNight ? "rgba(15,23,42,0.82)" : "rgba(255,255,255,0.88)",
            backdropFilter: "blur(10px)",
            border: isNight ? "1px solid #334155" : "1px solid #e2e8f0",
            borderRadius: 12,
            padding: "10px 16px",
            boxShadow: "0 2px 8px rgba(0,0,0,0.08)",
          }}
        >
          <div style={{ fontSize: 14, fontWeight: 700, color: isNight ? "#f8fafc" : "#0f172a" }}>
            Isfan Fajar Anugrah — 3D Room Tour
          </div>
          <div style={{ fontSize: 12, color: isNight ? "#94a3b8" : "#64748b", marginTop: 2 }}>
            Drag untuk putar • Scroll untuk zoom • Klik objek (Monitor, Server Rack, Rak Buku, Lampu)
          </div>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 8, pointerEvents: "auto" }}>
          <div
            style={{
              background: isNight ? "rgba(15,23,42,0.82)" : "rgba(255,255,255,0.88)",
              backdropFilter: "blur(10px)",
              border: isNight ? "1px solid #334155" : "1px solid #e2e8f0",
              borderRadius: 12,
              padding: "8px 12px",
              display: "flex",
              alignItems: "center",
              gap: 10,
              boxShadow: "0 2px 8px rgba(0,0,0,0.08)",
            }}
          >
            <span style={{ fontSize: 12, fontWeight: 700, fontFamily: "monospace", color: isNight ? "#38bdf8" : "#0f172a" }}>
              {timeStr}
            </span>
            <span style={{ fontSize: 10, fontWeight: 700, color: "#22c55e", letterSpacing: 0.4 }}>
              ● ONLINE • AVAILABLE FOR WORK
            </span>
          </div>

          <button
            onClick={() => setIsNight((prev) => !prev)}
            style={{
              background: isNight ? "#1e293b" : "rgba(255,255,255,0.9)",
              border: isNight ? "1px solid #475569" : "1px solid #e2e8f0",
              color: isNight ? "#f8fafc" : "#0f172a",
              fontSize: 12,
              fontWeight: 700,
              padding: "9px 14px",
              borderRadius: 12,
              cursor: "pointer",
              boxShadow: "0 2px 8px rgba(0,0,0,0.08)",
            }}
          >
            {isNight ? "☀️ Day" : "🌙 Night"}
          </button>
        </div>
      </div>

      {/* Hover Badge */}
      {hoveredId && !activeInfo && (
        <div
          style={{
            position: "absolute",
            top: 84,
            left: "50%",
            transform: "translateX(-50%)",
            background: "rgba(15,23,42,0.88)",
            color: "#ffffff",
            fontSize: 12,
            fontWeight: 500,
            padding: "6px 14px",
            borderRadius: 999,
            pointerEvents: "none",
          }}
        >
          Klik untuk lihat: {HOTSPOTS[hoveredId].title}
        </div>
      )}

      {/* Bottom Camera Presets */}
      <div
        style={{
          position: "absolute",
          bottom: 20,
          left: "50%",
          transform: "translateX(-50%)",
          display: "flex",
          flexWrap: "wrap",
          gap: 6,
          background: "rgba(255,255,255,0.9)",
          backdropFilter: "blur(10px)",
          border: "1px solid #e2e8f0",
          borderRadius: 14,
          padding: 6,
          boxShadow: "0 4px 16px rgba(0,0,0,0.1)",
        }}
      >
        <button
          onClick={() => focusHotspot(null)}
          style={{
            padding: "7px 12px",
            borderRadius: 10,
            border: "none",
            fontSize: 12,
            fontWeight: 600,
            cursor: "pointer",
            background: activeId === null ? "#0f172a" : "transparent",
            color: activeId === null ? "#ffffff" : "#334155",
          }}
        >
          Overview
        </button>
        {(Object.keys(HOTSPOTS) as HotspotId[]).map((id) => (
          <button
            key={id}
            onClick={() => {
              setAutoTour(false);
              focusHotspot(id);
            }}
            style={{
              padding: "7px 12px",
              borderRadius: 10,
              border: "none",
              fontSize: 12,
              fontWeight: 600,
              cursor: "pointer",
              background: activeId === id ? "#0284c7" : "transparent",
              color: activeId === id ? "#ffffff" : "#334155",
            }}
          >
            {HOTSPOTS[id].title}
          </button>
        ))}
        <button
          onClick={() => setAutoTour((prev) => !prev)}
          style={{
            padding: "7px 12px",
            borderRadius: 10,
            border: "none",
            fontSize: 12,
            fontWeight: 700,
            cursor: "pointer",
            background: autoTour ? "#16a34a" : "#e2e8f0",
            color: autoTour ? "#ffffff" : "#0f172a",
          }}
        >
          {autoTour ? "⏸ Stop Tour" : "▶ Auto Tour"}
        </button>
      </div>

      {/* Info Panel */}
      {activeInfo && (
        <div
          style={{
            position: "absolute",
            top: 84,
            right: 16,
            width: 320,
            maxWidth: "calc(100vw - 32px)",
            background: "rgba(255,255,255,0.94)",
            backdropFilter: "blur(12px)",
            border: "1px solid #e2e8f0",
            borderRadius: 16,
            padding: 18,
            boxShadow: "0 10px 30px rgba(0,0,0,0.14)",
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 12 }}>
            <div>
              <div style={{ fontSize: 11, fontWeight: 700, textTransform: "uppercase", color: "#0284c7" }}>
                {activeInfo.subtitle}
              </div>
              <div style={{ fontSize: 17, fontWeight: 700, color: "#0f172a", marginTop: 2 }}>
                {activeInfo.title}
              </div>
            </div>
            <button
              onClick={() => focusHotspot(null)}
              style={{
                border: "none",
                background: "transparent",
                color: "#64748b",
                fontSize: 15,
                fontWeight: 700,
                cursor: "pointer",
                padding: "2px 6px",
              }}
              aria-label="Close"
            >
              ✕
            </button>
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            {activeInfo.id === "bookshelf" && (
              <div
                style={{
                  background: isNight ? "#1e293b" : "#ffffff",
                  border: isNight ? "1px solid #334155" : "1px solid #e2e8f0",
                  borderRadius: 12,
                  padding: 14,
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                  <div style={{ position: "relative", width: 52, height: 52, flexShrink: 0 }}>
                    {!avatarError ? (
                      <img
                        src="/profile.webp"
                        alt="Isfan Fajar Anugrah"
                        onError={() => setAvatarError(true)}
                        style={{
                          width: 52,
                          height: 52,
                          borderRadius: "50%",
                          objectFit: "cover",
                          border: "2px solid #0284c7",
                        }}
                      />
                    ) : (
                      <div
                        style={{
                          width: 52,
                          height: 52,
                          borderRadius: "50%",
                          background: "#0284c7",
                          color: "#ffffff",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          fontSize: 18,
                          fontWeight: 800,
                          border: "2px solid #38bdf8",
                        }}
                      >
                        IF
                      </div>
                    )}
                    <span
                      style={{
                        position: "absolute",
                        bottom: 2,
                        right: 2,
                        width: 12,
                        height: 12,
                        borderRadius: "50%",
                        background: "#22c55e",
                        border: isNight ? "2px solid #1e293b" : "2px solid #ffffff",
                      }}
                    />
                  </div>
                  <div>
                    <div style={{ fontSize: 14, fontWeight: 700, color: isNight ? "#f8fafc" : "#0f172a" }}>
                      Isfan Fajar Anugrah, S.Kom
                    </div>
                    <div style={{ fontSize: 11, fontWeight: 600, color: "#0284c7", marginTop: 2 }}>
                      IT Support &amp; Infrastructure Operations
                    </div>
                  </div>
                </div>
                <p
                  style={{
                    fontSize: 12,
                    color: isNight ? "#cbd5e1" : "#475569",
                    marginTop: 10,
                    marginBottom: 10,
                    lineHeight: 1.5,
                  }}
                >
                  4+ tahun di operasional IT kritis (RSUD Kota Cilegon), melayani 200+ pengguna untuk Windows, jaringan LAN/WiFi, MikroTik, server lokal, dan otomasi Python/PowerShell.
                </p>
                <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                  {[
                    "Network Configuration",
                    "Windows & Hardware Troubleshooting",
                    "Next.js / React",
                    "Homelab & Server",
                  ].map((skill) => (
                    <span
                      key={skill}
                      style={{
                        fontSize: 10,
                        fontWeight: 600,
                        padding: "4px 8px",
                        borderRadius: 6,
                        background: isNight ? "#0f172a" : "#f1f5f9",
                        color: isNight ? "#38bdf8" : "#334155",
                        border: isNight ? "1px solid #334155" : "1px solid #cbd5e1",
                      }}
                    >
                      {skill}
                    </span>
                  ))}
                </div>
              </div>
            )}
            {activeInfo.items.map((item) => (
              <div
                key={item.label}
                style={{
                  background: "#f8fafc",
                  border: "1px solid #e2e8f0",
                  borderRadius: 10,
                  padding: 10,
                }}
              >
                <div style={{ fontSize: 12, fontWeight: 700, color: "#0f172a" }}>{item.label}</div>
                <div style={{ fontSize: 12, color: "#475569", marginTop: 3, lineHeight: 1.45 }}>
                  {item.desc}
                </div>
              </div>
            ))}
            {activeInfo.id === "desk" && (
              <>
                <div style={{ display: "flex", gap: 6 }}>
                  <button
                    onClick={() => setPcPower((prev) => !prev)}
                    style={{
                      flex: 1,
                      padding: "9px 8px",
                      borderRadius: 10,
                      border: "none",
                      background: pcPower ? "#16a34a" : "#dc2626",
                      color: "#ffffff",
                      fontSize: 11,
                      fontWeight: 700,
                      cursor: "pointer",
                    }}
                  >
                    ⏻ PC Power: {pcPower ? "ON" : "OFF"}
                  </button>
                  <button
                    onClick={() => setRgbOn((prev) => !prev)}
                    style={{
                      flex: 1,
                      padding: "9px 8px",
                      borderRadius: 10,
                      border: "none",
                      background: rgbOn ? "#9333ea" : "#475569",
                      color: "#ffffff",
                      fontSize: 11,
                      fontWeight: 700,
                      cursor: "pointer",
                    }}
                  >
                    💡 RGB: {rgbOn ? "ON" : "OFF"}
                  </button>
                </div>
                <button
                  onClick={() => setShowFpkSim(true)}
                  style={{
                    marginTop: 4,
                    width: "100%",
                    padding: "10px 12px",
                    borderRadius: 10,
                    border: "none",
                    background: "#0f766e",
                    color: "#ffffff",
                    fontSize: 12,
                    fontWeight: 700,
                    cursor: "pointer",
                  }}
                >
                  ▶ Jalankan Simulasi FPK Converter
                </button>
                <button
                  onClick={() => {
                    setInstalledParts([]);
                    setShowBuildGame(true);
                  }}
                  style={{
                    width: "100%",
                    padding: "10px 12px",
                    borderRadius: 10,
                    border: "none",
                    background: "#7c3aed",
                    color: "#ffffff",
                    fontSize: 12,
                    fontWeight: 700,
                    cursor: "pointer",
                  }}
                >
                  🎮 Mini-Game: Rakit PC &amp; Server
                </button>
                <a
                  href="https://drive.google.com/file/d/1R4XqTc5q9mzig1Y1P1B4-M6sBySkFpsb/view?usp=sharing"
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{
                    display: "block",
                    textAlign: "center",
                    textDecoration: "none",
                    width: "100%",
                    padding: "10px 12px",
                    borderRadius: 10,
                    background: "#1e293b",
                    color: "#ffffff",
                    fontSize: 12,
                    fontWeight: 700,
                  }}
                >
                  ⬇ Download IT-SUPPORT PRO (.bat)
                </a>
              </>
            )}
            {(activeInfo.id === "bookshelf" || activeInfo.id === "contact") && (
              <a
                href="/Isfan-Fajar-Anugrah-CV.pdf"
                download="Isfan-Fajar-Anugrah-CV.pdf"
                style={{
                  display: "block",
                  textAlign: "center",
                  textDecoration: "none",
                  marginTop: 4,
                  width: "100%",
                  padding: "10px 12px",
                  borderRadius: 10,
                  background: "#0284c7",
                  color: "#ffffff",
                  fontSize: 12,
                  fontWeight: 700,
                }}
              >
                📄 Download CV (PDF)
              </a>
            )}
            {activeInfo.id === "rack" && (
              <button
                onClick={toggleServerPower}
                disabled={serverPower === "booting"}
                style={{
                  marginTop: 4,
                  width: "100%",
                  padding: "10px 12px",
                  borderRadius: 10,
                  border: "none",
                  background: serverPower === "off" ? "#16a34a" : "#dc2626",
                  color: "#ffffff",
                  fontSize: 12,
                  fontWeight: 700,
                  cursor: serverPower === "booting" ? "not-allowed" : "pointer",
                  opacity: serverPower === "booting" ? 0.6 : 1,
                }}
              >
                {serverPower === "booting"
                  ? "⏳ Server Booting..."
                  : serverPower === "on"
                  ? "⏻ Power Server: ON (Klik untuk Matikan)"
                  : "⏻ Power Server: OFF (Klik untuk Nyalakan)"}
              </button>
            )}
          </div>
        </div>
      )}

      {/* Modal Mini-Game Rakit PC & Server */}
      {showBuildGame && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(15,23,42,0.75)",
            backdropFilter: "blur(4px)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 50,
            padding: 16,
          }}
        >
          <div
            style={{
              width: "100%",
              maxWidth: 520,
              background: "#0f172a",
              color: "#f8fafc",
              borderRadius: 16,
              border: "1px solid #334155",
              padding: 20,
              boxShadow: "0 20px 40px rgba(0,0,0,0.4)",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
              <div style={{ fontSize: 16, fontWeight: 700 }}>🎮 Simulasi Rakit {buildMode === "pc" ? "PC Workstation" : "Enterprise Server"}</div>
              <button
                onClick={() => setShowBuildGame(false)}
                style={{ border: "none", background: "#ef4444", color: "#fff", borderRadius: 8, padding: "4px 10px", fontSize: 12, fontWeight: 700, cursor: "pointer" }}
              >
                Tutup ✕
              </button>
            </div>

            <div style={{ display: "flex", gap: 8, marginBottom: 14 }}>
              <button
                onClick={() => { setBuildMode("pc"); setInstalledParts([]); }}
                style={{ flex: 1, padding: "8px", borderRadius: 8, border: "none", fontWeight: 700, fontSize: 12, cursor: "pointer", background: buildMode === "pc" ? "#0284c7" : "#1e293b", color: "#fff" }}
              >
                🖥️ Rakit PC
              </button>
              <button
                onClick={() => { setBuildMode("server"); setInstalledParts([]); }}
                style={{ flex: 1, padding: "8px", borderRadius: 8, border: "none", fontWeight: 700, fontSize: 12, cursor: "pointer", background: buildMode === "server" ? "#0284c7" : "#1e293b", color: "#fff" }}
              >
                🗄️ Rakit Server
              </button>
            </div>

            <div style={{ fontSize: 12, color: "#94a3b8", marginBottom: 10 }}>
              Klik komponen di bawah untuk memasangnya ke dalam casing:
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, marginBottom: 14 }}>
              {(buildMode === "pc"
                ? ["Power Supply (PSU)", "Motherboard + CPU", "RAM DDR4/DDR5", "NVMe SSD", "GPU / Graphics", "Cooling Fan"]
                : ["Redundant PSU", "Server Motherboard + Xeon", "ECC RAM", "RAID Storage Bay", "Dual-Port 10G NIC", "Rack Rail & Cooling"]
              ).map((part) => {
                const done = installedParts.includes(part);
                return (
                  <button
                    key={part}
                    onClick={() => {
                      if (!done) setInstalledParts((prev) => [...prev, part]);
                    }}
                    style={{
                      padding: "10px",
                      borderRadius: 10,
                      border: done ? "1px solid #22c55e" : "1px solid #334155",
                      background: done ? "rgba(34,197,94,0.15)" : "#1e293b",
                      color: done ? "#4ade80" : "#e2e8f0",
                      fontSize: 12,
                      fontWeight: 600,
                      cursor: done ? "default" : "pointer",
                      textAlign: "left",
                    }}
                  >
                    {done ? "✅ " : "➕ "} {part}
                  </button>
                );
              })}
            </div>

            <div style={{ background: "#020617", borderRadius: 10, padding: 12, border: "1px solid #1e293b", fontSize: 12, fontFamily: "monospace" }}>
              {installedParts.length === 6 ? (
                <span style={{ color: "#4ade80", fontWeight: 700 }}>
                  [POST OK] Semua 6 komponen terpasang! {buildMode === "pc" ? "PC Workstation" : "Server"} berhasil BOOTING &amp; ONLINE! 🚀
                </span>
              ) : (
                <span style={{ color: "#38bdf8" }}>
                  Status: {installedParts.length}/6 komponen terpasang...
                </span>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Modal Simulasi FPK Converter */}
      {showFpkSim && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(15,23,42,0.7)",
            backdropFilter: "blur(4px)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 50,
            padding: 16,
          }}
        >
          <div
            style={{
              width: "100%",
              maxWidth: 920,
              height: "85vh",
              background: "#13120f",
              borderRadius: 16,
              overflow: "hidden",
              border: "1px solid #334155",
              display: "flex",
              flexDirection: "column",
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                padding: "10px 16px",
                background: "#1e293b",
                color: "#f8fafc",
                fontSize: 13,
                fontWeight: 600,
              }}
            >
              <span>Simulasi CMD · FPK Converter API</span>
              <button
                onClick={() => setShowFpkSim(false)}
                style={{
                  border: "none",
                  background: "#ef4444",
                  color: "#fff",
                  borderRadius: 8,
                  padding: "4px 10px",
                  fontSize: 12,
                  fontWeight: 700,
                  cursor: "pointer",
                }}
              >
                Tutup ✕
              </button>
            </div>
            <iframe
              src="/fpk-sim.html"
              title="Simulasi FPK Converter"
              style={{ flex: 1, width: "100%", border: "none" }}
            />
          </div>
        </div>
      )}
    </div>
  );
}
