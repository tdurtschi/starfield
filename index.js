const FILL_RATIO = 0.8;
let doSatellite;
const starColors = [
    "#FFFFFF",
    "#FFFFFF",
    "#9a99cb",
    "#333366",
    "#777777",
    "#cdbbff",
    "#663267",
    "#310133",
];


const generateStarfieldImage = ({ fillRatio }) => {
    const canvas = document.createElement("canvas");
    canvas.width = Math.floor(1024);
    canvas.height = Math.floor(768);
    const { width, height } = canvas;

    const ctx = canvas.getContext("2d");
    ctx.translate(0.5, 0.5);

    for (let i = 0; i < width * (fillRatio ?? FILL_RATIO); i++) {
        const color = starColors[Math.floor(Math.random() * starColors.length)]
        ctx.fillStyle = color;

        const randX = Math.floor(Math.random() * width);
        const randY = Math.floor(Math.random() * height);
        const size = Math.random() > 0.95
            ? Math.random() > 0.75
                ? 4 : 3
            : 1;

        ctx.fillRect(randX, randY, size, size);
    }

    const dataUrl = canvas.toDataURL();
    return dataUrl;
}

const applyBackgroundToTarget = (dataUrl, targetElement) => {
    const bgContainer = document.createElement("div");
    bgContainer.id = "bg-container";
    targetElement.prepend(bgContainer);

    const bgElement = document.createElement("div");
    bgElement.id = "bg";
    bgContainer.prepend(bgElement);

    bgElement.style.cssText = `background: url(${dataUrl}) repeat;`;
    return bgElement;
}

const satellite = (initialSpeed, repeatInterval) => () => {
    let canvas = document.querySelector("#satellite");
    if (!canvas) {
        const targetElement = document.querySelector("#bg-container")

        canvas = document.createElement("canvas");
        canvas.id = "satellite";
        canvas.width = targetElement.clientWidth;
        canvas.height = targetElement.clientHeight;

        targetElement.prepend(canvas);
    }

    let isReversed = Math.random() > 0.5;
    let yPosMin = 100;
    let yPosMax = canvas.height - 100;
    let yPos = Math.floor(Math.random() * yPosMax - yPosMin) + yPosMin;
    let xPos = isReversed ? canvas.width : 0;
    const speed = initialSpeed * window.devicePixelRatio;
    const direction = (Math.random() * Math.PI / 1.5) - Math.PI / 3;
    const amtToAddX = (isReversed ? speed * -1 : speed) * Math.cos(direction);
    const amtToAddY = speed * Math.sin(direction);
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "#FFFFFF";
    ctx.translate(0.5, 0.5);

    const updateAnimation = () => {
        ctx.clearRect(-10, -10, canvas.width + 20, canvas.height + 20);
        ctx.fillRect(xPos, yPos, 2, 2);
        xPos += amtToAddX;
        yPos += amtToAddY;

        if (xPos <= canvas.width && xPos >= -10 && yPos <= canvas.height && yPos >= -10) {
            requestAnimationFrame(updateAnimation);
        } else {
            console.info("Done with Satellite!")
            ctx.clearRect(-10, -10, canvas.width + 20, canvas.height + 20);
            canvas.remove();
            setTimeout(() => doSatellite && doSatellite(), repeatInterval);
        }
    };

    requestAnimationFrame(updateAnimation);
}

const trailColors = ["#FFFFFF", "#FFFFFF", "#FFFFFF", "#e8d8ff", "#c9b8ff", "#cdbbff"]; // triple white = higher probability

