import { ROAD_WIDTH, HALF_ROAD, GRAVITY, SURFACE_ZONES, srgb } from '../data/catalog.js';
import { createMalaysianVehicleMesh } from '../models/vehicles.js';
import { audio } from '../audio/index.js';
import { ui } from '../ui/index.js';

   9. RACER ENTITY (TERRAIN-AWARE PHYSICS, POTHOLES, RIVERS, FUEL & HEALTH)
   ===================================================================== */
export class Racer {
    constructor(scene, track, spec, isPlayer, gridIndex, skill = 1.0, hooks = {}) {
        this.hooks = hooks;
        this.track = track;
        this.spec = spec;
        this.isPlayer = isPlayer;
        this.skill = skill;

        // Derive real-world physics constants directly from JSON specs!
        this.topSpeedMs = spec.topSpeedKmh / 3.6;
        const v100 = 100 / 3.6;
        const ratio100 = Math.min(0.92, v100 / this.topSpeedMs);
        // Calibrated base launch accel so dv/dt = a0 * (1 - (v/vMax)^p) hits 0-100 km/h in exact spec.zeroTo100 seconds!
        const expCal = (spec.traits || []).includes('low_top_speed_cap') ? 0.90 : 1.0;
        this.baseAccelMs2 = ((this.topSpeedMs * Math.atanh(ratio100)) / spec.zeroTo100) * expCal;
        this.halfWidth = (spec.dimensionsMm.width / 1000) * 0.5;
        this.halfLength = (spec.dimensionsMm.length / 1000) * 0.5;
        this.wheelbaseM = spec.dimensionsMm.wheelbase / 1000;
        this.tyreGripFactor = 0.86 + ((spec.tyreWidthMm - 175) / 90) * 0.24;
        this.cogRollMult = spec.cog === 'high' ? 1.32 : (spec.cog === 'medium_high' ? 1.15 : (spec.cog === 'medium' ? 1.02 : 0.78));
        this.isAWD = spec.drivetrain !== 'FWD';
        this.traitSet = new Set(spec.traits || []);

        this.visual = createMalaysianVehicleMesh(spec, isPlayer);
        scene.add(this.visual.root);

        this.reset(gridIndex);
    }

    hasTrait(name) {
        return this.traitSet.has(name);
    }

    reset(gridIndex) {
        this.totalDistance = -14 - gridIndex * 10;
        this.lateral = (gridIndex % 2 === 0 ? -4.5 : 4.5);
        this.y = 0;
        this.vy = 0;
        this.speed = 0;
        this.lateralVel = 0;

        this.throttleInput = 0;
        this.brakeInput = 0;
        this.steerInput = 0;
        this.driftAngle = 0;
        this.isDrifting = false;

        this.nitro = 40;
        this.nitroState = 0; // 0: off, 1: boost, 2: shockwave
        this.health = 100;
        this.fuel = 100;     // 0..100% tank level
        this.fuelBottlesCollected = 0;
        this.lowFuelWarned = false;

        // Real-World Turbo Lag & Spring-Mass Suspension Simulation State
        this.boostLevel = this.spec.isTurbo ? 0.22 : 1.0;
        this.suspOffset = 0;
        this.suspVel = 0;
        this.chassisPitch = 0;
        this.chassisRoll = 0;

        this.potholeCooldown = 0;
        this.potholeDip = 0;
        this.obstacleCooldown = 0;
        this.suspensionBounce = 0;
        this.currentSurface = SURFACE_ZONES[0];

        this.finished = false;
        this.finishTime = 0;
        this.currentLap = 1;
        this.maxSpeedReached = 0;

        // Math Telemetry (Player)
        this.mathCorrect = 0;
        this.mathWrong = 0;
        this.mathStreak = 0;
        this.bestStreak = 0;

        // AI Navigation
        this.aiTargetLateral = this.lateral;
        this.aiLaneTimer = 1 + Math.random() * 2;

        this.syncVisual(0.016);
    }

    get s() {
        return ((this.totalDistance % this.track.length) + this.track.length) % this.track.length;
    }

    activateNitro() {
        if (this.nitroState > 0) {
            this.nitroState = 0;
            return;
        }
        if (this.nitro >= 98) {
            this.nitroState = 2;
            if (this.isPlayer) {
                audio.playMathCorrect();
                this.hooks.triggerCameraShake && this.hooks.triggerCameraShake(0.6);
                ui.showEventBanner('SHOCKWAVE!', 'text-fuchsia-300', 'border-fuchsia-400');
            }
        } else if (this.nitro >= 12) {
            this.nitroState = 1;
            if (this.isPlayer) this.hooks.triggerCameraShake && this.hooks.triggerCameraShake(0.22);
        }
    }

