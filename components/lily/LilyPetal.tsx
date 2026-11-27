"use client";

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo } from "react";
import * as THREE from "three";

import { createPetalDepthMaterial, createPetalMaterial, createPetalUniforms, type PetalUniforms } from "./petalShader";

type Props = {
  texture: THREE.Texture;
  /** Uniform tiến độ dùng chung — GSAP tween `.value` của chính object này. */
  progress: THREE.IUniform<number>;
  angle: number;
  length?: number;
  halfWidth?: number;
  layerOffset?: number;
  outer?: boolean;
  rigid?: boolean;
  wind?: number;
  renderOrder?: number;
};

/**
 * Một lớp PNG của hoa: PlaneGeometry(4, 4, 48, 48) + ShaderMaterial uốn đỉnh.
 * Vẽ hai mesh dùng chung geometry/uniform: pass depth (renderOrder âm) rồi pass màu.
 */
export function LilyPetal({
  texture,
  progress,
  angle,
  length = 1.8,
  halfWidth = 0.5,
  layerOffset = 0,
  outer = false,
  rigid = false,
  wind = 1,
  renderOrder = 1,
}: Props) {
  const geometry = useMemo(() => new THREE.PlaneGeometry(4, 4, 48, 48), []);
  const uniforms: PetalUniforms = useMemo(
    () =>
      createPetalUniforms({
        uMap: texture,
        uProgress: progress,
        uAngle: angle,
        uLength: length,
        uHalfWidth: halfWidth,
        uLayerOffset: layerOffset,
        uOuter: outer ? 1 : 0,
        uRigid: rigid ? 1 : 0,
        uWind: wind,
      }),
    [texture, progress, angle, length, halfWidth, layerOffset, outer, rigid, wind],
  );
  const [colorMat, depthMat] = useMemo(
    () => [createPetalMaterial(uniforms), createPetalDepthMaterial(uniforms)],
    [uniforms],
  );

  useEffect(
    () => () => {
      colorMat.dispose();
      depthMat.dispose();
    },
    [colorMat, depthMat],
  );
  useEffect(() => () => geometry.dispose(), [geometry]);

  useFrame(({ clock }) => {
    uniforms.uTime.value = clock.elapsedTime;
  });

  return (
    <>
      <mesh geometry={geometry} material={depthMat} renderOrder={-10} frustumCulled={false} />
      <mesh geometry={geometry} material={colorMat} renderOrder={renderOrder} frustumCulled={false} />
    </>
  );
}
