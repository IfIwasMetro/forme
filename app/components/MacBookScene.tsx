"use client";

import { Suspense, useMemo, useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { Center, Environment, useGLTF } from "@react-three/drei";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import * as THREE from "three";

const MODEL_PATH = "/models/macbook.glb";

function MacBookModel() {
  const { scene } = useGLTF(MODEL_PATH, true, true, (loader) => {
    loader.setMeshoptDecoder(MeshoptDecoder);
  });

  const model = useMemo(() => {
    const clone = scene.clone(true);

    const bounds = new THREE.Box3().setFromObject(clone);
    const size = bounds.getSize(new THREE.Vector3());
    const maxDimension = Math.max(size.x, size.y, size.z);

    if (maxDimension > 0) {
      clone.scale.setScalar(3.2 / maxDimension);
    }

    return clone;
  }, [scene]);

  const group = useRef<THREE.Group>(null);

  useFrame((state, delta) => {
    if (!group.current) return;

    const targetX = -0.08 + state.pointer.y * 0.04;
    const targetY = state.pointer.x * 0.12;

    group.current.rotation.x = THREE.MathUtils.damp(
      group.current.rotation.x,
      targetX,
      3,
      delta
    );

    group.current.rotation.y = THREE.MathUtils.damp(
      group.current.rotation.y,
      targetY,
      3,
      delta
    );

    group.current.position.y =
      Math.sin(state.clock.elapsedTime * 0.7) * 0.035;
  });

  return (
    <group ref={group}>
      <Center>
        <primitive object={model} />
      </Center>
    </group>
  );
}

function Scene() {
  return (
    <Canvas
      camera={{ position: [0, 0, 5], fov: 40 }}
      dpr={[1, 2]}
      gl={{ antialias: true, alpha: true }}
    >
      <Suspense fallback={null}>
        <ambientLight intensity={1.5} />
        <directionalLight position={[5, 5, 5]} intensity={2} />
        <Environment preset="studio" />
        <MacBookModel />
      </Suspense>
    </Canvas>
  );
}

export default function MacBookScene() {
  return (
    <div className="h-full w-full">
      <Scene />
    </div>
  );
}

useGLTF.preload(MODEL_PATH, true, true, (loader) => {
  loader.setMeshoptDecoder(MeshoptDecoder);
}); 