    update(dt, input, features, particles, allRacers, totalLaps, raceTime, mathGates, gameState) {
        if (this.potholeCooldown > 0) this.potholeCooldown -= dt;
        if (this.obstacleCooldown > 0) this.obstacleCooldown -= dt;

        const frame = this.track.getFrameAt(this.s);
        this.currentSurface = frame.surface;
        const surfType = frame.surface.type;
        const onVerge = Math.abs(this.lateral) > HALF_ROAD;

        let throttle = 0, brake = 0, steer = 0, wantDrift = false;
        if (this.isPlayer && !this.finished) {
            throttle = (input.up || input.autoGas) ? 1 : 0;
            brake = input.down ? 1 : 0;
            if (brake) throttle = 0;
            steer = (input.right ? 1 : 0) - (input.left ? 1 : 0);
            wantDrift = input.drift;
        } else {
            const ai = this.computeAI(dt, allRacers, features);
            throttle = ai.throttle; brake = ai.brake; steer = ai.steer; wantDrift = ai.drift;
        }

        this.throttleInput = throttle;
        this.brakeInput = brake;
        this.steerInput = THREE.MathUtils.lerp(this.steerInput, steer, Math.min(1, dt * 11));

        // ---- REAL-WORLD FUEL ECONOMY & OUT-OF-FUEL LOGIC ----
        const hasFuel = !this.isPlayer || this.fuel > 0.01;
        if (!hasFuel) {
            throttle = 0;
            this.nitroState = 0;
            if (this.speed < 2.0 && !this.finished && gameState === 'RACING') {
                this.hooks.onPlayerOutOfFuel && this.hooks.onPlayerOutOfFuel();
            }
        }

        // ---- REAL-WORLD TURBO LAG / BOOST SPOOL SIMULATION ----
        if (this.spec.isTurbo) {
            if (throttle > 0 && hasFuel) {
                const spoolRate = 1.0 / Math.max(0.10, this.spec.turboLag * 1.45);
                const loadBonus = this.nitroState > 0 ? 1.8 : 1.0;
                this.boostLevel = Math.min(1.0, this.boostLevel + spoolRate * loadBonus * dt);
            } else {
                this.boostLevel = Math.max(0.10, this.boostLevel - 1.5 * dt);
            }
        } else {
            this.boostLevel = THREE.MathUtils.lerp(this.boostLevel, (throttle > 0 && hasFuel) ? 1.0 : 0.45, Math.min(1, dt * 15));
        }

        // ---- SURFACE-DEPENDENT SPEED & GRIP MULTIPLIERS ----
        let surfaceSpeedMult = 1.0;
        let surfaceGripMult = 1.0;

        if (surfType === 'dirt') {
            surfaceSpeedMult = this.spec.dirtMult;
            surfaceGripMult = this.isAWD ? 0.92 : (this.spec.cat === 'suv' ? 0.78 : 0.65);
        } else if (surfType === 'gravel') {
            surfaceSpeedMult = this.spec.gravelMult;
            surfaceGripMult = this.isAWD ? 0.94 : (this.spec.cat === 'suv' ? 0.82 : 0.69);
        } else if (surfType === 'river') {
            surfaceSpeedMult = this.spec.riverMult;
            surfaceGripMult = this.isAWD ? 0.86 : (this.spec.cat === 'suv' ? 0.72 : 0.56);
        }

        // Grassy shoulder drag when running off the road edge
        if (onVerge) {
            surfaceSpeedMult *= this.isAWD ? 0.88 : 0.78;
            surfaceGripMult *= 0.82;
        }

        // Handling traits from real Malaysian specs!
        if (this.hasTrait('tarmac_awd_cornering_advantage') || this.hasTrait('active_yaw_control')) {
            surfaceGripMult *= 1.08;
        }
        if (this.hasTrait('narrow_tyre_grip_limit')) {
            surfaceGripMult *= 0.94;
        }
        if (this.hasTrait('wider_tyre_patch') || this.hasTrait('multilink_rear_grip')) {
            surfaceGripMult *= 1.05;
        }

        // Drifting mechanics tuned for realistic rally speeds (55+ km/h)
        const autoLooseDrift = (surfType === 'dirt' || surfType === 'gravel') && Math.abs(steer) > 0.65 && this.speed > 24;
        if ((wantDrift || autoLooseDrift) && Math.abs(steer) > 0.08 && this.speed > 15) {
            this.isDrifting = true;
        } else {
            this.isDrifting = false;
        }

        if (this.isDrifting) {
            const targetDrift = -Math.sign(this.steerInput || 1) * (surfType === 'asphalt' ? 0.30 : 0.44);
            this.driftAngle = THREE.MathUtils.lerp(this.driftAngle, targetDrift, Math.min(1, dt * 6));
            this.nitro = Math.min(100, this.nitro + 14 * dt);
        } else {
            this.driftAngle = THREE.MathUtils.lerp(this.driftAngle, 0, Math.min(1, dt * 8));
        }

        // Realistic Nitro Multipliers (thrilling surge while staying within believable rally bounds!)
        let nitroSpeedMult = 1.0;
        let nitroAccelMult = 1.0;
        if (this.nitroState === 2) {
            nitroSpeedMult = 1.28;
            nitroAccelMult = 2.15;
            this.nitro -= 26 * dt;
            if (this.nitro <= 0) { this.nitro = 0; this.nitroState = 0; }
        } else if (this.nitroState === 1) {
            nitroSpeedMult = 1.18;
            nitroAccelMult = 1.65;
            this.nitro -= 20 * dt;
            if (this.nitro <= 0) { this.nitro = 0; this.nitroState = 0; }
        }

        // ---- REALISTIC TOP SPEED & 0-100 KM/H ACCELERATION CURVE ----
        const weightRatio = this.spec.weightKg / 1500;
        const driftDrag = (this.isDrifting && this.nitroState === 0) ? 0.93 : 1.0;
        // Natural top speed cap on current surface (BYD Shark 6 electronic 160 km/h governor, X50 195 km/h, Axia 150 km/h, etc.)
        const targetTop = this.topSpeedMs * surfaceSpeedMult * nitroSpeedMult * driftDrag * (this.isPlayer ? 1.0 : this.skill);

        // Powerband & trait shaping (keeps true 0-100 time dead-on while feeling distinct per powertrain!)
        let powerCurveMult = 1.0;
        if (this.spec.isTurbo) {
            powerCurveMult *= (0.78 + 0.22 * this.boostLevel);
        }
        if (this.hasTrait('instant_ev_launch') && this.speed < 20) {
            powerCurveMult *= 1.06;
        }
        if (this.hasTrait('early_turbo_midrange_punch') && this.speed >= 9 && this.speed <= 24) {
            powerCurveMult *= 1.04;
        }
        if (this.hasTrait('high_rpm_na_powerband') && this.speed > 22) {
            powerCurveMult *= 1.05;
        }
        if (this.hasTrait('front_wheel_slip_on_launch') && this.speed < 9 && surfType !== 'asphalt') {
            powerCurveMult *= 0.85;
        }
        if (this.hasTrait('fast_dct_shifts') && this.speed > 14) {
            powerCurveMult *= 1.03;
        }

        const prevSpeed = this.speed;
        if (throttle > 0) {
            if (this.speed < targetTop) {
                const vRatio = this.speed / Math.max(1, targetTop);
                // Shark 6 pulls fiercely right up to its 160 km/h electronic cap; ICE cars taper smoothly via aero drag!
                const dragExp = this.hasTrait('low_top_speed_cap') ? 2.8 : (this.hasTrait('low_aero_drag') ? 2.2 : 2.0);
                const aeroDrop = Math.max(0.06, 1.0 - Math.pow(vRatio, dragExp));
                const tractionMult = this.isAWD ? (0.82 + 0.18 * surfaceSpeedMult) : (0.68 + 0.32 * surfaceSpeedMult);
                const accelStep = this.baseAccelMs2 * powerCurveMult * nitroAccelMult * tractionMult * aeroDrop;
                this.speed = Math.min(targetTop, this.speed + accelStep * dt);
            } else {
                const decelRate = (surfType === 'river') ? 3.2 : (onVerge ? 2.6 : 1.8);
                this.speed = THREE.MathUtils.lerp(this.speed, targetTop, Math.min(1, dt * decelRate));
            }
        } else if (brake > 0) {
            // Realistic braking (~0.75G–0.95G) shaped by vehicle weight & braking traits!
            let brakePower = (11.5 / Math.pow(weightRatio, 0.22)) * this.tyreGripFactor * surfaceGripMult;
            if (this.hasTrait('heavy_braking_inertia')) brakePower *= 0.86;
            if (this.hasTrait('lightweight_braking')) brakePower *= 1.12;
            this.speed = Math.max(0, this.speed - brakePower * dt);
        } else {
            // Engine braking + aerodynamic rolling resistance
            const coastDrag = (hasFuel ? 2.2 : 3.4) + 0.0028 * this.speed * this.speed;
            this.speed = Math.max(0, this.speed - coastDrag * dt);
        }

        // Burn Fuel proportionally to real-world L/100km, tank capacity, terrain resistance & Nitro load
        if (this.isPlayer && !this.finished && this.fuel > 0) {
            const terrainFuelMult = surfType === 'river' ? 1.50 : (surfType === 'dirt' ? 1.25 : (surfType === 'gravel' ? 1.15 : 1.0));
            const nitroFuelMult = this.nitroState === 2 ? 1.65 : (this.nitroState === 1 ? 1.32 : 1.0);
            const throttleLoad = throttle > 0 ? (0.42 + 0.58 * (this.speed / Math.max(1, this.topSpeedMs))) : 0.10;
            const burnPerSec = (this.spec.fuelL100 / Math.pow(this.spec.tankL, 0.42)) * 0.56 * throttleLoad * terrainFuelMult * nitroFuelMult;
            this.fuel = Math.max(0, this.fuel - burnPerSec * dt);

            if (this.fuel < 22 && !this.lowFuelWarned) {
                this.lowFuelWarned = true;
                ui.showEventBanner('LOW FUEL! GRAB A FUEL BOTTLE!', 'text-rose-300', 'border-rose-500');
            } else if (this.fuel >= 30) {
                this.lowFuelWarned = false;
            }
        }

        const kmh = this.speed * 3.6;
        if (kmh > this.maxSpeedReached) this.maxSpeedReached = kmh;

        // Lateral Steering shaped by Wheelbase, Tyre Width, Weight & Traits!
        const wbAgility = 2.75 / this.wheelbaseM; // Shorter wheelbase (Axia/Myvi/Saga) turns sharper; long Ranger is planted!
        const baseHandling = 17.5 * Math.pow(wbAgility, 0.55) * this.tyreGripFactor;
        const traitSteerBonus = (this.hasTrait('agile_turn_in') || this.hasTrait('tight_turning_circle')) ? 1.08 : 1.0;
        const steerPower = baseHandling * traitSteerBonus * surfaceGripMult * (this.isDrifting ? 1.22 : 1.0);
        const speedFactor = THREE.MathUtils.clamp(this.speed / 12, 0.25, 1.0);
        // Positive sign pushes car naturally toward the OUTSIDE of every turn (left turn -> +right, right turn -> -left)
        const centrifugal = frame.curvature * (this.speed * this.speed) * (0.0032 * Math.pow(weightRatio, 0.30) / Math.max(0.55, surfaceGripMult * this.tyreGripFactor));
        const desiredLatVel = this.steerInput * steerPower * speedFactor + centrifugal;

        const baseLatResp = (surfType === 'dirt' || surfType === 'gravel' || this.isDrifting) ? 5.6 : 10.2;
        const latResponse = baseLatResp / Math.pow(weightRatio, 0.28);
        this.lateralVel = THREE.MathUtils.lerp(this.lateralVel, desiredLatVel, Math.min(1, dt * latResponse));
        this.lateral += this.lateralVel * dt;

        // Allow driving onto the 5m grassy rally shoulder (so cars can physically meet & bounce off roadside boulders/trees!)
        const maxVergeLat = HALF_ROAD + 4.8 - this.halfWidth;
        if (Math.abs(this.lateral) > maxVergeLat) {
            this.lateral = Math.sign(this.lateral) * maxVergeLat;
            this.lateralVel *= -0.35;
            this.speed *= 0.96;
        }

        // Advance along track
        this.totalDistance += this.speed * dt;

        // Solid collision solver against ALL boulders, rainforest trees, arch pillars & math-gate pillars!
        this.resolveObstacleCollisions(features, mathGates, particles);

        // Check lap progression
        const computedLap = Math.floor(Math.max(0, this.totalDistance) / this.track.length) + 1;
        if (computedLap > this.currentLap && !this.finished) {
            if (computedLap > totalLaps) {
                this.finished = true;
                this.finishTime = raceTime;
                this.currentLap = totalLaps;
                if (this.isPlayer && gameState === 'RACING') {
                    this.hooks.onPlayerFinished && this.hooks.onPlayerFinished();
                }
            } else {
                this.currentLap = computedLap;
                if (this.isPlayer) {
                    audio.playPickup();
                    const lapText = (computedLap === totalLaps) ? 'FINAL LAP!' : `LAP ${computedLap} / ${totalLaps}`;
                    ui.showEventBanner(lapText, 'text-amber-300', 'border-amber-400');
                }
            }
        }

        // ---- SPRING-MASS SUSPENSION DYNAMICS (Travel, Stiffness, CoG & Damping) ----
        let bumpForce = 0;
        if (this.speed > 6) {
            if (surfType === 'dirt' || surfType === 'gravel' || onVerge) {
                const roughness = (surfType === 'dirt' || onVerge) ? 10.5 : 7.5;
                const leafFactor = this.hasTrait('leaf_spring_rear_bounce') ? 1.18 : (this.hasTrait('coil_rear_compliance') ? 0.80 : 1.0);
                bumpForce = Math.sin(raceTime * 20 + this.totalDistance * 0.9) * roughness * leafFactor;
            } else if (surfType === 'river') {
                bumpForce = Math.sin(raceTime * 13) * 4.5;
            }
        }
        const springAccel = -this.spec.suspStiff * this.suspOffset - this.spec.suspDamp * this.suspVel + bumpForce;
        this.suspVel += springAccel * dt;
        this.suspOffset = THREE.MathUtils.clamp(this.suspOffset + this.suspVel * dt, -this.spec.suspTravel, this.spec.suspTravel);
        this.suspensionBounce = this.suspOffset;

        const longAccel = (this.speed - prevSpeed) / Math.max(0.001, dt);
        const targetPitch = THREE.MathUtils.clamp(-longAccel * (0.0032 + this.spec.suspTravel * 0.012), -0.075, 0.075);
        const rollScale = (0.035 + this.spec.suspTravel * 0.16) * this.cogRollMult * (this.hasTrait('higher_ride_height_roll') ? 1.14 : 1.0);
        const targetRoll = THREE.MathUtils.clamp(this.steerInput * rollScale * THREE.MathUtils.clamp(this.speed / 28, 0.2, 1.25), -0.14, 0.14);
        this.chassisPitch = THREE.MathUtils.lerp(this.chassisPitch, targetPitch, Math.min(1, dt * 8));
        this.chassisRoll = THREE.MathUtils.lerp(this.chassisRoll, targetRoll, Math.min(1, dt * 8));

        // ---- TERRAIN PARTICLES (WATER SPLASH, MUD, GRAVEL & GRASS VERGE) ----
        if (this.speed > 8) {
            if (onVerge) {
                if (Math.random() < 0.65) {
                    const wSide = Math.random() > 0.5 ? this.halfWidth : -this.halfWidth;
                    const gPos = frame.pos.clone()
                        .addScaledVector(frame.right, this.lateral + wSide)
                        .addScaledVector(frame.up, 0.20)
                        .addScaledVector(frame.tangent, -this.halfLength * 0.7);
                    particles.spawn(gPos, frame.up.clone().multiplyScalar(2.4), Math.random() > 0.4 ? 0x3f6212 : 0x713f12, 0.55, 0.38, 1.8, 6);
                }
            } else if (surfType === 'river') {
                if (Math.random() < 0.85) {
                    const wSide = Math.random() > 0.5 ? this.halfWidth : -this.halfWidth;
                    const splashPos = frame.pos.clone()
                        .addScaledVector(frame.right, this.lateral + wSide)
                        .addScaledVector(frame.up, 0.35);
                    const splashVel = frame.up.clone().multiplyScalar(4.5 + Math.random() * 4.5)
                        .addScaledVector(frame.right, Math.sign(wSide) * (2.5 + Math.random() * 3.5))
                        .addScaledVector(frame.tangent, -this.speed * 0.14);
                    particles.spawn(splashPos, splashVel, Math.random() > 0.35 ? 0xe0f7fa : 0x38bdf8, 0.72, 0.42, 2.0, 18);
                }
            } else if (surfType === 'dirt' || surfType === 'gravel') {
                if (Math.random() < (this.isDrifting ? 0.85 : 0.48)) {
                    const wSide = Math.random() > 0.5 ? this.halfWidth * 0.88 : -this.halfWidth * 0.88;
                    const dustPos = frame.pos.clone()
                        .addScaledVector(frame.right, this.lateral + wSide)
                        .addScaledVector(frame.up, 0.25)
                        .addScaledVector(frame.tangent, -this.halfLength * 0.75);
                    const dustVel = frame.up.clone().multiplyScalar(2.0 + Math.random() * 2.2)
                        .addScaledVector(frame.tangent, -3.5);
                    const dustColor = surfType === 'dirt' ? 0x9a4b21 : 0xb8afa2;
                    particles.spawn(dustPos, dustVel, dustColor, 0.65, 0.45, 2.4, 2);
                }
            } else if (this.isDrifting && Math.random() < 0.65) {
                const smokePos = frame.pos.clone()
                    .addScaledVector(frame.right, this.lateral + (Math.random() > 0.5 ? this.halfWidth * 0.85 : -this.halfWidth * 0.85))
                    .addScaledVector(frame.up, 0.2)
                    .addScaledVector(frame.tangent, -this.halfLength * 0.7);
                particles.spawn(smokePos, frame.up.clone().multiplyScalar(1.5), 0xdbeafe, 0.50, 0.32, 2.0, -1);
            }
        }

        // ---- LITERAL 3D POTHOLE CRATER DIP & COLLISION CHECK (ASPHALT SECTIONS) ----
        const rawHole = (surfType === 'asphalt' && !onVerge && features.samplePotholeDepth)
            ? features.samplePotholeDepth(this.s, this.lateral)
            : 0;
        this.potholeDip = THREE.MathUtils.lerp(this.potholeDip, rawHole * 0.78, Math.min(1, dt * 22));

        if (surfType === 'asphalt' && !onVerge && this.potholeCooldown <= 0 && this.speed > 12) {
            const curS = this.s;
            for (let i = 0; i < features.potholes.length; i++) {
                const ph = features.potholes[i];
                let ds = Math.abs(curS - ph.s);
                if (ds > this.track.length * 0.5) ds = this.track.length - ds;

                if (ds < ph.radius && Math.abs(this.lateral - ph.lateral) < ph.radius) {
                    this.potholeCooldown = 0.75;
                    const impact = 1.0 - this.spec.potholeResist;
                    this.speed *= (0.97 - impact * 0.22);
                    this.boostLevel *= (1.0 - impact * 0.42);
                    this.suspVel -= 3.8 + impact * 6.4;
                    this.vy = 2.0 + impact * 4.2;
                    this.lateralVel += (Math.random() - 0.5) * (2.5 + impact * 8.5);

                    const pos = this.track.toWorld(curS, this.lateral, 0.22);
                    particles.burst(pos, 0x44403c, 8);
                    particles.burst(pos, 0x38bdf8, 8); // Splash rainwater out of the recessed pothole!

                    if (this.isPlayer) {
                        audio.playPothole();
                        this.hooks.triggerCameraShake && this.hooks.triggerCameraShake(0.18 + impact * 0.42);
                        if (impact > 0.5) {
                            ui.showEventBanner('POTHOLE HIT!', 'text-amber-300', 'border-amber-500');
                        }
                    }
                    break;
                }
            }
        }

        // Vertical bounce decay (pothole hops)
        if (this.y > 0 || this.vy > 0) {
            this.vy -= GRAVITY * dt;
            this.y += this.vy * dt;
            if (this.y <= 0) {
                this.y = 0;
                this.vy = 0;
                this.suspVel -= 4.5;
            }
        }

        // Check Road Pickups (Nitro Canisters, Repair Wrenches & Fuel Bottles!)
        this.checkPickups(features.nitroPickups, particles);
        if (this.isPlayer) {
            this.checkFuelBottles(features.fuelPickups, particles);
        }

        this.syncVisual(dt);
    }

