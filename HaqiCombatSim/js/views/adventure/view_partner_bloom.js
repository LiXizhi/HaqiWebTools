// A transparent, self-contained miniature. Paint once at double resolution
// so both the small partner card and the battle canvas can use the same art.
export function partnerBloom(days, size = 72) {
    const canvas = document.createElement('canvas');
    canvas.className = 'partner-bloom';
    canvas.setAttribute('aria-hidden', 'true');
    canvas.width = canvas.height = Math.round(size * 2);
    canvas.style.width = canvas.style.height = size + 'px';
    canvas.style.flex = 'none';
    const c = canvas.getContext('2d');
    c.scale(canvas.width / 120, canvas.height / 120);
    c.lineCap = c.lineJoin = 'round';

    function gradient(x, y, u, v, ...colors) {
        const fill = c.createLinearGradient(x, y, u, v);
        colors.forEach((color, i) => fill.addColorStop(i / (colors.length - 1), color));
        return fill;
    }
    function paint(d, fill, stroke, width = 2) {
        const path = new Path2D(d);
        if (fill) { c.fillStyle = fill; c.fill(path); }
        if (stroke) { c.strokeStyle = stroke; c.lineWidth = width; c.stroke(path); }
    }
    function glow(x, y, r) {
        const g = c.createRadialGradient(x, y, 0, x, y, r);
        g.addColorStop(0, '#fffbd6');
        g.addColorStop(.47, '#ffe76abc');
        g.addColorStop(1, '#ffd43c00');
        c.fillStyle = g;
        c.fillRect(x - r, y - r, 2 * r, 2 * r);
    }
    function glint(x, y, s) {
        c.save();
        c.translate(x, y);
        c.scale(s, s);
        paint('M0 -8 Q1 -1 6 0 Q1 1 0 8 Q-1 1 -6 0 Q-1 -1 0 -8Z', '#ffffdc', '#eca32c', 1.3);
        c.restore();
    }
    function leaf(x, y, sx, sy) {
        c.save();
        c.translate(x, y);
        c.scale(sx, sy);
        paint('M0 0 C-21 6 -35 -5 -41 -24 C-23 -24 -1 -26 0 0Z',
            gradient(-18, -24, -21, 2, '#e9fc7a', '#8ed548', '#23a953', '#197c52'), '#226444', 2.4);
        paint('M-37 -21 Q-10 -26 -4 -6 Q-21 -19 -37 -21', '#edff908c');
        paint('M-2 -1 Q-13 -12 -30 -18', null, '#edff98', 1.9);
        c.restore();
    }
    function stem(d) {
        paint(d, null, '#176043', 8);
        paint(d, null, '#9ddb41', 4);
    }
    function flower(x, y, scale, angle) {
        c.save();
        c.translate(x, y);
        c.rotate(angle);
        c.scale(scale, scale);
        const star = 'M-3 -26 Q0 -32 3 -26 L10 -12 L25 -10 Q32 -9 27 -4 L15 7 L18 23 Q19 29 13 26 L0 18 L-14 26 Q-19 28 -18 22 L-15 7 L-27 -4 Q-32 -9 -25 -10 L-10 -12Z';
        paint(star, gradient(0, -28, 0, 25, '#ffffb9', '#ffe35b', '#ffb41f', '#f8991a'), '#82441e', 3);
        for (let i = 0; i < 5; i++) {
            paint('M0 -26 L0 -6 L-10 -11Z', '#fffbc5');
            paint('M0 -26 L9 -11 L0 -6Z', '#ffbb2a');
            c.rotate(Math.PI * 2 / 5);
        }
        paint('M0 -11 A11 11 0 1 0 0 11 A11 11 0 1 0 0 -11', gradient(-4, -10, 3, 10, '#ffda65', '#ff8620', '#ca4811'), '#fffa9e', 3);
        glint(-1, -2, .98);
        c.restore();
    }

    const twin = days >= 3;
    const gold = gradient(31, 74, 90, 84, '#e6851a', '#fff3a9', '#edab35', '#ffe072', '#d67723');
    // Soil and back lip sit behind the leaves, the front lip hides the roots.
    paint('M28 80 C28 63 92 63 92 80 C92 94 28 94 28 80Z', '#713c2a', '#89491d', 3);
    paint('M29 79 C30 67 90 67 91 79', null, gold, 4);
    if (twin) {
        glow(38, 34, 34);
        glow(85, 40, 32);
        stem('M56 82 Q60 48 37 29');
        stem('M62 82 Q61 59 85 39');
    } else {
        glow(60, 40, 40);
        stem('M60 82 Q70 56 60 33');
    }
    leaf(60, 78, 1.17, 1.05);
    leaf(61, 77, -1.15, .92);
    if (twin) {
        flower(35, 30, .92, -.18);
        flower(86, 39, .78, .21);
        glint(78, 10, .85);
    } else if (days >= 2) {
        flower(60, 34, 1.08, .07);
        glint(21, 31, .95);
        glint(95, 18, .74);
    } else {
        leaf(62, 52, .92, .96);
        leaf(63, 53, -.96, 1.12);
        paint('M62 49 C44 43 52 27 60 18 C73 30 74 42 62 49Z',
            gradient(56, 20, 65, 47, '#fffcb4', '#ffe049', '#fb8b25'), '#9b5824', 2.5);
        glint(42, 17, .74);
        glint(81, 16, .76);
    }

    // Glazed ceramic and raised brass hardware.
    paint('M29 81 L37 105 C42 119 79 118 84 104 L91 81Z',
        gradient(34, 89, 87, 103, '#137c82', '#4fd7bc', '#14858a', '#164461'), '#29444d', 3);
    paint('M39 102 Q61 115 82 102', null, gold, 3);
    paint('M26 76 Q59 89 94 76 L92 86 Q60 99 28 86Z', gold, '#853c22', 2.5);
    paint('M31 80 Q58 90 88 81', null, '#ffffbd', 2);
    paint('M60 80 L70 92 L60 106 L50 92Z', gold, '#954819', 2);
    paint('M60 85 L66 92 L60 100 L54 92Z', '#009395', '#fff4a8', 1.5);
    glint(59, 91, .57);
    return canvas;
}
