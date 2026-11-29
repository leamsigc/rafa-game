import * as THREE from "three";

/**
 * Buildable playground furniture. These models are shown full-size in the
 * park playground, on display inside the city Shop, and as the rotating
 * preview in the purchase card — always the very same 3D group.
 */

export type PlaygroundItemId = "swing" | "slide";

export interface PlaygroundItemDef {
  id: PlaygroundItemId;
  name: string;
  icon: string;
  price: number;
  blurb: string;
}

export const PLAYGROUND_ITEMS: PlaygroundItemDef[] = [
  {
    id: "swing",
    name: "Swing",
    icon: "🪑",
    price: 120,
    blurb: "A sturdy wooden swing set with two seats. Happy-approved for zoomie breaks.",
  },
  {
    id: "slide",
    name: "Slide",
    icon: "🛝",
    price: 140,
    blurb: "A slippery little doggy slide with a ladder and safety rails. Wheee!",
  },
];

export function getPlaygroundItem(id: string): PlaygroundItemDef | undefined {
  return PLAYGROUND_ITEMS.find((it) => it.id === id);
}

const wood = () => new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.72 });
const darkWood = () => new THREE.MeshStandardMaterial({ color: 0x7c2d12, roughness: 0.7 });
const metal = () => new THREE.MeshStandardMaterial({ color: 0x9ca3af, metalness: 0.8, roughness: 0.32 });

/** Wooden A-frame swing set with two hanging seats. */
export function createSwingModel(): THREE.Group {
  const g = new THREE.Group();
  const frame = wood();
  const rim = darkWood();

  // Two A-frame ends (left / right), each made of two splayed legs.
  [-1.7, 1.7].forEach((x) => {
    [-0.62, 0.62].forEach((z) => {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.09, 2.5, 10), frame);
      leg.position.set(x, 1.22, z / 2);
      leg.rotation.x = z > 0 ? -0.22 : 0.22;
      leg.castShadow = true;
      g.add(leg);
    });
    // Cross brace on the A-frame
    const brace = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.09, 1.1), rim);
    brace.position.set(x, 1.34, 0);
    g.add(brace);
  });

  // Top beam
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 4.0, 12), frame);
  beam.rotation.z = Math.PI / 2;
  beam.position.y = 2.42;
  beam.castShadow = true;
  g.add(beam);
  // Little rounded caps
  [-2.02, 2.02].forEach((x) => {
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 10), rim);
    cap.position.set(x, 2.42, 0);
    g.add(cap);
  });

  // Two swings (chains + seat), each slightly different colour.
  const seatColors = [0xef4444, 0xfacc15];
  [-0.78, 0.78].forEach((x, idx) => {
    const swing = new THREE.Group();
    // Pivot from the top beam so the idle sway looks like a real swing.
    swing.position.set(x, 2.42, 0);
    const chainMat = metal();
    [-0.3, 0.3].forEach((cz) => {
      const chain = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 1.75, 6), chainMat);
      chain.position.set(cz, -0.96, 0);
      swing.add(chain);
    });
    const seat = new THREE.Mesh(
      new THREE.BoxGeometry(0.82, 0.1, 0.36),
      new THREE.MeshStandardMaterial({ color: seatColors[idx], roughness: 0.55 })
    );
    seat.position.y = -1.87;
    seat.castShadow = true;
    swing.add(seat);
    // Soft rubber pads under the seat tips
    [-0.34, 0.34].forEach((sx) => {
      const pad = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 0.4), rim);
      pad.position.set(sx, -1.86, 0);
      swing.add(pad);
    });
    // Idle sway animation target (pivots from the top beam)
    swing.userData.swingPivot = true;
    swing.rotation.z = (idx === 0 ? -1 : 1) * 0.04;
    g.add(swing);
  });

  return g;
}

/** Colourful doggy slide: ladder, platform and a shiny chute. */
export function createSlideModel(): THREE.Group {
  const g = new THREE.Group();
  const blue = new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.45, metalness: 0.15 });
  const red = new THREE.MeshStandardMaterial({ color: 0xf43f5e, roughness: 0.45, metalness: 0.15 });
  const yellow = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.5 });
  const steel = metal();

  // Base feet
  const base = new THREE.Mesh(new THREE.BoxGeometry(3.9, 0.16, 1.5), red);
  base.position.y = 0.08;
  base.receiveShadow = true;
  g.add(base);

  // Ladder at the back (two rails + rungs)
  const ladderX = -1.35;
  [-0.5, 0.5].forEach((z) => {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.1, 2.0, 0.1), blue);
    rail.position.set(ladderX, 1.0, z);
    rail.rotation.z = 0.14;
    g.add(rail);
  });
  for (let i = 0; i < 5; i++) {
    const rung = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 1.1), yellow);
    rung.position.set(ladderX + 0.14 * i, 0.28 + i * 0.36, 0);
    g.add(rung);
  }

  // Platform + guard rails
  const platform = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.14, 1.3), blue);
  platform.position.set(-0.55, 1.78, 0);
  platform.castShadow = true;
  g.add(platform);
  [-0.6, 0.6].forEach((z) => {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.55, 0.08), red);
    rail.position.set(-0.55, 2.06, z);
    g.add(rail);
  });
  const backRail = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.55, 1.3), red);
  backRail.position.set(-1.08, 2.06, 0);
  g.add(backRail);

  // The chute: a long flat board angled down from the platform to the grass.
  const chute = new THREE.Mesh(new THREE.BoxGeometry(2.9, 0.1, 1.1), yellow);
  chute.position.set(0.35, 1.14, 0);
  chute.rotation.z = -0.42;
  chute.castShadow = true;
  g.add(chute);
  // Side walls for the chute so it reads as a real slide
  [-0.56, 0.56].forEach((z) => {
    const wall = new THREE.Mesh(new THREE.BoxGeometry(2.9, 0.16, 0.09), blue);
    wall.position.set(0.35, 1.2, z);
    wall.rotation.z = -0.42;
    g.add(wall);
  });
  // Curved landing lip at the bottom
  const lip = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 1.1, 14, 1, false, 0, Math.PI), yellow);
  lip.rotation.z = Math.PI / 2;
  lip.rotation.y = Math.PI / 2;
  lip.position.set(1.75, 0.36, 0);
  g.add(lip);
  // Support post under the platform
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 1.7, 10), steel);
  post.position.set(-0.55, 0.9, 0);
  g.add(post);

  return g;
}

export function createPlaygroundModel(id: PlaygroundItemId): THREE.Group {
  return id === "swing" ? createSwingModel() : createSlideModel();
}
