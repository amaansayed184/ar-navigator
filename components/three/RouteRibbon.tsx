import { useFrame } from '@react-three/fiber';
import { useMemo } from 'react';
import * as THREE from 'three';

import type { RouteGeometry } from '@/core/route/geometry';

import { buildStrip, stripToGeometry } from './strip';

/**
 * The guiding track: a continuous ribbon with chevrons scrolling in the walking direction, the
 * walked part faded out, and the far part fading into the distance. Drawn on top of everything
 * (no depth test) so buildings never hide it.
 */
export function RouteRibbon({
  geometry,
  progress,
  color,
  halfWidth = 1.6,
  viewAhead = 250,
}: {
  geometry: RouteGeometry;
  progress: number;
  color: string;
  halfWidth?: number;
  viewAhead?: number;
}) {
  const geom = useMemo(
    () => stripToGeometry(buildStrip(geometry.points, halfWidth)),
    [geometry, halfWidth],
  );
  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        depthTest: false,
        side: THREE.DoubleSide,
        uniforms: {
          uColor: { value: new THREE.Color(color) },
          uDone: { value: new THREE.Color('#8b93a3') },
          uProgress: { value: 0 },
          uTime: { value: 0 },
          uHalfWidth: { value: halfWidth },
          uSpacing: { value: halfWidth * 2.6 },
          uViewAhead: { value: viewAhead },
        },
        vertexShader: /* glsl */ `
          attribute float aAlong;
          attribute float aAcross;
          varying float vAlong;
          varying float vAcross;
          void main() {
            vAlong = aAlong;
            vAcross = aAcross;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }`,
        fragmentShader: /* glsl */ `
          uniform vec3 uColor;
          uniform vec3 uDone;
          uniform float uProgress;
          uniform float uTime;
          uniform float uHalfWidth;
          uniform float uSpacing;
          uniform float uViewAhead;
          varying float vAlong;
          varying float vAcross;
          void main() {
            float a = abs(vAcross);
            // chevrons ">" pointing the way, scrolling forward
            float f = fract((vAlong + a * uHalfWidth * 0.9) / uSpacing - uTime * 0.6);
            float chevron = smoothstep(0.0, 0.06, f) * (1.0 - smoothstep(0.22, 0.3, f)) * step(a, 0.8);
            float edge = smoothstep(0.78, 0.95, a);
            // the walked part disappears: the track shrinks from behind as you move forward
            float done = 1.0 - smoothstep(uProgress - 1.5, uProgress + 0.5, vAlong);
            if (done > 0.99) discard;
            vec3 col = mix(uColor, vec3(1.0), chevron * 0.55 + edge * 0.35);
            col = mix(col, uDone, done * 0.5);
            float alpha = (0.72 + 0.2 * chevron + 0.08 * edge) * (1.0 - done);
            alpha *= 1.0 - smoothstep(uProgress + uViewAhead * 0.7, uProgress + uViewAhead, vAlong);
            gl_FragColor = vec4(col, alpha);
            #include <colorspace_fragment>
          }`,
      }),
    [color, halfWidth, viewAhead],
  );

  useFrame((state) => {
    material.uniforms.uTime!.value = state.clock.elapsedTime;
    material.uniforms.uProgress!.value = progress;
  });

  return <mesh geometry={geom} material={material} position={[0, 0.05, 0]} renderOrder={5} />;
}