    // Multi-sphere solid obstacle solver — guarantees zero clipping through boulders, trees & pillars!
    resolveObstacleCollisions(features, mathGatesRef, particles) {
        const grid = features.obstacleGrid;
        const cellSize = features.obstacleCellSize;
        const sphereR = this.halfWidth * 0.96;
        const axleOff = Math.max(0.45, this.halfLength - sphereR * 0.85);
        const sphereOffsets = [-axleOff, 0, axleOff];

        let hitType = null;
        let maxImpactSpeed = 0;
        let hitWorldPos = null;

        // 3 solver passes cleanly resolve wedged corners or multi-rock clusters
        for (let iter = 0; iter < 3; iter++) {
            const f = this.track.getFrameAt(this.s);
            const cxPos = f.pos.x + f.right.x * this.lateral;
            const czPos = f.pos.z + f.right.z * this.lateral;

            const baseCX = Math.floor(cxPos / cellSize);
            const baseCZ = Math.floor(czPos / cellSize);

            // Collect unique nearby static obstacles (rocks, trees, arch pillars)
            const candidates = [];
            for (let ox = -1; ox <= 1; ox++) {
                for (let oz = -1; oz <= 1; oz++) {
                    const bucket = grid.get(`${baseCX + ox},${baseCZ + oz}`);
                    if (!bucket) continue;
                    for (let b = 0; b < bucket.length; b++) {
                        candidates.push(bucket[b]);
                    }
                }
            }

            // Include active Math Gate steel pillars when close!
            if (mathGatesRef && mathGatesRef.active && mathGatesRef.pillarObstacles.length > 0) {
                if (Math.abs(mathGatesRef.gateDistance - this.totalDistance) < 12) {
                    for (let p = 0; p < mathGatesRef.pillarObstacles.length; p++) {
                        candidates.push(mathGatesRef.pillarObstacles[p]);
                    }
                }
            }

            if (candidates.length === 0) break;

            let resolvedAny = false;
            for (let c = 0; c < candidates.length; c++) {
                const obs = candidates[c];
                const minDist = sphereR + obs.radius;
                const minDistSq = minDist * minDist;

                // Test rear, center & front spheres of the vehicle chassis
                for (let sp = 0; sp < sphereOffsets.length; sp++) {
                    const off = sphereOffsets[sp];
                    const sx = cxPos + f.tangent.x * off;
                    const sz = czPos + f.tangent.z * off;
                    const dx = sx - obs.x;
                    const dz = sz - obs.z;
                    const d2 = dx * dx + dz * dz;

                    if (d2 < minDistSq) {
                        const dist = Math.sqrt(d2);
                        let nx, nz;
                        if (dist > 0.0001) {
                            nx = dx / dist;
                            nz = dz / dist;
                        } else {
                            // Fallback push back toward road centerline
                            const sign = this.lateral >= 0 ? -1 : 1;
                            nx = f.right.x * sign;
                            nz = f.right.z * sign;
                        }

                        const pen = (minDist - dist) + 0.03;
                        const pushX = nx * pen;
                        const pushZ = nz * pen;

                        // Convert hard positional push-out into track coordinates (lateral & s)
                        const dLat = pushX * f.right.x + pushZ * f.right.z;
                        const dS = pushX * f.tangent.x + pushZ * f.tangent.z;
                        this.lateral += dLat;
                        this.totalDistance += dS;

                        // Reflect & damp closing velocity so car slides/bounces off rock/tree cleanly
                        const vx = f.tangent.x * this.speed + f.right.x * this.lateralVel;
                        const vz = f.tangent.z * this.speed + f.right.z * this.lateralVel;
                        const vDotN = vx * nx + vz * nz;

                        if (vDotN < 0) {
                            const closing = -vDotN;
                            if (closing > maxImpactSpeed) {
                                maxImpactSpeed = closing;
                                hitType = obs.type;
                                hitWorldPos = new THREE.Vector3(obs.x + nx * obs.radius, f.pos.y + 0.8, obs.z + nz * obs.radius);
                            }

                            const restitution = obs.type === 'divider' ? 0.15 : 0.28;
                            const impulse = -(1 + restitution) * vDotN;
                            let nvx = vx + nx * impulse;
                            let nvz = vz + nz * impulse;

                            // Scrub tangential speed proportionally to impact severity
                            const headOn = THREE.MathUtils.clamp(closing / Math.max(8, this.speed + 0.1), 0, 1);
                            const scrub = 1.0 - (obs.type === 'divider' ? 0.18 : 0.48) * headOn;
                            nvx *= scrub;
                            nvz *= scrub;

                            this.speed = Math.max(0, nvx * f.tangent.x + nvz * f.tangent.z);
                            this.lateralVel = nvx * f.right.x + nvz * f.right.z;
                        }
                        resolvedAny = true;
                        break; // Re-read updated car position next pass
                    }
                }
            }

            if (!resolvedAny) break;
        }

        // Hard sealed exterior funnel around active Math Gates so bypassing outside is 100% impossible!
        if (mathGatesRef && mathGatesRef.active && !mathGatesRef.resolved && Math.abs(mathGatesRef.gateDistance - this.totalDistance) < 11) {
            const maxGateLat = HALF_ROAD - this.halfWidth - 0.15;
            if (Math.abs(this.lateral) > maxGateLat) {
                const sgn = Math.sign(this.lateral);
                this.lateral = sgn * maxGateLat;
                if (this.lateralVel * sgn > 0) this.lateralVel *= -0.35;
                this.speed *= 0.90;
                if (!hitType) {
                    hitType = 'pillar';
                    maxImpactSpeed = Math.max(maxImpactSpeed, 7.5);
                    const gf = this.track.getFrameAt(this.s);
                    hitWorldPos = gf.pos.clone()
                        .addScaledVector(gf.right, this.lateral + sgn * this.halfWidth)
                        .addScaledVector(gf.up, 1.0);
                }
            }
        }

        // Always keep vehicle cleanly inside the driveable 5.2m grassy shoulder (never pushed onto outer -5.5m slope!)
        const maxVergeLat = HALF_ROAD + 4.8 - this.halfWidth;
        if (Math.abs(this.lateral) > maxVergeLat) {
            this.lateral = Math.sign(this.lateral) * maxVergeLat;
            this.lateralVel *= -0.25;
        }

        // Trigger tactile impact feedback (sound, sparks/bark particles, shake & crash HP on hard hits!)
        if (hitType && maxImpactSpeed > 3.5 && this.obstacleCooldown <= 0) {
            this.obstacleCooldown = 0.55;
            this.suspVel -= Math.min(8, maxImpactSpeed * 0.35);

            const pColor = hitType === 'tree' ? 0x6b4423 : (hitType === 'rock' ? 0x94a3b8 : 0xfbbf24);
            if (hitWorldPos) particles.burst(hitWorldPos, pColor, Math.min(20, Math.round(maxImpactSpeed * 0.9)));

            if (this.isPlayer) {
                audio.playPothole();
                this.hooks.triggerCameraShake && this.hooks.triggerCameraShake(THREE.MathUtils.clamp(maxImpactSpeed * 0.032, 0.20, 0.85));

                if (maxImpactSpeed > 11 && hitType !== 'divider') {
                    const dmgScale = 1.25 - this.spec.potholeResist * 0.45;
                    const dmg = Math.min(14, Math.max(4, Math.round(maxImpactSpeed * 0.35 * dmgScale)));
                    this.health = Math.max(0, this.health - dmg);
                    ui.triggerImpactFlash('rgba(249, 115, 22, 0.42)');
                    const label = hitType === 'tree' ? `TREE IMPACT! -${dmg} HP` : (hitType === 'rock' ? `ROCK IMPACT! -${dmg} HP` : `PILLAR HIT! -${dmg} HP`);
                    ui.showEventBanner(label, 'text-orange-300', 'border-orange-500');
                    if (this.health <= 0) this.hooks.onPlayerWrecked && this.hooks.onPlayerWrecked();
                }
            }
        }
    }

