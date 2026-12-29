// The toys of the hero (toybox.js). Flat, chunky, few colours, like the flags in
// Flag.jsx. Each is drawn in a unit circle: the pattern turns with the toy, the
// light does not. `mass` in kg, `r` in px, `bounce` is the restitution.

const TAU = Math.PI * 2;

const dot = (c, x, y, r, fill) => {
  c.fillStyle = fill;
  c.beginPath();
  c.arc(x, y, r, 0, TAU);
  c.fill();
};
const stroke = (c, colour, width, path) => {
  c.strokeStyle = colour;
  c.lineWidth = width;
  c.beginPath();
  path(c);
  c.stroke();
};
const blob = (c, fill, path) => {
  c.fillStyle = fill;
  c.beginPath();
  path(c);
  c.fill();
};
const polygon = (c, x, y, r, n, turn) => {
  for (let i = 0; i < n; i++) {
    const a = turn + (i * TAU) / n;
    c[i ? "lineTo" : "moveTo"](x + r * Math.cos(a), y + r * Math.sin(a));
  }
  c.closePath();
};

export const TOYS = [
  {
    // Basketball
    mass: 0.62,
    r: 46,
    bounce: 0.78,
    base: "#ff8a3d", // prettier-ignore
    paint(c) {
      const ink = "#5b2a12";
      stroke(c, ink, 0.09, (p) => {
        p.moveTo(-1, 0);
        p.lineTo(1, 0);
        p.moveTo(0, -1);
        p.lineTo(0, 1);
      });
      stroke(c, ink, 0.09, (p) => p.arc(-1.25, 0, 0.85, -1, 1));
      stroke(c, ink, 0.09, (p) => p.arc(1.25, 0, 0.85, 2.14, 4.14));
    },
  },
  {
    // Planet with a ring
    mass: 0.9,
    r: 44,
    bounce: 0.5,
    base: "#f7c65b",
    ring: "#b98cff", // prettier-ignore
    paint(c) {
      c.fillStyle = "#eaa53a";
      c.fillRect(-1, -0.5, 2, 0.24);
      c.fillRect(-1, 0.3, 2, 0.2);
    },
  },
  {
    // Bowling ball
    mass: 5,
    r: 50,
    bounce: 0.12,
    base: "#5b4bd6", // prettier-ignore
    paint(c) {
      dot(c, -0.12, -0.5, 0.13, "#241b6b");
      dot(c, 0.26, -0.46, 0.13, "#241b6b");
      dot(c, 0.1, -0.14, 0.15, "#241b6b");
    },
  },
  {
    // Beach ball
    mass: 0.1,
    r: 58,
    bounce: 0.6,
    base: "#eef2fa", // prettier-ignore
    paint(c) {
      ["#ff5a5f", "#ffc93c", "#2ec4b6"].forEach((fill, i) => {
        const a = (i * TAU) / 3;
        blob(c, fill, (p) => {
          p.moveTo(0, 0);
          p.arc(0, 0, 1.1, a, a + TAU / 6);
        });
      });
      dot(c, 0, 0, 0.2, "#eef2fa");
    },
  },
  {
    // Tennis ball
    mass: 0.06,
    r: 26,
    bounce: 0.74,
    base: "#cdea3f", // prettier-ignore
    paint(c) {
      stroke(c, "#ffffff", 0.13, (p) => p.arc(-1.15, 0, 0.85, -1.2, 1.2));
      stroke(c, "#ffffff", 0.13, (p) => p.arc(1.15, 0, 0.85, 1.94, 4.34));
    },
  },
  {
    // Watermelon
    mass: 4,
    r: 52,
    bounce: 0.15,
    base: "#4cc26a", // prettier-ignore
    paint(c) {
      for (const x of [-0.72, -0.25, 0.25, 0.72]) {
        stroke(c, "#1f7d45", 0.17, (p) => {
          p.moveTo(x * 0.3, -1);
          p.bezierCurveTo(x * 1.5, -0.5, x * 0.9, 0.4, x * 0.3, 1);
        });
      }
    },
  },
  {
    // Football
    mass: 0.43,
    r: 40,
    bounce: 0.7,
    base: "#eef2fa", // prettier-ignore
    paint(c) {
      const ink = "#1d2536";
      blob(c, ink, (p) => polygon(p, 0, 0, 0.36, 5, -TAU / 4));
      for (let i = 0; i < 5; i++) {
        const a = -TAU / 4 + (i * TAU) / 5;
        const [x, y] = [Math.cos(a), Math.sin(a)];
        stroke(c, ink, 0.07, (p) => {
          p.moveTo(x * 0.34, y * 0.34);
          p.lineTo(x * 0.7, y * 0.7);
        });
        blob(c, ink, (p) => polygon(p, x, y, 0.34, 5, a));
      }
    },
  },
  {
    // The Earth
    mass: 1.2,
    r: 54,
    bounce: 0.45,
    base: "#3aa0ff", // prettier-ignore
    paint(c) {
      const land = "#54cf72";
      blob(c, land, (p) => {
        p.moveTo(-0.9, -0.45);
        p.bezierCurveTo(-0.5, -1, 0.1, -0.9, 0, -0.5);
        p.bezierCurveTo(-0.05, -0.2, -0.45, -0.3, -0.4, 0.05);
        p.bezierCurveTo(-0.35, 0.3, -0.8, 0.2, -0.9, -0.45);
      });
      blob(c, land, (p) => {
        p.moveTo(0.2, -0.05);
        p.bezierCurveTo(0.6, -0.35, 1.05, -0.1, 0.95, 0.2);
        p.bezierCurveTo(0.8, 0.4, 0.6, 0.35, 0.55, 0.65);
        p.bezierCurveTo(0.3, 0.9, 0.05, 0.3, 0.2, -0.05);
      });
      blob(c, land, (p) => p.ellipse(-0.35, 0.72, 0.28, 0.15, 0.3, 0, TAU));
    },
  },
  {
    // The atom of the logo
    mass: 0.3,
    r: 38,
    bounce: 0.85,
    base: "#12566a", // prettier-ignore
    paint(c) {
      for (const a of [0, TAU / 6, TAU / 3]) {
        stroke(c, "#5ff5f0", 0.09, (p) => p.ellipse(0, 0, 0.76, 0.29, a, 0, TAU)); // prettier-ignore
      }
      dot(c, 0, 0, 0.17, "#ffffff");
    },
  },
  {
    // The Moon
    mass: 0.8,
    r: 36,
    bounce: 0.35,
    base: "#cfd6e4", // prettier-ignore
    paint(c) {
      dot(c, -0.38, -0.3, 0.26, "#a9b3c8");
      dot(c, 0.4, 0.1, 0.19, "#a9b3c8");
      dot(c, -0.15, 0.5, 0.15, "#a9b3c8");
      dot(c, 0.28, -0.55, 0.11, "#a9b3c8");
    },
  },
  {
    // Rubber ball
    mass: 0.15,
    r: 30,
    bounce: 0.9,
    base: "#ff5c8a", // prettier-ignore
    paint(c) {
      c.fillStyle = "#ffd1de";
      c.fillRect(-1, -0.2, 2, 0.4);
    },
  },
];

