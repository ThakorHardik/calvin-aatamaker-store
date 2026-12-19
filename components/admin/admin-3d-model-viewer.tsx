"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import {
  Rotate3d,
  Layers,
  Sparkles,
  CheckCircle2,
  AlertTriangle,
  LoaderCircle,
} from "lucide-react";
import { getFriendlyLabelForMesh, type InspectedMeshInfo } from "@/lib/3d/glb-validator";

interface Admin3DModelViewerProps {
  modelUrl: string | null;
  selectedSurfaceMesh: string;
  onSelectSurfaceMesh: (meshName: string) => void;
  selectedLogoMesh?: string;
  onDimensionsDetected?: (dims: { width: number; height: number; depth: number }) => void;
  onMeshesInspected?: (meshes: InspectedMeshInfo[]) => void;
  heightPx?: number;
}

export function Admin3DModelViewer({
  modelUrl,
  selectedSurfaceMesh,
  onSelectSurfaceMesh,
  selectedLogoMesh,
  onDimensionsDetected,
  onMeshesInspected,
  heightPx = 480,
}: Admin3DModelViewerProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [inspectedMeshes, setInspectedMeshes] = useState<InspectedMeshInfo[]>([]);
  const [modelDimsMm, setModelDimsMm] = useState<{ width: number; height: number; depth: number } | null>(null);
  const [triangleCount, setTriangleCount] = useState<number>(0);
  const [activeCameraView, setActiveCameraView] = useState<string>("perspective");

  // Three.js object references
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const modelRootRef = useRef<THREE.Object3D | null>(null);
  const animFrameIdRef = useRef<number | null>(null);

  // Material cache to restore original materials when highlighting
  const originalMaterialsRef = useRef<Map<THREE.Mesh, THREE.Material | THREE.Material[]>>(new Map());

  // ---------------------------------------------------------------------------
  // Camera Presets
  // ---------------------------------------------------------------------------
  const setCameraPreset = useCallback((preset: "perspective" | "front" | "rear" | "side" | "top") => {
    const camera = cameraRef.current;
    const controls = controlsRef.current;
    if (!camera || !controls) return;

    setActiveCameraView(preset);
    const targetY = modelDimsMm ? (modelDimsMm.height / 1000) * 0.5 : 0.44;
    controls.target.set(0, targetY, 0);

    const dist = modelDimsMm ? Math.max(modelDimsMm.height, modelDimsMm.width, modelDimsMm.depth) / 1000 * 2.2 : 1.8;

    switch (preset) {
      case "perspective":
        camera.position.set(dist * 0.7, targetY + dist * 0.35, dist * 0.9);
        break;
      case "front":
        camera.position.set(0, targetY, dist);
        break;
      case "rear":
        camera.position.set(0, targetY, -dist);
        break;
      case "side":
        camera.position.set(dist, targetY, 0);
        break;
      case "top":
        camera.position.set(0, targetY + dist, 0.05);
        break;
    }
    camera.lookAt(0, targetY, 0);
    controls.update();
  }, [modelDimsMm]);

  // ---------------------------------------------------------------------------
  // Highlight Mesh Effect for Selected Surface
  // ---------------------------------------------------------------------------
  useEffect(() => {
    if (!modelRootRef.current) return;

    modelRootRef.current.traverse((node) => {
      if ((node as THREE.Mesh).isMesh) {
        const mesh = node as THREE.Mesh;
        const origMat = originalMaterialsRef.current.get(mesh);
        if (!origMat) return;

        const isSurface = selectedSurfaceMesh && mesh.name.toLowerCase() === selectedSurfaceMesh.toLowerCase();
        const isLogo = selectedLogoMesh && mesh.name.toLowerCase() === selectedLogoMesh.toLowerCase();

        if (isSurface) {
          // Highlight customizable surface in warm amber/gold
          mesh.material = new THREE.MeshStandardMaterial({
            color: 0xd4af37,
            roughness: 0.3,
            metalness: 0.2,
            emissive: 0x3d2c00,
            emissiveIntensity: 0.35,
          });
        } else if (isLogo) {
          // Highlight fixed logo in crimson accent
          mesh.material = new THREE.MeshStandardMaterial({
            color: 0x9e1b32,
            roughness: 0.4,
            metalness: 0.1,
            emissive: 0x330009,
            emissiveIntensity: 0.4,
          });
        } else {
          mesh.material = origMat;
        }
      }
    });
  }, [selectedSurfaceMesh, selectedLogoMesh]);

  // ---------------------------------------------------------------------------
  // Load and Parse GLB Model
  // ---------------------------------------------------------------------------
  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas || !modelUrl) return;

    // Reset state
    setLoading(true);
    setLoadError(null);
    setInspectedMeshes([]);
    originalMaterialsRef.current.clear();

    // Scene & Studio Backdrop
    const scene = new THREE.Scene();
    scene.background = new THREE.Color("#F8F7F4");
    sceneRef.current = scene;

    // Camera setup
    const aspect = container.clientWidth / (heightPx || 480);
    const camera = new THREE.PerspectiveCamera(38, aspect, 0.05, 50);
    camera.position.set(1.4, 0.8, 1.6);
    cameraRef.current = camera;

    // Renderer
    const renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      powerPreference: "high-performance",
    });
    renderer.setSize(container.clientWidth, heightPx);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    rendererRef.current = renderer;

    // OrbitControls
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;
    controls.target.set(0, 0.44, 0);
    controls.minDistance = 0.5;
    controls.maxDistance = 5.0;
    controlsRef.current = controls;

    // Studio Lights
    const ambient = new THREE.AmbientLight(0xffffff, 0.8);
    scene.add(ambient);

    const key = new THREE.DirectionalLight(0xfff8eb, 1.8);
    key.position.set(2, 3, 2);
    key.castShadow = true;
    scene.add(key);

    const fill = new THREE.DirectionalLight(0xebf2ff, 1.0);
    fill.position.set(-2, 1.5, 1);
    scene.add(fill);

    const rim = new THREE.DirectionalLight(0xffffff, 1.2);
    rim.position.set(0, 2, -2.5);
    scene.add(rim);

    // Ground Shadow Plane
    const groundGeo = new THREE.PlaneGeometry(4, 4);
    groundGeo.rotateX(-Math.PI / 2);
    const groundMat = new THREE.ShadowMaterial({ opacity: 0.18 });
    const ground = new THREE.Mesh(groundGeo, groundMat);
    ground.receiveShadow = true;
    scene.add(ground);

    // Load Model via fetch + GLTFLoader.parse for reliable binary validation
    let cancelled = false;
    const loader = new GLTFLoader();

    (async () => {
      try {
        const res = await fetch(modelUrl, { cache: "no-store" });
        if (!res.ok) {
          throw new Error(`HTTP ${res.status} loading ${modelUrl}`);
        }
        const buffer = await res.arrayBuffer();
        if (buffer.byteLength < 12) {
          throw new Error("GLB file is empty or truncated.");
        }
        const magic = new DataView(buffer).getUint32(0, true);
        if (magic !== 0x46546c67) {
          throw new Error("Invalid binary glTF header (expected glTF magic bytes).");
        }
        if (cancelled) return;

        loader.parse(
          buffer,
          "",
          (gltf) => {
            if (cancelled) return;
            const root = gltf.scene;
            modelRootRef.current = root;
            scene.add(root);

            // Compute Bounding Box
            const bbox = new THREE.Box3().setFromObject(root);
            const size = new THREE.Vector3();
            bbox.getSize(size);
            const center = new THREE.Vector3();
            bbox.getCenter(center);

            // Align model base to ground plane (y = 0)
            root.position.y -= bbox.min.y;

            const dimsMm = {
              width: Math.round(size.x * 1000),
              height: Math.round(size.y * 1000),
              depth: Math.round(size.z * 1000),
            };
            setModelDimsMm(dimsMm);
            if (onDimensionsDetected) onDimensionsDetected(dimsMm);

            // Position camera to fit object
            const maxDim = Math.max(size.x, size.y, size.z);
            controls.target.set(0, size.y * 0.5, 0);
            camera.position.set(maxDim * 1.3, size.y * 0.65, maxDim * 1.5);
            controls.update();

            // Inspect All Meshes
            const foundMeshes: InspectedMeshInfo[] = [];
            let totalTris = 0;
            let meshIndex = 0;

            root.traverse((node) => {
              if ((node as THREE.Mesh).isMesh) {
                const mesh = node as THREE.Mesh;
                mesh.castShadow = true;
                mesh.receiveShadow = true;

                // Cache original material
                originalMaterialsRef.current.set(mesh, mesh.material);

                const geom = mesh.geometry;
                const vertexCount = geom.attributes.position ? geom.attributes.position.count : 0;
                const tris = geom.index ? geom.index.count / 3 : vertexCount / 3;
                totalTris += Math.round(tris);

                const hasUv = !!geom.attributes.uv;
                const attributes: string[] = [];
                if (geom.attributes.position) attributes.push("POSITION");
                if (geom.attributes.normal) attributes.push("NORMAL");
                if (geom.attributes.uv) attributes.push("TEXCOORD_0");

                let matName = "Default";
                if (mesh.material) {
                  if (Array.isArray(mesh.material)) {
                    matName = mesh.material.map((m) => m.name || "unnamed").join(", ");
                  } else {
                    matName = mesh.material.name || "unnamed";
                  }
                }

                const friendly = getFriendlyLabelForMesh(mesh.name || `Mesh_${meshIndex}`);
                foundMeshes.push({
                  index: meshIndex++,
                  name: mesh.name || `Mesh_${meshIndex}`,
                  friendlyLabel: friendly.label,
                  isPrintableCandidate: hasUv && friendly.isPrintableCandidate,
                  isLogoCandidate: friendly.isLogoCandidate,
                  materialName: matName,
                  primitiveCount: 1,
                  attributes,
                });
              }
            });

            setTriangleCount(totalTris);
            setInspectedMeshes(foundMeshes);
            if (onMeshesInspected) onMeshesInspected(foundMeshes);

            setLoading(false);
          },
          (err) => {
            if (cancelled) return;
            console.error("Admin 3D Viewer GLB parse error:", err);
            setLoadError("Failed to parse and display 3D model asset. Verify valid binary glTF structure.");
            setLoading(false);
          }
        );
      } catch (err) {
        if (cancelled) return;
        console.error("Admin 3D Viewer fetch error:", err);
        setLoadError(
          err instanceof Error
            ? err.message
            : "Failed to load 3D model asset."
        );
        setLoading(false);
      }
    })();

    // Click to Select Mesh via Raycasting
    const handleCanvasClick = (event: MouseEvent) => {
      const rect = canvas.getBoundingClientRect();
      const x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
      const y = -((event.clientY - rect.top) / rect.height) * 2 + 1;

      const raycaster = new THREE.Raycaster();
      raycaster.setFromCamera(new THREE.Vector2(x, y), camera);

      if (modelRootRef.current) {
        const intersects = raycaster.intersectObjects(modelRootRef.current.children, true);
        if (intersects.length > 0) {
          const hit = intersects[0].object as THREE.Mesh;
          if (hit && hit.isMesh && hit.name) {
            onSelectSurfaceMesh(hit.name);
          }
        }
      }
    };
    canvas.addEventListener("click", handleCanvasClick);

    // Animation Render Loop
    let isRunning = true;
    const animate = () => {
      if (!isRunning) return;
      animFrameIdRef.current = requestAnimationFrame(animate);
      controls.update();
      renderer.render(scene, camera);
    };
    animate();

    // Resize Handler
    const handleResize = () => {
      if (!container || !renderer || !camera) return;
      const w = container.clientWidth;
      camera.aspect = w / heightPx;
      camera.updateProjectionMatrix();
      renderer.setSize(w, heightPx);
    };
    const ro = new ResizeObserver(handleResize);
    ro.observe(container);

    // Cleanup
    const origMats = originalMaterialsRef.current;
    return () => {
      cancelled = true;
      isRunning = false;
      ro.disconnect();
      canvas.removeEventListener("click", handleCanvasClick);
      if (animFrameIdRef.current) cancelAnimationFrame(animFrameIdRef.current);
      if (renderer) renderer.dispose();
      origMats.clear();
    };
  }, [modelUrl, heightPx, onDimensionsDetected, onMeshesInspected, onSelectSurfaceMesh]);

  return (
    <div className="flex flex-col rounded-xl border border-stone-200 bg-stone-50 overflow-hidden shadow-sm">
      {/* 3D Viewport Toolbar */}
      <div className="flex items-center justify-between border-b border-stone-200 bg-white px-4 py-2.5">
        <div className="flex items-center gap-2">
          <Rotate3d className="h-4 w-4 text-amber-700" />
          <span className="text-xs font-semibold text-stone-800 uppercase tracking-wider">
            Interactive 3D Mesh Inspector
          </span>
          {modelDimsMm && (
            <span className="rounded bg-stone-100 px-2 py-0.5 text-[11px] font-medium text-stone-600">
              {modelDimsMm.width} × {modelDimsMm.height} × {modelDimsMm.depth} mm
            </span>
          )}
          {triangleCount > 0 && (
            <span className="rounded bg-stone-100 px-2 py-0.5 text-[11px] font-medium text-stone-600">
              {triangleCount.toLocaleString()} triangles
            </span>
          )}
        </div>

        {/* Camera Preset Buttons */}
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setCameraPreset("perspective")}
            className={`rounded px-2 py-1 text-xs font-medium transition ${
              activeCameraView === "perspective"
                ? "bg-stone-900 text-white"
                : "bg-stone-100 text-stone-700 hover:bg-stone-200"
            }`}
          >
            3D Angle
          </button>
          <button
            type="button"
            onClick={() => setCameraPreset("front")}
            className={`rounded px-2 py-1 text-xs font-medium transition ${
              activeCameraView === "front"
                ? "bg-stone-900 text-white"
                : "bg-stone-100 text-stone-700 hover:bg-stone-200"
            }`}
          >
            Front View
          </button>
          <button
            type="button"
            onClick={() => setCameraPreset("side")}
            className={`rounded px-2 py-1 text-xs font-medium transition ${
              activeCameraView === "side"
                ? "bg-stone-900 text-white"
                : "bg-stone-100 text-stone-700 hover:bg-stone-200"
            }`}
          >
            Side View
          </button>
          <button
            type="button"
            onClick={() => setCameraPreset("top")}
            className={`rounded px-2 py-1 text-xs font-medium transition ${
              activeCameraView === "top"
                ? "bg-stone-900 text-white"
                : "bg-stone-100 text-stone-700 hover:bg-stone-200"
            }`}
          >
            Top View
          </button>
        </div>
      </div>

      {/* Main 3D Canvas Area */}
      <div
        ref={containerRef}
        className="relative w-full cursor-grab active:cursor-grabbing bg-gradient-to-b from-[#F5F3EF] to-[#EAE6DF]"
        style={{ height: heightPx }}
      >
        <canvas ref={canvasRef} className="block w-full h-full" />

        {/* Loading Overlay */}
        {loading && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-white/75 backdrop-blur-sm">
            <LoaderCircle className="h-8 w-8 animate-spin text-amber-700 mb-2" />
            <p className="text-sm font-medium text-stone-800">Parsing 3D CAD Mesh & Geometry...</p>
          </div>
        )}

        {/* Error Overlay */}
        {loadError && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-white/90 p-6 text-center">
            <AlertTriangle className="h-10 w-10 text-amber-600 mb-2" />
            <p className="text-sm font-semibold text-stone-900">Failed to render 3D model</p>
            <p className="text-xs text-stone-600 mt-1 max-w-sm">{loadError}</p>
          </div>
        )}

        {/* Interactive Click Tip Overlay */}
        {!loading && !loadError && (
          <div className="absolute bottom-3 left-3 rounded-md bg-stone-900/80 px-2.5 py-1 text-[11px] text-white backdrop-blur pointer-events-none">
            💡 Click any part in 3D to inspect and select its printable mesh
          </div>
        )}

        {/* Current Surface Badge */}
        {selectedSurfaceMesh && (
          <div className="absolute top-3 right-3 rounded-md bg-amber-500/90 px-3 py-1 text-xs font-semibold text-stone-900 shadow-sm backdrop-blur pointer-events-none flex items-center gap-1.5">
            <Sparkles className="h-3.5 w-3.5" />
            <span>Active Surface: {selectedSurfaceMesh}</span>
          </div>
        )}
      </div>

      {/* Detected Meshes & Friendly Label Mapping Tray */}
      <div className="border-t border-stone-200 bg-white p-4">
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-1.5">
            <Layers className="h-4 w-4 text-stone-700" />
            <h4 className="text-xs font-semibold text-stone-900 uppercase tracking-wide">
              Detected Component Meshes ({inspectedMeshes.length})
            </h4>
          </div>
          <span className="text-xs text-stone-500">
            Select which mesh receives customer artwork
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2 max-h-48 overflow-y-auto pr-1">
          {inspectedMeshes.map((m) => {
            const isSelected = selectedSurfaceMesh.toLowerCase() === m.name.toLowerCase();
            const isLogo = selectedLogoMesh && selectedLogoMesh.toLowerCase() === m.name.toLowerCase();

            return (
              <div
                key={m.name}
                onClick={() => onSelectSurfaceMesh(m.name)}
                className={`flex flex-col justify-between p-2.5 rounded-lg border text-left cursor-pointer transition ${
                  isSelected
                    ? "border-amber-600 bg-amber-50/70 shadow-sm"
                    : isLogo
                    ? "border-red-300 bg-red-50/50"
                    : "border-stone-200 bg-white hover:border-stone-300 hover:bg-stone-50"
                }`}
              >
                <div className="flex items-start justify-between gap-1">
                  <div>
                    <span className="block text-xs font-medium text-stone-900">
                      {m.friendlyLabel}
                    </span>
                    <span className="block text-[11px] font-mono text-stone-500 truncate max-w-[180px]">
                      {m.name}
                    </span>
                  </div>
                  {isSelected ? (
                    <span className="flex items-center gap-0.5 text-[10px] font-semibold text-amber-800 bg-amber-100 rounded px-1.5 py-0.5">
                      <CheckCircle2 className="h-3 w-3" />
                      Surface
                    </span>
                  ) : isLogo ? (
                    <span className="text-[10px] font-semibold text-red-800 bg-red-100 rounded px-1.5 py-0.5">
                      Logo
                    </span>
                  ) : null}
                </div>

                <div className="mt-2 flex items-center justify-between text-[10px] text-stone-500">
                  <span>Mat: {m.materialName}</span>
                  {m.attributes.includes("TEXCOORD_0") ? (
                    <span className="text-emerald-700 font-medium">✓ UV Map</span>
                  ) : (
                    <span className="text-stone-400">No UV</span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
