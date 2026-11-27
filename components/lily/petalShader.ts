import * as THREE from "three";

/**
 * Shader cánh hoa ly: uốn một PlaneGeometry(4, 4, 48, 48) từ nụ khép (uProgress = 0)
 * tới cánh nở phẳng đúng như PNG gốc (uProgress = 1).
 *
 * Quy ước asset: PNG 1024², tâm bông hoa ở UV (0.5, 0.5) → toạ độ (0, 0) của plane.
 * Mỗi PNG chỉ chứa một cánh ở tư thế nở, nên ghép đủ các lớp ở uProgress = 1 là ra
 * đúng ảnh gốc.
 *
 * Texture được upload dạng premultiplied (sRGB thô, không giải mã) và blend
 * ONE / ONE_MINUS_SRC_ALPHA, nên viền PNG lọc mipmap không bị quầng đen.
 */

export type PetalUniforms = {
  uMap: THREE.IUniform<THREE.Texture | null>;
  uProgress: THREE.IUniform<number>;
  uAngle: THREE.IUniform<number>;
  uLayerOffset: THREE.IUniform<number>;
  uTime: THREE.IUniform<number>;
  /** Chiều dài cánh (đơn vị world, plane rộng 4). */
  uLength: THREE.IUniform<number>;
  /** Nửa bề ngang cánh (đơn vị world). */
  uHalfWidth: THREE.IUniform<number>;
  /** Độ cao nụ khi khép = bendStrength. */
  uBend: THREE.IUniform<number>;
  /** 1 = cánh vòng ngoài (có tint xanh ở mép). */
  uOuter: THREE.IUniform<number>;
  /** 1 = bộ phận cứng (nhị, nhuỵ, cuống): không uốn, chỉ đung đưa nhẹ. */
  uRigid: THREE.IUniform<number>;
  /** Biên độ gió, 0 khi prefers-reduced-motion. */
  uWind: THREE.IUniform<number>;
  uOpacity: THREE.IUniform<number>;
  /** 1 = pass chỉ ghi depth (alpha-test 0.5). */
  uDepthOnly: THREE.IUniform<number>;
};

export function createPetalUniforms(init: Partial<Record<keyof PetalUniforms, unknown>> = {}): PetalUniforms {
  const u: PetalUniforms = {
    uMap: { value: null },
    uProgress: { value: 0 },
    uAngle: { value: 0 },
    uLayerOffset: { value: 0 },
    uTime: { value: 0 },
    uLength: { value: 1.8 },
    uHalfWidth: { value: 0.5 },
    uBend: { value: 1.9 },
    uOuter: { value: 0 },
    uRigid: { value: 0 },
    uWind: { value: 1 },
    uOpacity: { value: 1 },
    uDepthOnly: { value: 0 },
  };
  for (const [k, v] of Object.entries(init)) {
    if (v && typeof v === "object" && "value" in (v as object)) {
      (u as Record<string, unknown>)[k] = v; // dùng chung uniform (GSAP tween trực tiếp)
    } else if (v !== undefined) {
      (u as Record<string, THREE.IUniform>)[k].value = v;
    }
  }
  return u;
}

export const petalVertexShader = /* glsl */ `
uniform float uProgress;
uniform float uAngle;
uniform float uLayerOffset;
uniform float uTime;
uniform float uLength;
uniform float uHalfWidth;
uniform float uBend;
uniform float uRigid;
uniform float uWind;

varying vec2 vUv;
varying float vAlong;
varying float vAcrossN;
varying float vClosed;
varying vec3 vNormalV;

const float PI = 3.14159265;

vec3 deform(vec2 p) {
  vec2 dir = vec2(cos(uAngle), sin(uAngle));
  vec2 perp = vec2(-dir.y, dir.x);
  float along = dot(p, dir);
  float across = dot(p, perp);
  float a = clamp(along / uLength, 0.0, 1.2);

  // Gốc cánh mở trước, đầu cánh mở sau → cánh "duỗi" ra tự nhiên.
  float local = clamp(uProgress * 1.35 - a * 0.35, 0.0, 1.0);
  float open = local * local * (3.0 - 2.0 * local);
  float closed = 1.0 - open;

  // --- Tư thế nở: phẳng như PNG, võng ngược nhẹ + gió ở mép cánh ---
  vec3 openPos = vec3(p, uLayerOffset);
  float edge = smoothstep(0.35, 1.0, a);
  openPos.z -= 0.10 * a * a;
  openPos.z += uWind * edge * 0.035 * sin(uTime * 1.4 + a * 4.0 + uAngle * 2.0);
  openPos.z += uWind * 0.02 * sin(uTime * 2.1 + across * 6.0) * abs(across) / uHalfWidth * edge;

  // --- Tư thế nụ: cánh dựng theo trục Z, ôm thành giọt nước nhọn ---
  // Bán kính quanh trục: phình ở 1/3 dưới rồi thon nhọn về đầu.
  float radius = 0.42 * pow(sin(PI * min(a, 1.0)), 0.85) * (1.0 - 0.35 * a);
  radius *= 1.0 - uLayerOffset * 3.0;                  // cánh trong nằm lọt trong cánh ngoài
  float z = uBend * pow(min(a, 1.0), 1.6) * 0.55 + uBend * a * 0.45;
  // Thu hẹp chiều ngang & quấn quanh trục → lòng máng khum.
  float across01 = across / uHalfWidth;
  float wrap = (PI / 3.0) * 1.18 * across01;          // 3 cánh/vòng, chồng mí 18%
  wrap += 0.35 * smoothstep(0.7, 1.0, a);              // xoắn nhẹ đầu cánh
  float cup = 1.0 - 0.12 * across01 * across01;        // mép cánh cụp vào
  float ang = uAngle + wrap;
  vec3 budPos = vec3(cos(ang), sin(ang), 0.0) * radius * cup;
  budPos.z = z;

  vec3 pos = mix(openPos, budPos, closed);
  // Phần trong suốt sau tâm (along < 0) co về tâm khi khép.
  pos.xy *= mix(1.0, 0.2, closed * step(along, 0.0));
  return mix(pos, vec3(p, uLayerOffset + uWind * 0.01 * sin(uTime * 1.2 + p.x)), uRigid);
}

void main() {
  vUv = uv;
  vec2 p = position.xy;
  vec3 pos = deform(p);
  // Pháp tuyến bằng sai phân hữu hạn để đổ bóng mềm theo độ khum.
  float e = 0.02;
  vec3 dx = deform(p + vec2(e, 0.0)) - pos;
  vec3 dy = deform(p + vec2(0.0, e)) - pos;
  vNormalV = normalize(normalMatrix * normalize(cross(dx, dy)));

  vec2 dir = vec2(cos(uAngle), sin(uAngle));
  vAlong = clamp(dot(p, dir) / uLength, 0.0, 1.0);
  vAcrossN = dot(p, vec2(-dir.y, dir.x)) / uHalfWidth;
  float local = clamp(uProgress * 1.35 - vAlong * 0.35, 0.0, 1.0);
  vClosed = (1.0 - local * local * (3.0 - 2.0 * local)) * (1.0 - uRigid);

  gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
}
`;

