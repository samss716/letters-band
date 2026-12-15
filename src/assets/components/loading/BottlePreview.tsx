import { Suspense, useMemo } from "react";
import { Canvas } from "@react-three/fiber";
import {
  useGLTF,
  OrbitControls,
  Environment,
  Center,
  Bounds,
} from "@react-three/drei";

function BottleModel() {
  const { scene } = useGLTF("/3d-models/letters-btl.glb");

  // Only use the bottle controller and its children.
  const bottle = useMemo(() => {
    const root = scene.getObjectByName("btl_ctrl");

    if (!root) {
      console.warn("Could not find btl_ctrl in GLB");
      return scene.clone(true);
    }

    return root.clone(true);
  }, [scene]);

  return (
    <Center>
      <primitive object={bottle} />
    </Center>
  );
}

export default function BottlePreview() {
  return (
    <div
      style={{
        width: "100%",
        height: "100vh",
        background: "#d8c8b3",
      }}
    >
      <Canvas
        camera={{
          position: [0, 0, 5],
          fov: 40,
        }}
      >
        <ambientLight intensity={1} />

        <directionalLight position={[3, 5, 4]} intensity={2} />

        <Suspense fallback={null}>
          <Environment preset="studio" />

          <Bounds fit clip observe margin={1.5}>
            <BottleModel />
          </Bounds>
        </Suspense>

        <OrbitControls makeDefault />
      </Canvas>
    </div>
  );
}
