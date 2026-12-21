"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { Eye, EyeOff, RotateCcw } from "lucide-react";

type CameraPreset = "three-quarter" | "front" | "left" | "right" | "rear" | "top" | "bottom";
type ArtworkMode = "original" | "floral" | "plain-black";

interface MeshEntry {
  name: string;
  visible: boolean;
}

interface DimensionsMm {
  width: number;
  height: number;
  depth: number;
}

function createSampleFloralTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 860;
  const ctx = canvas.getContext("2d")!;

  ctx.fillStyle = "#111114";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Gold stem & floral accents
  ctx.strokeStyle = "#C99A49";
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(256, 760);
  ctx.quadraticCurveTo(220, 500, 270, 220);
  ctx.stroke();

  const blooms = [
    { x: 270, y: 240, r: 54 },
    { x: 225, y: 420, r: 62 },
    { x: 280, y: 590, r: 58 },
  ];
  for (const b of blooms) {
    for (let a = 0; a < 6; a++) {
      const ang = (a * Math.PI) / 3;
      ctx.fillStyle = "#FFF5E4";
      ctx.beginPath();
      ctx.ellipse(
        b.x + Math.cos(ang) * (b.r * 0.55),
        b.y + Math.sin(ang) * (b.r * 0.55),
        b.r * 0.45,
        b.r * 0.25,
        ang,
        0,
        Math.PI * 2
      );
      ctx.fill();
    }
    ctx.fillStyle = "#D99B26";
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.r * 0.22, 0, Math.PI * 2);
    ctx.fill();
  }

  // CALVIN badge top-right
  ctx.fillStyle = "#C82026";
  ctx.fillRect(350, 48, 120, 38);
  ctx.fillStyle = "#FFFFFF";
  ctx.font = "bold 20px sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("CALVIN", 410, 74);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export default function MilanModelPreviewPage() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const meshesRef = useRef<Map<string, THREE.Object3D>>(new Map());
  const doorMeshRef = useRef<THREE.Mesh | null>(null);
  const originalDoorMatRef = useRef<THREE.Material | THREE.Material[] | null>(null);

  const [meshes, setMeshes] = useState<MeshEntry[]>([]);
  const [dimensions, setDimensions] = useState<DimensionsMm | null>(null);
  const [doorDimensions, setDoorDimensions] = useState<{ width: number; height: number } | null>(
    null
  );
  const [artworkMode, setArtworkMode] = useState<ArtworkMode>("original");
  const [doorIsolated, setDoorIsolated] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const setCameraPreset = (preset: CameraPreset) => {
    const cam = cameraRef.current;
    const ctrl = controlsRef.current;
    if (!cam || !ctrl) return;
    const target = new THREE.Vector3(0, 0.44, 0);
    const dist = 1.45;
    const positions: Record<CameraPreset, THREE.Vector3> = {
      "three-quarter": new THREE.Vector3(0.85, 0.72, 1.05),
      front: new THREE.Vector3(0, 0.44, dist),
      left: new THREE.Vector3(-dist, 0.44, 0),
      right: new THREE.Vector3(dist, 0.44, 0),
      rear: new THREE.Vector3(0, 0.44, -dist),
      top: new THREE.Vector3(0, 0.44 + dist, 0.01),
      bottom: new THREE.Vector3(0, 0.44 - dist, 0.01),
    };
    cam.position.copy(positions[preset]);
    ctrl.target.copy(target);
    ctrl.update();
  };

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color("#111215");

    const camera = new THREE.PerspectiveCamera(
      40,
      container.clientWidth / Math.max(1, container.clientHeight),
      0.05,
      50
    );
    cameraRef.current = camera;

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.shadowMap.enabled = true;
    container.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controlsRef.current = controls;

    scene.add(new THREE.AmbientLight(0xffffff, 0.85));
    const keyLight = new THREE.DirectionalLight(0xffffff, 1.6);
    keyLight.position.set(2, 3, 2.5);
    keyLight.castShadow = true;
    scene.add(keyLight);
    const fillLight = new THREE.DirectionalLight(0xdbeafe, 0.6);
    fillLight.position.set(-2, 1.5, -1.5);
    scene.add(fillLight);

    const grid = new THREE.GridHelper(2, 20, 0x33363d, 0x22242a);
    scene.add(grid);

    const loader = new GLTFLoader();
    loader.load(
      "/models/milan-aatamaker-880x480x340-v4.glb",
      (gltf) => {
        const root = gltf.scene;
        scene.add(root);

        const box = new THREE.Box3().setFromObject(root);
        const size = new THREE.Vector3();
        box.getSize(size);
        setDimensions({
          width: Math.round(size.x * 1000),
          height: Math.round(size.y * 1000),
          depth: Math.round(size.z * 1000),
        });

        const found: MeshEntry[] = [];
        meshesRef.current.clear();
        root.traverse((obj) => {
          if ((obj as THREE.Mesh).isMesh) {
            const mesh = obj as THREE.Mesh;
            mesh.castShadow = true;
            mesh.receiveShadow = true;
            meshesRef.current.set(mesh.name, mesh);
            found.push({ name: mesh.name, visible: true });

            if (mesh.name === "CALVIN_LOGO_DECAL") {
              const logoTex = new THREE.TextureLoader().load("/images/calvin-aatamaker-logo.png");
              logoTex.colorSpace = THREE.SRGBColorSpace;
              mesh.material = new THREE.MeshStandardMaterial({
                map: logoTex,
                transparent: true,
                roughness: 0.35,
              });
            }
            if (mesh.name === "CUSTOMIZABLE_DOOR_SURFACE") {
              doorMeshRef.current = mesh;
              originalDoorMatRef.current = mesh.material;
              const dBox = new THREE.Box3().setFromObject(mesh);
              const dSize = new THREE.Vector3();
              dBox.getSize(dSize);
              setDoorDimensions({
                width: Math.round(dSize.x * 1000),
                height: Math.round(dSize.y * 1000),
              });
            }
          }
        });
        setMeshes(found);
        setCameraPreset("three-quarter");
        setLoading(false);
      },
      undefined,
      (err) => {
        setError(err instanceof Error ? err.message : "Failed to load GLB");
        setLoading(false);
      }
    );

    const onResize = () => {
      if (!container) return;
      camera.aspect = container.clientWidth / Math.max(1, container.clientHeight);
      camera.updateProjectionMatrix();
      renderer.setSize(container.clientWidth, container.clientHeight);
    };
    window.addEventListener("resize", onResize);

    let rafId = 0;
    const animate = () => {
      rafId = requestAnimationFrame(animate);
      controls.update();
      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", onResize);
      controls.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  const toggleMesh = (name: string) => {
    const obj = meshesRef.current.get(name);
    if (!obj) return;
    obj.visible = !obj.visible;
    setMeshes((prev) =>
      prev.map((m) => (m.name === name ? { ...m, visible: obj.visible } : m))
    );
  };

  const toggleIsolateDoor = () => {
    const next = !doorIsolated;
    setDoorIsolated(next);
    meshesRef.current.forEach((obj, name) => {
      obj.visible = next ? name === "CUSTOMIZABLE_DOOR_SURFACE" : true;
    });
    setMeshes((prev) =>
      prev.map((m) => ({
        ...m,
        visible: next ? m.name === "CUSTOMIZABLE_DOOR_SURFACE" : true,
      }))
    );
  };

  const applyArtworkMode = (mode: ArtworkMode) => {
    setArtworkMode(mode);
    const door = doorMeshRef.current;
    if (!door) return;
    if (mode === "original" && originalDoorMatRef.current) {
      door.material = originalDoorMatRef.current;
    } else if (mode === "plain-black") {
      door.material = new THREE.MeshStandardMaterial({
        color: 0x101012,
        roughness: 0.5,
        metalness: 0.1,
      });
    } else if (mode === "floral") {
      door.material = new THREE.MeshStandardMaterial({
        map: createSampleFloralTexture(),
        roughness: 0.45,
        metalness: 0.05,
      });
    }
  };

  return (
    <div className="min-h-screen bg-[#111215] text-stone-100 flex flex-col lg:flex-row">
      {/* 3D Viewport */}
      <div className="relative flex-1 min-h-[460px] lg:min-h-screen">
        <div ref={mountRef} className="w-full h-full min-h-[460px] lg:min-h-screen" />

        {loading && (
          <div className="absolute inset-0 flex items-center justify-center bg-[#111215]/80 text-sm">
            Loading milan-aatamaker-880x480x340-v1.glb...
          </div>
        )}
        {error && (
          <div className="absolute inset-0 flex items-center justify-center bg-red-950/80 text-sm text-red-200 p-4">
            {error}
          </div>
        )}

        {/* Camera Presets */}
        <div className="absolute top-4 left-4 right-4 flex flex-wrap items-center gap-1.5 pointer-events-auto">
          {(
            [
              ["three-quarter", "3/4 View"],
              ["front", "Front"],
              ["left", "Left"],
              ["right", "Right"],
              ["rear", "Rear"],
              ["top", "Top"],
              ["bottom", "Bottom"],
            ] as Array<[CameraPreset, string]>
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setCameraPreset(id)}
              className="rounded-lg bg-stone-900/90 border border-stone-700 px-2.5 py-1.5 text-xs font-medium text-stone-200 hover:bg-stone-800"
            >
              {label}
            </button>
          ))}
          <button
            type="button"
            onClick={() => setCameraPreset("three-quarter")}
            className="inline-flex items-center gap-1 rounded-lg bg-[#C82026] px-2.5 py-1.5 text-xs font-semibold text-white"
          >
            <RotateCcw size={12} />
            Reset
          </button>
        </div>
      </div>

      {/* Inspector Sidebar */}
      <aside className="w-full lg:w-80 border-t lg:border-t-0 lg:border-l border-stone-800 bg-[#181A1F] p-4 space-y-6 overflow-y-auto">
        <div>
          <h1 className="text-sm font-bold uppercase tracking-wider text-white">
            Milan Aatamaker 3D Inspector
          </h1>
          <p className="text-xs text-stone-400 mt-1">
            /models/milan-aatamaker-880x480x340-v4.glb
          </p>
        </div>

        {/* Calculated Dimensions */}
        <div className="rounded-xl border border-stone-800 bg-stone-900/60 p-3 space-y-1.5">
          <div className="text-[11px] font-bold uppercase tracking-wider text-stone-400">
            Calculated Bounding Box
          </div>
          {dimensions ? (
            <div className="text-xs space-y-1">
              <div className="flex justify-between">
                <span className="text-stone-400">Width (X):</span>
                <span className="font-mono font-semibold">{dimensions.width} mm</span>
              </div>
              <div className="flex justify-between">
                <span className="text-stone-400">Height (Y):</span>
                <span className="font-mono font-semibold">{dimensions.height} mm</span>
              </div>
              <div className="flex justify-between">
                <span className="text-stone-400">Depth (Z):</span>
                <span className="font-mono font-semibold">{dimensions.depth} mm</span>
              </div>
              {doorDimensions && (
                <div className="flex justify-between pt-1 border-t border-stone-800">
                  <span className="text-stone-400">Door Surface:</span>
                  <span className="font-mono font-semibold">
                    {doorDimensions.width} × {doorDimensions.height} mm
                  </span>
                </div>
              )}
            </div>
          ) : (
            <div className="text-xs text-stone-500">Measuring...</div>
          )}
        </div>

        {/* Door Artwork Toggle */}
        <div className="space-y-2">
          <div className="text-[11px] font-bold uppercase tracking-wider text-stone-400">
            Door Artwork Test
          </div>
          <div className="grid grid-cols-1 gap-1.5">
            {(
              [
                ["original", "Original Door Material"],
                ["floral", "Sample Floral Artwork (UV)"],
                ["plain-black", "Plain Black Surface"],
              ] as Array<[ArtworkMode, string]>
            ).map(([mode, label]) => (
              <button
                key={mode}
                type="button"
                onClick={() => applyArtworkMode(mode)}
                className={`rounded-lg border px-3 py-2 text-left text-xs font-medium transition ${
                  artworkMode === mode
                    ? "border-[#C82026] bg-[#C82026]/20 text-white"
                    : "border-stone-800 bg-stone-900/50 text-stone-300 hover:bg-stone-800"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {/* Mesh Inspector */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-stone-400">
              Meshes ({meshes.length})
            </span>
            <button
              type="button"
              onClick={toggleIsolateDoor}
              className={`rounded px-2 py-0.5 text-[11px] font-semibold ${
                doorIsolated ? "bg-[#C82026] text-white" : "bg-stone-800 text-stone-300"
              }`}
            >
              {doorIsolated ? "Show All" : "Isolate Door"}
            </button>
          </div>
          <div className="space-y-1">
            {meshes.map((m) => (
              <button
                key={m.name}
                type="button"
                onClick={() => toggleMesh(m.name)}
                className="flex w-full items-center justify-between rounded-lg border border-stone-800 bg-stone-900/50 px-2.5 py-1.5 text-xs text-stone-200 hover:bg-stone-800"
              >
                <span className="font-mono truncate">{m.name}</span>
                {m.visible ? (
                  <Eye size={13} className="text-emerald-400 shrink-0" />
                ) : (
                  <EyeOff size={13} className="text-stone-500 shrink-0" />
                )}
              </button>
            ))}
          </div>
        </div>
      </aside>
    </div>
  );
}