/** Half of a ring: the back passes behind the planet, the front over it. */
const ring = (c, toy, angle, from) => {
  c.save();
  c.rotate(angle - 0.35);
  stroke(c, toy.ring, 0.2, (p) => p.ellipse(0, 0, 1.45, 0.42, 0, from, from + TAU / 2)); // prettier-ignore
  c.restore();
};

export function drawToy(c, toy, angle) {
  if (toy.ring) ring(c, toy, angle, TAU / 2);
  dot(c, 0, 0, 1, toy.base);
  c.save();
  c.beginPath();
  c.arc(0, 0, 1, 0, TAU);
  c.clip();
  c.save();
  c.rotate(angle);
  toy.paint(c);
  c.restore();
  // The darker edge of the site's keys, and a glint.
  c.fillStyle = "rgb(10 14 40 / 0.2)";
  c.beginPath();
  c.rect(-1.1, -1.1, 2.2, 2.2);
  c.arc(-0.06, -0.14, 1, 0, TAU, true);
  c.fill();
  c.fillStyle = "rgb(255 255 255 / 0.55)";
  c.beginPath();
  c.ellipse(-0.48, -0.56, 0.2, 0.1, -0.75, 0, TAU);
  c.fill();
  // An outline, so a white toy shows on a white page.
  stroke(c, "rgb(10 14 40 / 0.28)", 0.08, (p) => p.arc(0, 0, 1, 0, TAU));
  c.restore();
  if (toy.ring) ring(c, toy, angle, 0);
}