export const petalFragmentShader = /* glsl */ `
uniform sampler2D uMap;
uniform float uProgress;
uniform float uOuter;
uniform float uRigid;
uniform float uOpacity;
uniform float uDepthOnly;

varying vec2 vUv;
varying float vAlong;
varying float vAcrossN;
varying float vClosed;
varying vec3 vNormalV;

void main() {
  vec4 tex = texture2D(uMap, vUv);           // premultiplied, sRGB thô
  float a = tex.a * uOpacity;
  if (uDepthOnly > 0.5) {
    if (a < 0.5) discard;
    gl_FragColor = vec4(0.0);
    return;
  }
  if (a < 0.002) discard;
  vec3 rgb = tex.rgb / max(tex.a, 1e-4);     // về straight alpha để tô màu

  // Tint xanh non cho nụ: mặt sau + mép ngoài cánh vòng ngoài, tắt dần khi nở.
  float budness = 1.0 - smoothstep(0.0, 0.5, uProgress);
  float edge = smoothstep(0.45, 1.0, vAlong) * 0.55 + smoothstep(0.6, 1.0, abs(vAcrossN)) * 0.35;
  float tint = gl_FrontFacing ? uOuter * edge * 0.6 : 0.85;
  tint *= budness * (1.0 - uRigid);
  rgb = mix(rgb, rgb * 0.35 + vec3(0.65, 0.78, 0.52) * 0.65, tint);

  // Ánh sáng dịu từ trên-trái + tối nhẹ ở lòng nụ.
  vec3 n = normalize(gl_FrontFacing ? vNormalV : -vNormalV);
  float diff = max(dot(n, normalize(vec3(-0.35, 0.55, 0.75))), 0.0);
  float light = mix(1.0, 0.72 + 0.4 * diff, max(vClosed, 0.25 * (1.0 - uRigid)));
  float ao = mix(1.0, 0.78 + 0.22 * vAlong, vClosed);
  rgb *= light * ao;

  gl_FragColor = vec4(rgb * a, a);           // premultiplied output
}
`;

/** Material màu: transparent, DoubleSide, depthWrite false, blend premultiplied. */
export function createPetalMaterial(uniforms: PetalUniforms) {
  return new THREE.ShaderMaterial({
    uniforms: { ...uniforms, uDepthOnly: { value: 0 } },
    vertexShader: petalVertexShader,
    fragmentShader: petalFragmentShader,
    transparent: true,
    premultipliedAlpha: true,
    blending: THREE.NormalBlending,
    side: THREE.DoubleSide,
    depthWrite: false,
    depthFunc: THREE.LessEqualDepth,
  });
}

/**
 * Pass depth-only (alpha-test 0.5) vẽ trước mọi cánh: cho phép che khuất đúng
 * giữa cánh trong/ngoài khi nụ khép lẫn khi nở, dù material màu không ghi depth.
 */
export function createPetalDepthMaterial(uniforms: PetalUniforms) {
  return new THREE.ShaderMaterial({
    uniforms: { ...uniforms, uDepthOnly: { value: 1 } },
    vertexShader: petalVertexShader,
    fragmentShader: petalFragmentShader,
    side: THREE.DoubleSide,
    colorWrite: false,
    depthWrite: true,
  });
}
