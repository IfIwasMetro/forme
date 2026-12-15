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
    emissiveIntensity: 1.15,
    roughness: 0.22,
  });

  const pupilMaterial = new THREE.MeshStandardMaterial({
    color: "#173D2B",
    roughness: 0.85,
    metalness: 0,
    envMapIntensity: 0.25,
  });

  const pupils: THREE.Mesh[] = [];
  const eyeMeshes: THREE.Mesh[] = [];

  [-1, 1].forEach((side) => {
    const eye = new THREE.Mesh(
      new THREE.SphereGeometry(1, 32, 32),
      eyeMaterial
    );

    setAxis(eye.scale, horizontalAxis, eyeWidth);
    setAxis(eye.scale, verticalAxis, eyeHeight);
    setAxis(eye.scale, normalAxis, eyeDepth);

    const eyeX =
      center.getComponent(horizontalAxis) +
      side * width * 0.17;

    const eyeY =
      center.getComponent(verticalAxis) +
      verticalSign * height * 0.12;

    setAxis(eye.position, horizontalAxis, eyeX);
    setAxis(eye.position, verticalAxis, eyeY);

    eyeGroup.add(eye);
    eyeMeshes.push(eye);

    const pupil = new THREE.Mesh(
      new THREE.SphereGeometry(1, 24, 24),
      pupilMaterial
    );

    setAxis(
      pupil.scale,
      horizontalAxis,
      eyeWidth * 0.38
    );

    setAxis(
      pupil.scale,
      verticalAxis,
      eyeHeight * 0.48
    );

    setAxis(
      pupil.scale,
      normalAxis,
      eyeDepth * 0.5
    );

    setAxis(pupil.position, horizontalAxis, eyeX);
    setAxis(pupil.position, verticalAxis, eyeY);

    setAxis(
      pupil.position,
      normalAxis,
      facePosition + eyeDepth * 1.1
    );

    eyeGroup.add(pupil);
    pupils.push(pupil);
  });

  return {
    group: eyeGroup,
    pupils,
    eyeMeshes,
    horizontalAxis,
    verticalAxis,
    verticalSign,
    eyeWidth,
    eyeHeight,
  };
}

