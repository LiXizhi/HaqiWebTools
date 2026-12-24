import { alignCameraOrigin, clampCameraToWorld } from '../../adventure_camera_core.js';
import { fitLocalCamera } from '../../adventure_local_coop_core.js';
import { forestCommissionScene } from '../../forest_commission_core.js';
import { hanziIslandScene } from '../../hanzi_island_scene_core.js';
import { laterIslandScene } from '../../later_islands_scene_core.js';

export function createFrameContextBuilder({
    canvas,
    ctx,
    cam,
    cameraZoom,
    resolution,
    reducedMotion,
    perf,
    markerCache,
    assets,
}) {
    function size(low = false) {
        const w = canvas.clientWidth;
        const h = canvas.clientHeight;
        const dpr = resolution(low).display;
        if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
            canvas.width = Math.round(w * dpr);
            canvas.height = Math.round(h * dpr);
        }
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        cam.w = w;
        cam.h = h;
        return { w, h, dpr };
    }

    function computeCameraOrigin(world, save, { w, h, dpr, t = 0, localSecond = null, localSecondFollowing = false, title = false, openRingFocus = null } = {}) {
        const baseScale = w < 650 ? 0.82 : 1;
        const sceneZoom = title ? 1 : cameraZoom.value;
        let scale = baseScale * sceneZoom;
        const center = title
            ? { x: (world.layout ? world.center.x : 875) + Math.sin(t * 0.04) * 60, y: world.layout ? world.center.y : 770 }
            : openRingFocus
              ? { x: openRingFocus.x, y: openRingFocus.y + (openRingFocus.verticalBias || 0) }
              : { ...save.position };
        if (openRingFocus && openRingFocus.fitWidth && w > 0) {
            scale = Math.min(scale, (w * 0.86) / openRingFocus.fitWidth);
        }
        const localCamera = !title && !openRingFocus && localSecond && !localSecondFollowing
            ? fitLocalCamera([save.position, localSecond.position], w, h, scale)
            : null;
        const actualScale = localCamera ? localCamera.scale : scale;
        if (localCamera) Object.assign(center, localCamera.center);
        const aligned = alignCameraOrigin(
            center.x - w / (2 * actualScale),
            center.y - h / (2 * actualScale) + (openRingFocus ? 0 : (w < 650 ? 50 : 25) / sceneZoom),
            actualScale,
            dpr,
        );
        const origin = !title && world.dungeon?.scene.streetscape?.theme === 'south-china'
            ? clampCameraToWorld(aligned, world, { w: w / actualScale, h: h / actualScale }, actualScale, dpr)
            : aligned;
        return { scale: actualScale, x: origin.x, y: origin.y };
    }

    function build(world, save, time, { localSecond = null, localSecondFollowing = false, graphics = { particles: true, trails: true }, title = false, openRingFocus = null, echoSpring = null } = {}) {
        let phaseTime = perf.enabled ? performance.now() : 0;
        const mark = name => {
            if (phaseTime) {
                const now = performance.now();
                perf.record(world.isEarth ? name : name.replace('earth-', 'island-'), now - phaseTime);
                phaseTime = now;
            }
        };
        const markerFor = markerCache.forState(save, assets.content, world);
        const forestScene = !title && !localSecond && world.zone === 'camp' ? forestCommissionScene(save) : null;
        const hanziScene = !title && !localSecond && world.zone === 'hanzi' ? hanziIslandScene(save, assets.content, world) : null;
        const laterScene = !title && !localSecond ? laterIslandScene(save, world.zone) : null;
        const { w, h, dpr } = size(graphics.low);
        const t = time / 1000;
        const gestureAt = Date.now();
        cameraZoom.tick(time, reducedMotion.matches);
        const camera = computeCameraOrigin(world, save, { w, h, dpr, t, localSecond, localSecondFollowing, title, openRingFocus });
        // Frame the actual toys together, leaving space for the hand-off strip.
        // The normal camera and the player's zoom are untouched after closing.
        const focus = echoSpring?.focus;
        if (focus && w && h) {
            const column = focus.together ? w > h && h <= 510 : w >= 740 || w > h;
            const width = column ? w - Math.min(338, w * (focus.together ? .5 : .45)) : w;
            const height = column ? h : h - (focus.together?Math.min(318,h*.54):Math.min(300, h * .48));
            camera.scale = Math.min(1.62, width / focus.width, height / focus.height);
            camera.x = focus.x - width / (2 * camera.scale);
            camera.y = focus.y - height / (2 * camera.scale);
        }
        cam.scale = camera.scale;
        cam.x = camera.x;
        cam.y = camera.y;
        const viewport = { x: cam.x, y: cam.y, w: w / cam.scale, h: h / cam.scale };
        const viewRect = { x: cam.x - 200, y: cam.y - 50, w: w / cam.scale + 400, h: h / cam.scale + 280 };
        return { w, h, dpr, t, gestureAt, viewport, viewRect, markerFor, forestScene, hanziScene, laterScene, mark };
    }

    return { size, computeCameraOrigin, build };
}
