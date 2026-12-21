"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { Eye, EyeOff, RotateCcw } from "lucide-react";

type CameraPreset = "three-quarter" | "front" | "left" | "right" | "rear" | "top" | "bottom";

interface MeshEntry {
  name: string;
  materialNames: string[];
  visible: boolean;
}

interface DimensionsMm {
  width: number;
  height: number;
  depth: number;
}

const MODEL_PATH = "/models/calvin-aatamaker-product-v2-door-refined.glb";

export default function CalvinAatamakerModelPreviewPage() {
  const containerRef = useRef<HTMLDivElement>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const modelRootRef = useRef<THREE.Object3D | null>(null);
  const fitDistanceRef = useRef<number>(1.8);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activePreset, setActivePreset] = useState<CameraPreset>("three-quarter");
  const [meshes, setMeshes] = useState<MeshEntry[]>([]);
  const [dimensions, setDimensions] = useState<DimensionsMm | null>(null);

  const applyCameraPreset = (preset: CameraPreset) => {
    const camera = cameraRef.current;
    const controls = controlsRef.current;
    if (!camera || !controls) return;

    const d = fitDistanceRef.current;
    const target = new THREE.Vector3(0, 0, 0);

    switch (preset) {
      case "front":
        camera.position.set(0, 0, d);
        break;
      case "rear":
        camera.position.set(0, 0, -d);
        break;
      case "left":
        camera.position.set(-d, 0, 0);
        break;
      case "right":
        camera.position.set(d, 0, 0);
        break;
      case "top":
        camera.position.set(0, d, 0.01);
        break;
      case "bottom":
        camera.position.set(0, -d, 0.01);
        break;
      case "three-quarter":
      default:
        camera.position.set(d * 0.65, d * 0.35, d * 0.78);
        break;
    }

    controls.target.copy(target);
    camera.lookAt(target);
    controls.update();
    setActivePreset(preset);
  };

  const toggleMeshVisibility = (meshName: string) => {
    const root = modelRootRef.current;
    if (!root) return;
    root.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh && obj.name === meshName) {
        obj.visible = !obj.visible;
      }
    });
    setMeshes((prev) =>
      prev.map((m) => (m.name === meshName ? { ...m, visible: !m.visible } : m)),
    );
  };

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color("#F6F4EF");

    const width = container.clientWidth || 900;
    const height = container.clientHeight || 620;

    const camera = new THREE.PerspectiveCamera(36, width / height, 0.05, 50);
    cameraRef.current = camera;

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    container.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.07;
    controls.enablePan = true;
    controls.minDistance = 0.4;
    controls.maxDistance = 6.0;
    controlsRef.current = controls;

    scene.add(new THREE.AmbientLight("#FFFDF9", 0.9));
    const keyLight = new THREE.DirectionalLight("#FFFFFF", 1.8);
    keyLight.position.set(2.2, 3.4, 2.8);
    keyLight.castShadow = true;
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight("#E8EDF5", 0.9);
    fillLight.position.set(-2.5, 1.5, 1.8);
    scene.add(fillLight);

    const rimLight = new THREE.DirectionalLight("#FFF5E6", 0.7);
    rimLight.position.set(0, 2.2, -2.5);
    scene.add(rimLight);

    const loader = new GLTFLoader();
    loader.load(
      MODEL_PATH,
      (gltf) => {
        const root = gltf.scene;
        modelRootRef.current = root;

        const box = new THREE.Box3().setFromObject(root);
        const size = new THREE.Vector3();
        const center = new THREE.Vector3();
        box.getSize(size);
        box.getCenter(center);

        root.position.sub(center);
        scene.add(root);

        setDimensions({
          width: Math.round(size.x * 1000),
          height: Math.round(size.y * 1000),
          depth: Math.round(size.z * 1000),
        });

        const maxDim = Math.max(size.x, size.y, size.z);
        fitDistanceRef.current = maxDim * 1.95;

        const foundMeshes: MeshEntry[] = [];
        root.traverse((obj) => {
          const mesh = obj as THREE.Mesh;
          if (mesh.isMesh) {
            mesh.castShadow = true;
            mesh.receiveShadow = true;
            const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
            foundMeshes.push({
              name: mesh.name || `Mesh_${foundMeshes.length + 1}`,
              materialNames: mats.map((m) => m?.name || "Unnamed"),
              visible: mesh.visible,
            });
          }
        });
        setMeshes(foundMeshes);

        applyCameraPreset("three-quarter");
        setLoading(false);
      },
      undefined,
      (err) => {
        console.error("Failed to load CALVIN GLB:", err);
        setError("Failed to load CALVIN Aatamaker 3D model.");
        setLoading(false);
      },
    );

    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth || 900;
      const h = container.clientHeight || 620;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener("resize", handleResize);

    let animId = 0;
    const animate = () => {
      animId = requestAnimationFrame(animate);
      controls.update();
      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener("resize", handleResize);
      controls.dispose();
      renderer.dispose();
      if (container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  const presets: Array<{ id: CameraPreset; label: string }> = [
    { id: "three-quarter", label: "Three-quarter" },
    { id: "front", label: "Front" },
    { id: "left", label: "Left" },
    { id: "right", label: "Right" },
    { id: "rear", label: "Rear" },
    { id: "top", label: "Top" },
    { id: "bottom", label: "Bottom" },
  ];

  return (
    <div className="min-h-screen bg-[#FAF7F2] text-[#242424] p-4 sm:p-6">
      <div className="max-w-7xl mx-auto space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#C82026]">
              Developer 3D Model Inspection
            </p>
            <h1 className="text-xl font-bold">CALVIN Aatamaker V2 Refined Door Preview</h1>
            <p className="text-xs text-[#78716C]">{MODEL_PATH}</p>
          </div>
          <button
            type="button"
            onClick={() => applyCameraPreset("three-quarter")}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#E8E2D9] bg-white px-3 py-2 text-xs font-semibold hover:border-[#C82026]"
          >
            <RotateCcw size={14} /> Reset Camera
          </button>
        </div>

        <div className="flex flex-wrap gap-2">
          {presets.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => applyCameraPreset(p.id)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold border transition ${
                activePreset === p.id
                  ? "bg-[#242424] text-white border-[#242424]"
                  : "bg-white text-[#242424] border-[#E8E2D9] hover:border-[#C82026]"
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-8 relative rounded-2xl border border-[#E8E2D9] bg-[#F6F4EF] overflow-hidden min-h-[520px]">
            <div ref={containerRef} className="w-full h-[520px] sm:h-[620px]" />
            {loading && (
              <div className="absolute inset-0 flex items-center justify-center bg-[#FAF7F2]/80 text-xs font-semibold">
                Loading CALVIN 3D model...
              </div>
            )}
            {error && (
              <div className="absolute inset-0 flex items-center justify-center bg-red-50 text-xs font-semibold text-red-700">
                {error}
              </div>
            )}
          </div>

          <div className="lg:col-span-4 rounded-2xl border border-[#E8E2D9] bg-white p-4 space-y-4 max-h-[620px] overflow-y-auto">
            <div>
              <h2 className="text-xs font-bold uppercase tracking-wider text-[#242424]">
                Geometry Info
              </h2>
              <p className="mt-1 text-xs text-[#78716C]">
                Meshes: <span className="font-semibold text-[#242424]">{meshes.length}</span>
              </p>
              {dimensions && (
                <p className="text-xs text-[#78716C]">
                  Bounding Box (mm):{" "}
                  <span className="font-semibold text-[#242424]">
                    {dimensions.width} Ã— {dimensions.height} Ã— {dimensions.depth}
                  </span>
                </p>
              )}
            </div>

            <div className="border-t border-[#EAE3D8] pt-3 space-y-2">
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#242424]">
                Meshes & Materials
              </h3>
              <div className="space-y-1.5">
                {meshes.map((m, idx) => (
                  <div
                    key={`${m.name}-${idx}`}
                    className="flex items-center justify-between gap-2 rounded-lg border border-[#EAE3D8] bg-[#FAF7F2] px-2.5 py-1.5 text-xs"
                  >
                    <div className="min-w-0">
                      <p className="font-semibold truncate">{m.name}</p>
                      <p className="text-[10px] text-[#78716C] truncate">
                        {m.materialNames.join(", ")}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => toggleMeshVisibility(m.name)}
                      className="p-1 text-stone-600 hover:text-[#C82026]"
                      title={m.visible ? "Hide mesh" : "Show mesh"}
                    >
                      {m.visible ? <Eye size={13} /> : <EyeOff size={13} />}
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}