function MacBookModel({
  thinking,
}: {
  thinking: boolean;
}) {
  const { scene } = useGLTF("/models/macbook.glb");

  const groupRef = useRef<THREE.Group>(null);
  const eyeRef = useRef<THREE.Group>(null);

  const pupilsRef = useRef<THREE.Mesh[]>([]);
  const eyeMeshesRef = useRef<THREE.Mesh[]>([]);

  const blinkAxisRef = useRef(1);
  const horizontalAxisRef = useRef(0);
  const verticalAxisRef = useRef(1);
  const verticalSignRef = useRef(1);

  const pupilRestPositions = useRef<THREE.Vector3[]>([]);
  const eyeRestScales = useRef<THREE.Vector3[]>([]);

  const eyeWidthRef = useRef(0);
  const eyeHeightRef = useRef(0);

  const model = useMemo(() => {
    const clone = scene.clone(true);

    const display = clone.getObjectByName("Object_123");

    let eyeGroup: THREE.Group | null = null;

    let pupils: THREE.Mesh[] = [];
    let eyeMeshes: THREE.Mesh[] = [];

    let verticalAxis = 1;
    let horizontalAxis = 0;
    let verticalSign = 1;

    let eyeWidth = 0;
    let eyeHeight = 0;

    if (display instanceof THREE.Mesh) {
      display.material = new THREE.MeshStandardMaterial({
        color: "#030504",
        roughness: 0.3,
        metalness: 0.05,
      });

      display.geometry.computeBoundingBox();

      const bounds = display.geometry.boundingBox;

      if (bounds) {
        const size = bounds.getSize(new THREE.Vector3());

        const dimensions = [
          size.x,
          size.y,
          size.z,
        ];

        const normalAxis = dimensions.indexOf(
          Math.min(...dimensions)
        );

        const inPlaneAxes = [0, 1, 2].filter(
          (axis) => axis !== normalAxis
        );

        clone.updateMatrixWorld(true);

        const inverseRotation = display
          .getWorldQuaternion(new THREE.Quaternion())
          .invert();

        const localUp = new THREE.Vector3(0, 1, 0)
          .applyQuaternion(inverseRotation);

        verticalAxis =
          Math.abs(localUp.getComponent(inPlaneAxes[0])) >
          Math.abs(localUp.getComponent(inPlaneAxes[1]))
            ? inPlaneAxes[0]
            : inPlaneAxes[1];

        horizontalAxis = inPlaneAxes.find(
          (axis) => axis !== verticalAxis
        )!;

        verticalSign =
          Math.sign(localUp.getComponent(verticalAxis)) || 1;

        const result = createEyes(
          bounds,
          normalAxis,
          horizontalAxis,
          verticalAxis,
          verticalSign
        );

        eyeGroup = result.group;
        pupils = result.pupils;
        eyeMeshes = result.eyeMeshes;

        eyeWidth = result.eyeWidth;
        eyeHeight = result.eyeHeight;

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
      pupils,
      eyeMeshes,
      horizontalAxis,
      verticalAxis,
      verticalSign,
      eyeWidth,
      eyeHeight,
    };
  }, [scene]);

  useLayoutEffect(() => {
    eyeRef.current = model.eyeGroup;

    pupilsRef.current = model.pupils;
    eyeMeshesRef.current = model.eyeMeshes;

    blinkAxisRef.current = model.verticalAxis;

    horizontalAxisRef.current = model.horizontalAxis;
    verticalAxisRef.current = model.verticalAxis;
    verticalSignRef.current = model.verticalSign;

    eyeWidthRef.current = model.eyeWidth;
    eyeHeightRef.current = model.eyeHeight;

    pupilRestPositions.current = model.pupils.map(
      (pupil) => pupil.position.clone()
    );

    eyeRestScales.current = model.eyeMeshes.map(
      (eye) => eye.scale.clone()
    );

    return () => {
      eyeRef.current = null;
      pupilsRef.current = [];
      eyeMeshesRef.current = [];

      pupilRestPositions.current = [];
      eyeRestScales.current = [];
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
    const pupils = pupilsRef.current;
    const eyeMeshes = eyeMeshesRef.current;

    if (!eyes || pupils.length === 0) return;

    const time = state.clock.elapsedTime;

    // 1. BLINKING

    const blinkCycle = time % 5.2;

    const blink =
      blinkCycle > 0.12 && blinkCycle < 0.27
        ? Math.sin(
            ((blinkCycle - 0.12) / 0.15) * Math.PI
          )
        : 0;

    setAxis(
      eyes.scale,
      blinkAxisRef.current,
      1 - blink * 0.92
    );

    // 2. CURIOSITY

    const pointerDistance = Math.sqrt(
      state.pointer.x * state.pointer.x +
      state.pointer.y * state.pointer.y
    );

    const curiosity = THREE.MathUtils.smoothstep(
      pointerDistance,
      0.85,
      0.15
    );

    const curiosityAmount = 0.12 * curiosity;

    eyeMeshes.forEach((eye, index) => {
      const restScale = eyeRestScales.current[index];

      if (!restScale) return;

      const targetScale = restScale.clone();

      setAxis(
        targetScale,
        verticalAxisRef.current,
        restScale.getComponent(verticalAxisRef.current) *
          (1 + curiosityAmount)
      );

      setAxis(
        targetScale,
        horizontalAxisRef.current,
        restScale.getComponent(horizontalAxisRef.current) *
          (1 + curiosityAmount * 0.25)
      );

      eye.scale.lerp(
        targetScale,
        1 - Math.exp(-delta * 4)
      );
    });

    // 3. PUPIL MOVEMENT

    const eyeWidth = eyeWidthRef.current;
    const eyeHeight = eyeHeightRef.current;

    const pupilHorizontalRadius = eyeWidth * 0.38;
    const pupilVerticalRadius = eyeHeight * 0.48;

    const horizontalTravel =
      Math.max(0, eyeWidth - pupilHorizontalRadius) * 0.35;

    const verticalTravel =
      Math.max(0, eyeHeight - pupilVerticalRadius) * 0.30;

    const gazeX = state.pointer.x * horizontalTravel;

    const pointerGazeY =
      state.pointer.y * verticalTravel;

    // 4. THINKING EXPRESSION
    // A gentle upward gaze held for as long as thinking is active.

    const thinkingOffset = thinking
      ? verticalSignRef.current * verticalTravel * 0.35
      : 0;

    const combinedGazeY = THREE.MathUtils.clamp(
      pointerGazeY + thinkingOffset,
      -verticalTravel,
      verticalTravel
    );

    pupils.forEach((pupil, index) => {
      const rest = pupilRestPositions.current[index];

      if (!rest) return;

      const target = rest.clone();

      setAxis(
        target,
        horizontalAxisRef.current,
        rest.getComponent(horizontalAxisRef.current) + gazeX
      );

      setAxis(
        target,
        verticalAxisRef.current,
        rest.getComponent(verticalAxisRef.current) +
          combinedGazeY
      );

      pupil.position.lerp(
        target,
        1 - Math.exp(-delta * 5)
      );
    });

    // 5. SUBTLE EYE RESPONSE

    eyes.rotation.x = THREE.MathUtils.damp(
      eyes.rotation.x,
      state.pointer.y * 0.025,
      4,
      delta
    );

    eyes.rotation.y = THREE.MathUtils.damp(
      eyes.rotation.y,
      state.pointer.x * 0.025,
      4,
      delta
    );
  });

  return (
    <group ref={groupRef}>
      <Center>
        <primitive object={model.object} />
      </Center>
    </group>
  );
}

function Scene({
  thinking,
}: {
  thinking: boolean;
}) {
  return (
    <Canvas
      camera={{ position: [0, 0, 5], fov: 40 }}
      dpr={[1, 2]}
      gl={{
        antialias: true,
        alpha: false,
      }}
    >
      <color
        attach="background"
        args={["#D2DED0"]}
      />

      <Suspense fallback={null}>
        <ambientLight intensity={1.5} />

        <directionalLight
          position={[5, 5, 5]}
          intensity={2}
        />

        <Environment preset="studio" />

        <MacBookModel thinking={thinking} />
      </Suspense>
    </Canvas>
  );
}

export default function MacBookScene({
  thinking = false,
}: {
  thinking?: boolean;
}) {
  return (
    <div className="h-full w-full">
      <Scene thinking={thinking} />
    </div>
  );
}

useGLTF.preload("/models/macbook.glb");