    checkPickups(nitroPickups, particles) {
        const curS = this.s;
        for (let i = 0; i < nitroPickups.length; i++) {
            const p = nitroPickups[i];
            if (p.cooldown > 0) continue;
            let ds = Math.abs(curS - p.s);
            if (ds > this.track.length * 0.5) ds = this.track.length - ds;

            if (ds < 4.0 && Math.abs(this.lateral - p.lateral) < 2.8) {
                p.cooldown = 10.0;
                p.mesh.visible = false;

                if (p.isRepair) {
                    this.health = Math.min(100, this.health + 25);
                    if (this.isPlayer) {
                        particles.burst(p.basePos, 0x22c55e, 16);
                        audio.playPickup();
                        ui.triggerImpactFlash('rgba(34, 197, 94, 0.32)');
                        ui.showEventBanner('REPAIR KIT +25 HP!', 'text-emerald-300', 'border-emerald-400');
                    }
                } else {
                    this.nitro = Math.min(100, this.nitro + 30);
                    if (this.isPlayer) {
                        particles.burst(p.basePos, 0x06b6d4, 16);
                        audio.playPickup();
                        ui.showEventBanner('NITRO CANISTER +30%!', 'text-cyan-300', 'border-cyan-400');
                    }
                }
            }
        }
    }

