import { plantLOD } from "./plant-lod.js";
import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
const tau = Math.PI * 2,
  v = (x, y, z) => new T.Vector3(x, y, z);
let seed = 9735;
export function rand(a = 0, b = 1) {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
  return a + ((b - a) * seed) / 4294967296;
}
const matrix = (p, s, r) =>
  new T.Matrix4().compose(p, new T.Quaternion().setFromEuler(r), s);
const rot = (x = 0, y = 0, z = 0) => new T.Euler(x, y, z);
function painted(g, color, m) {
  let b = g.index ? g.toNonIndexed() : g.clone();
  b.deleteAttribute("uv");
  b.applyMatrix4(m);
  const c = new T.Color(color),
    a = new Float32Array(b.attributes.position.count * 3);
  for (let i = 0; i < a.length; i += 3) c.toArray(a, i);
  b.setAttribute("color", new T.BufferAttribute(a, 3));
  return b;
}
const unit = new T.SphereGeometry(1, 9, 7),
  cube = new T.BoxGeometry(),
  log = new T.CylinderGeometry(1, 1, 1, 8);
function asset(build) {
  const parts = [],
    add = (g, c, p, s, r = rot()) => parts.push(painted(g, c, matrix(p, s, r)));
  const rod = (a, b, r, c) => {
    const d = b.clone().sub(a),
      q = new T.Quaternion().setFromUnitVectors(
        v(0, 1, 0),
        d.clone().normalize(),
      );
    add(
      log,
      c,
      a.clone().lerp(b, 0.5),
      v(r, d.length(), r),
      new T.Euler().setFromQuaternion(q),
    );
  };
  build(add, rod);
  const result = mergeGeometries(parts);
  parts.forEach((p) => p.dispose());
  return result;
}
const leaf = new T.SphereGeometry(1, 5, 3);
function rosePetal() {
  const verts = [];
  const point = (u, vv) => {
    let a = u * 1.6;
    return [
      Math.sin(a) * (0.036 + 0.078 * vv),
      vv * 0.142 - 0.038 * u * u * vv,
      0.047 * Math.cos(a) + 0.048 * vv * vv + 0.013 * Math.cos(u * 5) * vv,
    ];
  };
  for (let row = 0; row < 3; row++)
    for (let k = 0; k < 7; k++) {
      const u = (k * 2) / 7 - 1,
        b = u + 2 / 7,
        l = row / 3,
        h = (row + 1) / 3;
      verts.push(
        ...point(u, l),
        ...point(b, l),
        ...point(b, h),
        ...point(u, l),
        ...point(b, h),
        ...point(u, h),
      );
    }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(verts, 3));
  g.computeVertexNormals();
  return g;
}
const petal = rosePetal();
function flower(kind, color) {
  return asset((add, rod) => {
    const h = kind === "lavender" ? 0.74 : 0.53,
      tip = v(0.05, h, 0);
    rod(v(0, 0, 0), tip, 0.012, "#527345");
    for (let i = 0; i < 5; i++) {
      let a = i * 2.4;
      add(
        leaf,
        i % 2 ? "#56824e" : "#779756",
        v(0.085 * Math.cos(a), 0.12 + i * 0.068, 0.085 * Math.sin(a)),
        v(0.037, 0.135, 0.061),
        rot(0.45, a, 0.82),
      );
    }
    if (kind === "rose") {
      for (let ring = 0; ring < 3; ring++) {
        const count = 7 - ring * 2,
          r = 0.095 - ring * 0.031;
        for (let j = 0; j < count; j++) {
          let a = (j * tau) / count + ring * 0.7;
          add(
            petal,
            new T.Color(color).offsetHSL(0, 0, 0.045 - ring * 0.033),
            v(
              0.05 + r * 0.55 * Math.sin(a),
              h + ring * 0.021,
              r * 0.55 * Math.cos(a),
            ),
            v(1 - ring * 0.16, 1 - ring * 0.13, 1 - ring * 0.21),
            rot(0.15, a, 0),
          );
        }
      }
    } else if (kind === "lavender") {
      for (let j = 0; j < 15; j++) {
        let a = j * 2.4;
        add(
          leaf,
          j % 3 ? color : "#b396d0",
          v(
            0.05 + 0.028 * Math.sin(a),
            h - 0.19 + j * 0.019,
            0.028 * Math.cos(a),
          ),
          v(0.027, 0.044, 0.032),
          rot(0.4, a, 0.3),
        );
      }
    } else if (kind === "bells") {
      for (let j = 0; j < 4; j++) {
        let y = h - 0.21 + j * 0.068,
          x = 0.09 + j * 0.017;
        rod(v(0.04, y, 0), v(x, y + 0.035, 0), 0.008, "#759052");
        add(
          new T.CylinderGeometry(0.019, 0.051, 0.068, 8, 1, true),
          "#f5eedb",
          v(x, y, 0),
          v(1, 1, 1),
          rot(0, 0, -0.17),
        );
      }
    } else {
      for (let j = 0; j < 8; j++) {
        let a = (j * tau) / 8;
        add(
          leaf,
          color,
          v(0.05 + 0.057 * Math.sin(a), h, 0.057 * Math.cos(a)),
          v(0.032, 0.021, 0.065),
          rot(0.08, a, 0),
        );
      }
      add(unit, "#e2af51", tip, v(0.033, 0.027, 0.033));
    }
  });
}
function pine() {
  return asset((add, rod) => {
    add(
      new T.CylinderGeometry(0.008, 0.105, 4.34, 7),
      "#685749",
      v(0, 2.17, 0),
      v(1, 1, 1),
    );
    for (let tier = 0; tier < 12; tier++) {
      let frac = tier / 12,
        y = 0.65 + 3.72 * frac,
        r = (1 - frac) * 1.14 + 0.075,
        verts = [];
      for (let j = 0; j < 14; j++) {
        let a = (j * tau) / 14 + tier * 0.89,
          R = r * rand(0.85, 1.07),
          root = v(0.04 * Math.sin(a), y + 0.38, 0.04 * Math.cos(a)),
          tip = v(R * Math.sin(a), y - rand(0.07, 0.25), R * Math.cos(a));
        for (let k = 0; k < 5; k++) {
          let t = k / 6,
            p = root.clone().lerp(tip, t),
            end = root.clone().lerp(tip, Math.min(1, t + 0.4)),
            w = (1 - t) * R * 0.26;
          for (const side of [-1, 1]) {
            let edge = p
              .clone()
              .add(
                v(
                  side * w * Math.cos(a),
                  -0.13 * (1 - t),
                  -side * w * Math.sin(a),
                ),
              );
            for (const q of [p, edge, end]) verts.push(q.x, q.y, q.z);
          }
        }
      }
      const g = new T.BufferGeometry();
      g.setAttribute("position", new T.Float32BufferAttribute(verts, 3));
      g.computeVertexNormals();
      add(
        g,
        ["#35594d", "#456459", "#597565"][tier % 3],
        v(0, 0, 0),
        v(1, 1, 1),
      );
    }
  });
} // Individual folded leaves form porous silhouettes and catch rim light on their central ribs.
function foliage(clusters, palette, count) {
  const positions = [],
    colors = [];
  for (const [center, radius] of clusters) {
    for (let i = 0; i < count; i++) {
      const a = rand(0, tau),
        h = rand(-1, 1),
        r = Math.cbrt(rand()) * radius,
        ring = Math.sqrt(1 - h * h);
      const p = center
        .clone()
        .add(v(Math.cos(a) * ring * r, h * r * 0.74, Math.sin(a) * ring * r));
      const yaw = rand(0, tau),
        size = rand(0.086, 0.179) * Math.min(1, radius + 0.22);
      const dir = v(
          Math.sin(yaw) * size,
          rand(-0.8, 0.8) * size,
          Math.cos(yaw) * size,
        ),
        side = v(dir.z * 0.57, 0.015, -dir.x * 0.57);
      const tip = p.clone().addScaledVector(dir, 1.9),
        mid = p.clone().add(dir);
      mid.y += size * 0.19;
      const l = p.clone().add(dir).add(side),
        rgt = p.clone().add(dir).sub(side);
      const col = new T.Color(
        palette[Math.floor(rand(0, palette.length))],
      ).multiplyScalar(0.79 + (0.22 * (h + 1)) / 2);
      for (let point of [p, l, mid, l, tip, mid, p, mid, rgt, rgt, mid, tip]) {
        positions.push(point.x, point.y, point.z);
        colors.push(col.r, col.g, col.b);
      }
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
  g.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  g.computeVertexNormals();
  return g;
}
function tree() {
  const clusters = [];
  const limbs = asset((add, rod) => {
    rod(v(0, 0, 0), v(0.13, 2.65, 0), 0.14, "#655348");
    for (let j = 0; j < 26; j++) {
      let a = j * 2.4,
        r = rand(0.4, 1.69),
        p = v(r * Math.sin(a), rand(2.57, 4.41), r * Math.cos(a)),
        fork = p.clone().multiplyScalar(0.68);
      fork.y -= 0.1;
      rod(v(0.08, 1.39 + j * 0.031, 0), fork, 0.049, "#675449");
      rod(fork, p, 0.024, "#725c4b");
      clusters.push([p, rand(0.67, 0.96)]);
    }
  });
  return mergeGeometries([
    limbs,
    foliage(
      clusters,
      ["#526851", "#687e56", "#839061", "#9c9a6a", "#a39476", "#b79883"],
      105,
    ),
  ]);
}
function bush() {
  const clusters = [];
  for (let i = 0; i < 12; i++)
    clusters.push([
      v(rand(-0.48, 0.48), rand(0.23, 0.76), rand(-0.38, 0.38)),
      0.4,
    ]);
  return foliage(clusters, ["#435e45", "#526c49", "#738353", "#87925e"], 70);
}
function flagstone() {
  return asset((add) => {
    const path = new T.Shape();
    for (let i = 0; i < 8; i++) {
      let a = (i * tau) / 8,
        r = rand(0.82, 1);
      path[i ? "lineTo" : "moveTo"](Math.cos(a) * r, Math.sin(a) * r);
    }
    const g = new T.ExtrudeGeometry(path, {
      depth: 0.08,
      bevelThickness: 0.025,
      bevelSize: 0.05,
      bevelSegments: 1,
    });
    add(g, "#bca998", v(0, 0.018, 0), v(1, 1, 1), rot(-Math.PI / 2));
  });
}
export const pathX = (z) => 0.56 + Math.sin((z - 3) * 0.38) * 1.05;
export function garden(scene, low, renderer, elevation) {
  const lod = plantLOD(renderer, scene, low);
  const types = new Map(),
    wind = { value: 0 };
  let facadePlanting = false;
  function type(key, geo, sway = false) {
    const mat = new T.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.91,
      side: T.DoubleSide,
    });
    if (sway)
      mat.onBeforeCompile = (s) => {
        s.uniforms.wind = wind;
        s.vertexShader =
          "uniform float wind;\n" +
          s.vertexShader.replace(
            "#include <begin_vertex>",
            "#include <begin_vertex>\n transformed.x += .026 * position.y*position.y*sin(wind+instanceMatrix[3].x*.8+instanceMatrix[3].z*.6);",
          );
      };
    types.set(key, { geo, mat, items: [], colors: [] });
  }
  function place(key, x, y, z, s = 1, yaw = 0, tint = 1) {
    if (!facadePlanting && ((x>-5.97 && x<6.37 && z> -5.82 && z<3.04) || (x>-3.58 && x<5 && z> -7.85 && z< -5.65) || (x>-5.95 && x<-.25 && z<4.60 && z>2.98))) return;
    if (y < .1 && (x-2.4)**2+(z-5.46)**2 < .47 && !key.startsWith("stone")) return;
    if ((key==="grass" || key==="shrub") && (x-12)**2+(z-8)**2<8.2) return;
    if (Math.abs(x)>11 || z>20 || z< -11) {
      const h=elevation(x,z);
      if(h< -1.2) return;
      y+=h+.012;
    }
    if (facadePlanting) {
      const name = "facade_" + key;
      if (!types.has(name))
        types.set(name, { ...types.get(key), items: [], colors: [] });
      key = name;
    }
    const t = types.get(key);
    t.items.push(
      matrix(v(x, y, z), Array.isArray(s) ? v(...s) : v(s, s, s), rot(0, yaw)),
    );
    t.colors.push(new T.Color(tint, tint, tint));
  }
  const flowers = ["#913849", "#bd6179", "#e49ca8", "#eed1ae"].map((c, i) => {
    type("rose" + i, flower("rose", c), true);
    return "rose" + i;
  });
  for (const [k, c] of [
    ["lavender", "#926ea9"],
    ["bells", "#f3e4ca"],
    ["daisy", "#f6e2c9"],
  ])
    type(k, flower(k, c), true);
  type("fir", pine());
  type("tree", tree());
  type("shrub", bush());
  type(
    "grass",
    asset((add) => {
      for (let j = 0; j < 12; j++) {
        const g = new T.BufferGeometry(),
          h = rand(0.12, 0.39),
          x = rand(-0.13, 0.13),
          z = rand(-0.13, 0.13);
        g.setAttribute(
          "position",
          new T.Float32BufferAttribute(
            [
              x,
              0,
              z,
              x + 0.026,
              0,
              z,
              x + 0.049,
              h * 0.68,
              z + 0.034,
              x,
              0,
              z,
              x + 0.049,
              h * 0.68,
              z + 0.034,
              x + 0.083,
              h,
              z + 0.052,
            ],
            3,
          ),
        );
        g.computeVertexNormals();
        add(
          g,
          ["#657448", "#899455", "#526a48"][j % 3],
          v(0, 0, 0),
          v(1, 1, 1),
          rot(0, j * 2.4),
        );
      }
    }),
    true,
  );
  for (let j = 0; j < 3400; j++) {
    let x = rand(-14, 14),
      z = rand(-6, 22);
    if (
      (Math.abs(x) < 4.68 && z < 4.7) ||
      (z > 3 && Math.abs(x - pathX(z)) < 1.04)
    )
      continue;
    place("grass", x, 0, z, rand(0.69, 1.26), rand(0, tau));
  }
  for (let j = 0; j < 4; j++) type("stone" + j, flagstone());
  for (let i = 0; i < 36; i++) {
    let z = 3.95 + i * 0.48;
    for (let k = -1; k <= 1; k++)
      place(
        "stone" + ((i + k + 5) % 4),
        pathX(z) + k * 0.64 + rand(-0.065, 0.065),
        0,
        z + rand(-0.06, 0.06),
        [rand(0.33, 0.4), 1, rand(0.25, 0.31)],
        rand(-0.25, 0.25),
        rand(0.77, 1.04),
      );
  }
  for (let i = 0; i < 420; i++) {
    let z = rand(4.2, 19),
      side = rand() < 0.5 ? -1 : 1,
      x = pathX(z) + side * rand(1.28, 5.6);
    if (x > 4 && z < 8) continue;
    let f = [...flowers, "lavender", "lavender", "bells", "daisy"][
        Math.floor(rand(0, 8))
      ],
      s = rand(0.67, 1.32);
    for (let k = 0; k < 4; k++)
      place(
        f,
        x + rand(-0.29, 0.29),
        0,
        z + rand(-0.32, 0.32),
        s * rand(0.76, 1.15),
        rand(0, tau),
        rand(0.78, 1.08),
      );
  }
  for (let i = 0; i < 100; i++) {
    let z = rand(-6, 18),
      x = rand() < 0.5 ? -rand(5, 11) : rand(6.9, 12);
    place("shrub", x, 0, z, rand(0.66, 1.7), rand(0, tau));
  }
  for (let i = 0; i < 46; i++) {
    let a = rand(0, tau),
      r = rand(19, 28);
    if (Math.sin(a) > 0.19) continue;
    place(
      "fir",
      r * Math.cos(a),
      -0.25,
      r * Math.sin(a),
      rand(.93, 1.75),
      a,
      rand(0.64, 1),
    );
  }
  for (const [x, z, s] of [
    [-9, 3, 1.76],
    [-7, -5, 1.53],
    [9, -4, 1.96],
    [14, 3, 1.48],
    [-10, 13, 1.51],
    [15, 13, 1.26],
    [-4, -10, 1.41],
  ])
    place("tree", x, 0, z, s, rand(0, tau));
  // Moon garden behind the house. Pale blooms surround a low sandstone birdbath.
  for (let i = 0; i < 84; i++) {
    let a = (i * tau) / 84,
      r = rand(1.6, 2.28);
    place(
      i % 3 ? "bells" : "rose3",
      Math.cos(a) * r,
      0,
      -11 + Math.sin(a) * r,
      rand(0.77, 1.25),
      a,
    );
  }
  for (let i = 0; i < 14; i++) {
    let a = (i * tau) / 14;
    place(
      "stone" + (i % 4),
      Math.cos(a) * 2.72,
      0,
      -11 + Math.sin(a) * 2.72,
      [0.49, 1, 0.33],
      -a,
    );
  }
  const decor = asset((add, rod) => {
    const beam = (x, y, z, w, h, d, c) => add(cube, c, v(x, y, z), v(w, h, d));
    const bowl = new T.LatheGeometry(
      [
        [0.19, 0],
        [0.3, 0.05],
        [0.21, 0.14],
        [0.13, 0.55],
        [0.27, 0.64],
        [0.46, 0.74],
        [0.68, 0.86],
        [0.7, 0.93],
        [0.61, 0.91],
        [0.25, 0.76],
        [0, 0.75],
      ].map(([x, y]) => new T.Vector2(x, y)),
      28,
    );
    add(bowl, "#bda99b", v(0, 0, -11), v(1, 1, 1));
    add(log, "#879ca2", v(0, 0.87, -11), v(0.54, 0.014, 0.54));
    facadePlanting = true;
    for (let i = 0; i < 38; i++) {
      let t = i / 37;
      place(
        flowers[i % 4],
        -4.49 + t * 0.89,
        5.41 + t * 0.71,
        4.52 - t * 0.12,
        0.43 + (i % 3) * 0.08,
        i * 0.9,
      );
    }
    facadePlanting = false;
    function arch(x, z, w, h) {
      for (const dz of [-0.33, 0.33]) {
        let last;
        for (let j = 0; j <= 26; j++) {
          let a = (j * Math.PI) / 26,
            p = v(x + Math.cos(a) * w, h + Math.sin(a) * w, z + dz);
          if (last) rod(last, p, 0.054, "#7e6954");
          if (j % 3 === 0) rod(p, v(p.x, p.y, z - dz), 0.038, "#93785f");
          last = p;
        }
        for (const side of [-1, 1])
          rod(
            v(x + side * w, 0, z + dz),
            v(x + side * w, h, z + dz),
            0.062,
            "#795d48",
          );
      }
      for (let j = 0; j < 104; j++) {
        let a = rand(0, Math.PI),
          f = flowers[Math.floor(rand(0, 4))];
        place(
          f,
          x + Math.cos(a) * w + rand(-0.12, 0.12),
          h + Math.sin(a) * w - 0.37,
          z + rand(-0.41, 0.41),
          rand(0.54, 0.94),
          rand(0, tau),
        );
      }
      for (const side of [-1, 1])
        for (let j = 0; j < 26; j++)
          place(
            flowers[j % 4],
            x + side * w + 0.12 * Math.sin(j * 0.48),
            (j * h) / 26,
            z + 0.3 * Math.cos(j * 0.45),
            0.68,
            j,
          );
    }
    arch(pathX(10.65), 10.65, 1.54, 1.59);
    // Climbing roses track both masonry piers and the west balcony.
    const vineStems = asset((add, rod) => {
      facadePlanting = true;
      for (let i = 0; i < 5; i++) {
        let x = [-4.38, -3.79, -1.17, -0.66, 4.27][i],
          z = i === 4 ? 3.16 : 4.54,
          last = v(x, 0, z);
        for (let j = 1; j < 28; j++) {
          let y = j * 0.153,
            p = v(
              x + 0.17 * Math.sin(j * 0.22 + i),
              y,
              z + 0.045 * Math.cos(j * 0.44),
            );
          rod(last, p, 0.021, "#535d3f");
          last = p;
          place(
            flowers[(j + i) % 4],
            p.x + rand(-0.14, 0.14),
            y - 0.24,
            p.z,
            0.62,
            rand(0, tau),
          );
        }
      }
    });
    const vines = new T.Mesh(
      vineStems,
      new T.MeshStandardMaterial({ vertexColors: true }),
    );
    vines.name = "facade_vines";
    scene.add(vines);
    facadePlanting = false;
    for (const x of [4.73, 6.44])
      for (const z of [5, 5.49]) beam(x, 0.31, z, 0.11, 0.62, 0.11, "#544a40");
    for (let j = 0; j < 4; j++)
      beam(5.59, 0.61, 4.98 + j * 0.16, 2.15, 0.1, 0.13, "#9a7356");
    for (const x of [4.76, 6.41])
      beam(x, 0.86, 4.92, 0.09, 0.91, 0.1, "#625141");
    for (let j = 0; j < 3; j++)
      beam(5.59, 0.89 + j * 0.19, 4.92, 2.15, 0.14, 0.08, "#986c51");
    add(log, "#876a53", v(6.88, 0.69, 5.74), v(0.42, 0.079, 0.42));
    rod(v(6.88, 0, 5.74), v(6.88, 0.68, 5.74), 0.08, "#6d5746");
    for (const side of [-1, 1])
      for (let j = 0; j < 12; j++) {
        let z = -5 + j * 1.9,
          x = side * 9;
        beam(x, 0.51, z, 0.16, 1.02, 0.16, "#897861");
        if (j < 11)
          for (const y of [0.43, 0.81])
            beam(x, y, z + 0.95, 0.082, 0.083, 1.9, "#988269");
      }
    for (const [x, z] of [
      [-.88, 5.04],
      [1.74, 3.8],
      [6.6, 4.4],
      [-3.4, 5.27],
    ]) {
      add(
        new T.CylinderGeometry(0.36, 0.24, 0.59, 12),
        "#ac7960",
        v(x, 0.3, z),
        v(1, 1, 1),
      );
      for (let j = 0; j < 12; j++)
        place(
          flowers[j % 4],
          x + rand(-0.22, 0.22),
          0.5,
          z + rand(-0.22, 0.22),
          0.8,
          j,
        );
    }
  });
  scene.add(
    new T.Mesh(
      decor,
      new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.89 }),
    ),
  );
  for (const [key, t] of types) {
    if (
      low &&
      !key.startsWith("facade_") &&
      (key === "grass" ||
        key === "shrub" ||
        flowers.includes(key) ||
        ["bells", "lavender", "daisy"].includes(key))
    ) {
      t.items = t.items.filter((_, i) => i % 3 !== 1);
      t.colors = t.colors.filter((_, i) => i % 3 !== 1);
    }
    const mesh = new T.InstancedMesh(t.geo, t.mat, t.items.length);
    mesh.name = key;
    t.items.forEach((m, i) => {
      mesh.setMatrixAt(i, m);
      mesh.setColorAt(i, t.colors[i]);
    });
    mesh.castShadow = ["fir", "tree", "shrub"].includes(key);
    mesh.receiveShadow = true;
    scene.add(mesh);
    if (
      key !== "grass" &&
      !key.startsWith("stone") &&
      !key.startsWith("facade_")
    )
      lod.add(key, t, mesh);
  }
  return {
    update(time, camera) {
      wind.value = time * 0.83;
      lod.update(camera);
    },
    dispose: lod.dispose,
  };
}