const cursorTrail = () => {
    const canvas = document.createElement("canvas");
    canvas.id = "cursor-trail";
    canvas.style.cssText = "position:fixed;top:0;left:0;pointer-events:none;z-index:9999;";
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    document.body.appendChild(canvas);

    const ctx = canvas.getContext("2d");
    const particles = [];
    const shockwaves = [];
    const LIFETIME = 2800;
    const SPREAD = 0.7;
    const WAVE_SPEED = 6;
    const WAVE_LIFETIME = 1800;
    const WAVE_BAND = 25;
    const WAVE_KICK = 0.3;

    window.addEventListener("resize", () => {
        canvas.width = window.innerWidth;
        canvas.height = window.innerHeight;
    });

    // Ambient particles so the shockwave always has debris to disturb
    const spawnAmbient = () => {
        const count = Math.floor(Math.random() * 3) + 2;
        for (let i = 0; i < count; i++) {
            particles.push({
                x: Math.random() * canvas.width,
                y: Math.random() * canvas.height,
                vx: (Math.random() - 0.5) * 0.25,
                vy: (Math.random() - 0.5) * 0.25,
                size: 1,
                color: trailColors[Math.floor(Math.random() * trailColors.length)],
                born: performance.now(),
                lifetime: 4000 + Math.random() * 2000,
            });
        }
    };
    setInterval(spawnAmbient, 300);

    window.addEventListener("click", (e) => {
        shockwaves.push({ x: e.clientX, y: e.clientY, radius: 0, born: performance.now() });
    });

    let prevX = null, prevY = null;

    window.addEventListener("mousemove", (e) => {
        const dx = prevX === null ? 0 : e.clientX - prevX;
        const dy = prevY === null ? 0 : e.clientY - prevY;
        prevX = e.clientX;
        prevY = e.clientY;

        const speed = Math.sqrt(dx * dx + dy * dy);
        const nx = speed > 0 ? dx / speed : 0;
        const ny = speed > 0 ? dy / speed : 0;
        const tailStrength = Math.min(speed * 0.075, 0.75);

        const steps = Math.max(1, Math.floor(speed / 8));
        for (let s = 0; s < steps; s++) {
            const t = steps === 1 ? 1 : s / (steps - 1);
            const ix = e.clientX - dx * (1 - t);
            const iy = e.clientY - dy * (1 - t);
            const count = Math.floor(Math.random() * 2) + 2;
            for (let i = 0; i < count; i++) {
                particles.push({
                    x: ix,
                    y: iy,
                    vx: -nx * tailStrength + (Math.random() - 0.5) * SPREAD,
                    vy: -ny * tailStrength + (Math.random() - 0.5) * SPREAD,
                    size: Math.random() > 0.6 ? (Math.random() > 0.5 ? 4 : 3) : 2,
                    color: trailColors[Math.floor(Math.random() * trailColors.length)],
                    born: performance.now(),
                });
            }
        }
    });

    const draw = (now) => {
        ctx.clearRect(0, 0, canvas.width, canvas.height);

        // Draw and expand shockwaves, kick nearby particles
        for (let w = shockwaves.length - 1; w >= 0; w--) {
            const wave = shockwaves[w];
            const age = now - wave.born;
            if (age >= WAVE_LIFETIME) { shockwaves.splice(w, 1); continue; }

            wave.radius += WAVE_SPEED;

            const alpha = (1 - age / WAVE_LIFETIME) * 0.07;
            ctx.globalAlpha = alpha;
            ctx.strokeStyle = "#c9b8ff";
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.arc(wave.x, wave.y, wave.radius, 0, Math.PI * 2);
            ctx.stroke();

            for (const p of particles) {
                const pdx = p.x - wave.x;
                const pdy = p.y - wave.y;
                const dist = Math.sqrt(pdx * pdx + pdy * pdy);
                if (dist > 0 && Math.abs(dist - wave.radius) < WAVE_BAND) {
                    const strength = WAVE_KICK * (1 - Math.abs(dist - wave.radius) / WAVE_BAND);
                    p.vx += (pdx / dist) * strength;
                    p.vy += (pdy / dist) * strength;
                }
            }
        }

        // Draw particles
        for (let i = particles.length - 1; i >= 0; i--) {
            const p = particles[i];
            const lifetime = p.lifetime ?? LIFETIME;
            const age = now - p.born;
            if (age >= lifetime) { particles.splice(i, 1); continue; }
            ctx.globalAlpha = 1 - age / lifetime;
            ctx.fillStyle = p.color;
            ctx.fillRect(p.x, p.y, p.size, p.size);
            p.x += p.vx;
            p.y += p.vy;
        }

        ctx.globalAlpha = 1;
        requestAnimationFrame(draw);
    };

    requestAnimationFrame(draw);
};

export default function Starfield(options) {
    const { target, satelliteSpeed, satelliteInterval } = options;
    const dataUrl = generateStarfieldImage(options);

    const targetElement = document.getElementById(target);
    applyBackgroundToTarget(dataUrl, targetElement);

    doSatellite = satellite(satelliteSpeed, satelliteInterval)

    setTimeout(doSatellite, satelliteInterval ?? 5000);

    cursorTrail();
}
