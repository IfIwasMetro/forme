"use client";

import {
  Suspense,
  useLayoutEffect,
  useMemo,
  useRef,
} from "react";

import { Canvas, useFrame } from "@react-three/fiber";
import {
  Center,
  Environment,
  useGLTF,
} from "@react-three/drei";

import * as THREE from "three";

function setAxis(
  vector: THREE.Vector3,
  axis: number,
  value: number
) {
  if (axis === 0) vector.x = value;
  if (axis === 1) vector.y = value;
  if (axis === 2) vector.z = value;
}

function createEyes(
  bounds: THREE.Box3,
  normalAxis: number,
  horizontalAxis: number,
  verticalAxis: number,
  verticalSign: number
) {
  const size = bounds.getSize(new THREE.Vector3());
  const center = bounds.getCenter(new THREE.Vector3());

  const width = size.getComponent(horizontalAxis);
  const height = size.getComponent(verticalAxis);

  const eyeGroup = new THREE.Group();

  const eyeWidth = width * 0.055;
  const eyeHeight = height * 0.105;
  const eyeDepth = width * 0.025;

  const facePosition = bounds.max.getComponent(normalAxis);

  setAxis(
    eyeGroup.position,
    normalAxis,
    facePosition + eyeDepth * 0.5
  );

  const eyeMaterial = new THREE.MeshStandardMaterial({
    color: "#D9FFE9",
    emissive: "#9AFFC2",
    emissiveIntensity: 1.8,
    roughness: 0.22,
  });

  [-1, 1].forEach((side) => {
    const eye = new THREE.Mesh(
      new THREE.SphereGeometry(1, 32, 32),
      eyeMaterial
    );

    setAxis(eye.scale, horizontalAxis, eyeWidth);
    setAxis(eye.scale, verticalAxis, eyeHeight);
    setAxis(eye.scale, normalAxis, eyeDepth);

    setAxis(
      eye.position,
      horizontalAxis,
      center.getComponent(horizontalAxis) +
        side * width * 0.17
    );

    setAxis(
      eye.position,
      verticalAxis,
      center.getComponent(verticalAxis) +
        verticalSign * height * 0.12
    );

    eyeGroup.add(eye);
  });

  return eyeGroup;
}

function MacBookModel() {
  const { scene } = useGLTF("/models/macbook.glb");

  const groupRef = useRef<THREE.Group>(null);
  const eyeRef = useRef<THREE.Group>(null);
  const blinkAxisRef = useRef(1);

  const model = useMemo(() => {
    const clone = scene.clone(true);

    const display = clone.getObjectByName("Object_123");

    let eyeGroup: THREE.Group | null = null;
    let verticalAxis = 1;

    if (display instanceof THREE.Mesh) {
      display.material = new THREE.MeshStandardMaterial({
        color: "#030504",
        roughness: 0.3,
        metalness: 0.05,
      });

      display.geometry.computeBoundingBox();

      const bounds = display.geometry.boundingBox;

      if (bounds) {
        clone.updateMatrixWorld(true);

        const size = bounds.getSize(new THREE.Vector3());

        const dimensions = [size.x, size.y, size.z];

        const normalAxis = dimensions.indexOf(
          Math.min(...dimensions)
        );

        const inPlaneAxes = [0, 1, 2].filter(
          (axis) => axis !== normalAxis
        );

        // Convert world-up into the display's local orientation.
        const worldUp = new THREE.Vector3(0, 1, 0);

        const inverseRotation = display
          .getWorldQuaternion(new THREE.Quaternion())
          .invert();

        const localUp = worldUp
          .clone()
          .applyQuaternion(inverseRotation);

        // Find the screen axis most aligned with vertical.
        verticalAxis =
          Math.abs(localUp.getComponent(inPlaneAxes[0])) >
          Math.abs(localUp.getComponent(inPlaneAxes[1]))
            ? inPlaneAxes[0]
            : inPlaneAxes[1];

        const horizontalAxis = inPlaneAxes.find(
          (axis) => axis !== verticalAxis
        )!;

        const verticalSign =
          Math.sign(localUp.getComponent(verticalAxis)) || 1;

        eyeGroup = createEyes(
          bounds,
          normalAxis,
          horizontalAxis,
          verticalAxis,
          verticalSign
        );

        // Attach eyes directly to the screen.
        display.add(eyeGroup);
      }
    }

    const box = new THREE.Box3().setFromObject(clone);
    const modelSize = box.getSize(new THREE.Vector3());

    const maxDimension = Math.max(
      modelSize.x,
      modelSize.y,
      modelSize.z
    );

    if (maxDimension > 0) {
      clone.scale.setScalar(3.2 / maxDimension);
    }

    return {
      object: clone,
      eyeGroup,
      verticalAxis,
    };
  }, [scene]);

  // Assign refs after React has committed the model.
  useLayoutEffect(() => {
    eyeRef.current = model.eyeGroup;
    blinkAxisRef.current = model.verticalAxis;

    return () => {
      eyeRef.current = null;
    };
  }, [model]);

  useFrame((state, delta) => {
    const group = groupRef.current;

    if (group) {
      group.rotation.x = THREE.MathUtils.damp(
        group.rotation.x,
        -0.08 + state.pointer.y * 0.04,
        3,
        delta
      );

      group.rotation.y = THREE.MathUtils.damp(
        group.rotation.y,
        state.pointer.x * 0.12,
        3,
        delta
      );

      group.position.y =
        Math.sin(state.clock.elapsedTime * 0.7) * 0.035;
    }

    const eyes = eyeRef.current;

    if (eyes) {
      const cycle = state.clock.elapsedTime % 5.2;

      const blink =
        cycle > 0.12 && cycle < 0.27
          ? Math.sin(
              ((cycle - 0.12) / 0.15) * Math.PI
            )
          : 0;

      setAxis(
        eyes.scale,
        blinkAxisRef.current,
        1 - blink * 0.92
      );

      eyes.rotation.x = state.pointer.y * 0.035;
      eyes.rotation.y = state.pointer.x * 0.035;
    }
  });

  return (
    <group ref={groupRef}>
      <Center>
        <primitive object={model.object} />
      </Center>
    </group>
  );
}

function Scene() {
  return (
    <Canvas
      camera={{ position: [0, 0, 5], fov: 40 }}
      dpr={[1, 2]}
      gl={{ antialias: true, alpha: false }}
    >
      <color attach="background" args={["#D2DED0"]} />

      <Suspense fallback={null}>
        <ambientLight intensity={1.5} />

        <directionalLight
          position={[5, 5, 5]}
          intensity={2}
        />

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

useGLTF.preload("/models/macbook.glb");