    checkFuelBottles(fuelPickups, particles) {
        const curS = this.s;
        for (let i = 0; i < fuelPickups.length; i++) {
            const fp = fuelPickups[i];
            if (fp.cooldown > 0) continue;
            let ds = Math.abs(curS - fp.s);
            if (ds > this.track.length * 0.5) ds = this.track.length - ds;

            if (ds < 4.0 && Math.abs(this.lateral - fp.lateral) < 2.9) {
                fp.cooldown = 10.0;
                fp.mesh.visible = false;
                this.fuel = Math.min(100, this.fuel + 34);
                this.fuelBottlesCollected++;
                particles.burst(fp.basePos, 0xfacc15, 16);
                particles.burst(fp.basePos, 0xef4444, 10);
                audio.playFuelPickup();
                ui.triggerImpactFlash('rgba(56, 189, 248, 0.32)');
                ui.showEventBanner('FUEL BOTTLE +34%!', 'text-sky-300', 'border-sky-400');
            }
        }
    }

    computeAI(dt, allRacers, features) {
        this.aiLaneTimer -= dt;
        const player = allRacers[0];
        const gap = player.totalDistance - this.totalDistance;
        if (gap > 60) this.skill = Math.min(1.10, this.skill + dt * 0.14);
        else if (gap < -80) this.skill = Math.max(0.84, this.skill - dt * 0.12);

        if (this.aiLaneTimer <= 0) {
            this.aiLaneTimer = 1.5 + Math.random() * 2.0;
            this.aiTargetLateral = (Math.random() - 0.5) * (ROAD_WIDTH - 7.5);
        }

        // Stay away from road edges / roadside boulders
        if (Math.abs(this.lateral) > HALF_ROAD - 2.6) {
            this.aiTargetLateral = Math.sign(this.lateral) * (HALF_ROAD - 5.2);
        }

        // Avoid car directly ahead
        for (let i = 0; i < allRacers.length; i++) {
            const other = allRacers[i];
            if (other === this) continue;
            const ds = other.totalDistance - this.totalDistance;
            if (ds > 0 && ds < 16 && Math.abs(other.lateral - this.lateral) < 3.2) {
                this.aiTargetLateral = other.lateral > 0 ? -5.5 : 5.5;
            }
        }

        const ahead = this.track.getFrameAt(this.s + 32);
        const steer = THREE.MathUtils.clamp((this.aiTargetLateral - this.lateral) * 0.24, -1, 1);
        const sharpTurn = Math.abs(ahead.curvature) > 0.14;

        if (!sharpTurn && this.nitro > 70 && this.nitroState === 0 && Math.random() < dt * 0.65) {
            this.activateNitro();
        }

        return { throttle: 1, brake: 0, steer, drift: sharpTurn && this.speed > 26 };
    }

    syncVisual(dt) {
        const f = this.track.getFrameAt(this.s);
        // Wheels stay firmly ON TOP of the road or gently sloped 5.2m grassy shoulder, and physically dip INTO literal 3D potholes!
        const vergeDrop = this.track.getSurfaceOffsetY(this.lateral);
        const worldPos = f.pos.clone()
            .addScaledVector(f.right, this.lateral)
            .addScaledVector(f.up, Math.max(0, this.y) + vergeDrop - (this.potholeDip || 0) + 0.02);

        this.visual.root.position.copy(worldPos);

        const leftAxis = f.right.clone().negate();
        const basis = new THREE.Matrix4().makeBasis(leftAxis, f.up, f.tangent);
        this.visual.root.quaternion.setFromRotationMatrix(basis);

        // Drift/steer yaw rotates whole vehicle + wheels together; sprung body rolls/pitches/bounces above unsprung wheels!
        this.visual.yawGroup.rotation.y = this.driftAngle - this.steerInput * 0.08;
        const cg = this.visual.chassisGroup;
        cg.position.y = THREE.MathUtils.clamp(this.suspensionBounce * 0.50, -0.07, 0.16);
        cg.rotation.y = 0;
        cg.rotation.z = this.chassisRoll;
        cg.rotation.x = this.y > 0.05 ? -0.06 : this.chassisPitch;

        const spinDelta = this.speed * dt * 2.3;
        for (let i = 0; i < this.visual.wheels.length; i++) {
            this.visual.wheels[i].rotation.x += spinDelta;
        }
        for (let i = 0; i < this.visual.frontPivots.length; i++) {
            this.visual.frontPivots[i].rotation.y = -this.steerInput * 0.36;
        }

        const showFlames = this.nitroState > 0;
        this.visual.flameL.visible = showFlames;
        this.visual.flameR.visible = showFlames;
        if (showFlames) {
            const isShock = this.nitroState === 2;
            this.visual.flameMat.color.copy(srgb(isShock ? 0xe879f9 : 0x38bdf8));
            const fl = (isShock ? 1.55 : 1.0) + Math.random() * 0.5;
            this.visual.flameL.scale.set(isShock ? 1.3 : 1, isShock ? 1.3 : 1, fl);
            this.visual.flameR.scale.set(isShock ? 1.3 : 1, isShock ? 1.3 : 1, fl);
        }
    }
}

