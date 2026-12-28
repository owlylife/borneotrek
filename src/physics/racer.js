import { ROAD_WIDTH, HALF_ROAD, SURFACE_ZONES, srgb } from '../data/catalog.js';
import { createMalaysianVehicleMesh } from '../models/vehicles.js';
import { audio } from '../audio/index.js';
import { ui } from '../ui/index.js';

export const STREAK_OVERDRIVE_THRESHOLD = 3;
export const STREAK_OVERDRIVE_DURATION_S = 3.0;
export const STREAK_STANDARD_NITRO_GAIN = 45;
export const GATE_WRONG_SPEED_MULT = 0.10;
export const GATE_WRONG_STALL_DURATION_S = 1.5;

/* =====================================================================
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
        this.is4WD = (spec.drivetrain || '').includes('4WD');
        this.isEV = !!spec.isEV;
        this.isHybrid = !!spec.isHybrid;
        this.torquePerTon = spec.torqueNm / Math.max(0.75, spec.weightKg / 1000);
        this.traitSet = new Set(spec.traits || []);
        this.rivalName = '';
        this.isRemoteHuman = false;
        this.isRemoteAi = false;
        this.nameplateSprite = null;
        this.maxHealth = Math.max(100, Number(spec.maxHealth) || 100);
        this.gateHistory = [];

        this.visual = createMalaysianVehicleMesh(spec, isPlayer);
        if (this.visual && this.visual.flameMat && this.visual.flameR) {
            this.flameMatR = this.visual.flameMat.clone();
            this.visual.flameR.material = this.flameMatR;
        } else {
            this.flameMatR = null;
        }
        scene.add(this.visual.root);

        this.reset(gridIndex);
    }

    hasTrait(name) {
        return this.traitSet.has(name);
    }

    _nearestGateLaneCenter() {
        const localHalf = (this.track && typeof this.track.getHalfWidthAt === 'function')
            ? this.track.getHalfWidthAt(this.s)
            : HALF_ROAD;
        const laneCenters = [-(localHalf * 2) / 3, 0, (localHalf * 2) / 3];
        let bestLane = 0;
        let bestDist = Infinity;
        for (let i = 0; i < laneCenters.length; i++) {
            const d = Math.abs(laneCenters[i] - this.lateral);
            if (d < bestDist) {
                bestDist = d;
                bestLane = laneCenters[i];
            }
        }
        return bestLane;
    }

    reset(gridIndex) {
        this.totalDistance = -14 - gridIndex * 10;
        this.lateral = (gridIndex % 2 === 0 ? -4.5 : 4.5);
        this.y = 0;
        this.vy = 0;
        this.speed = 0;
        this.lateralVel = 0;

        // Grounded road-slope orientation state (100% planted — zero airborne / jump / skip physics)
        this.isAirborne = false;
        this.airborneTime = 0;
        this.currentSlopeGrade = 0;
        const initGround = this._sampleGroundPoint(this.s, this.lateral);
        this.worldY = Number.isFinite(initGround.y) ? initGround.y : 0;
        this.visualQuat = new THREE.Quaternion();
        this.visualQuatInit = false;

        this.throttleInput = 0;
        this.brakeInput = 0;
        this.steerInput = 0;

        this.nitro = 40;
        this.nitroState = 0; // 0: off, 1: boost, 2: shockwave
        this.maxHealth = Math.max(100, Number(this.spec.maxHealth) || 100);
        this.health = 100;
        this.fuel = 100;     // 0..100% tank level
        this.fuelBottlesCollected = 0;
        this.lowFuelWarned = false;
        this.gateHistory = [];

        // Real-World Turbo Lag & Spring-Mass Suspension Simulation State
        this.boostLevel = this.isEV ? 1.0 : (this.spec.isTurbo ? 0.22 : 1.0);
        this.suspOffset = 0;
        this.suspVel = 0;
        this.chassisPitch = 0;
        this.chassisRoll = 0;

        this.potholeCooldown = 0;
        this.potholeDip = 0;
        this.prevPotholeDip = 0;
        this.obstacleCooldown = 0;
        this.suspensionBounce = 0;
        const zones = (this.track && Array.isArray(this.track.surfaceZones) && this.track.surfaceZones.length > 0)
            ? this.track.surfaceZones
            : SURFACE_ZONES;
        this.currentSurface = zones[0];
        this.onVerge = false;
        this.wheelSurface = 'asphalt';
        this.lateralSlip = 0;

        this.finished = false;
        this.wrecked = false;
        this.finishTime = 0;
        this.currentLap = 1;
        this.maxSpeedReached = 0;
        this.stuckTimer = 0;
        this.recoverCooldown = 0;
        this.lapMinDistance = -60;

        this.lapStartTime = 0;
        this.lapTimes = [];
        this.bestLapTime = null;
        this.completedLaps = 0;
        this.totalLapsTarget = 0;
        this.avgSpeedKmh = 0;

        // Math Telemetry (Player)
        this.mathCorrect = 0;
        this.mathWrong = 0;
        this.mathStreak = 0;
        this.bestStreak = 0;
        this.gateStreak = 0;
        this.perfectGates = false;
        this.shockwaveTimer = 0;
        this.gatePenaltyTimer = 0;
        this.barrierScrapeAccum = 0;

        // AI Navigation
        this.aiTargetLateral = this.lateral;
        this.aiLaneTimer = 1 + Math.random() * 2;

        this.syncVisual(0.016);
    }

    _sampleGroundPoint(s, lat) {
        const safeS = Number.isFinite(s) ? s : 0;
        const safeLat = Number.isFinite(lat) ? lat : 0;
        const f = this.track.getFrameAt(safeS);
        const surfOffset = this.track.getSurfaceOffsetY(safeLat);
        return f.pos.clone()
            .addScaledVector(f.right, safeLat)
            .addScaledVector(f.up, Number.isFinite(surfOffset) ? surfOffset : 0);
    }

    _sanitizePhysicsState() {
        if (!Number.isFinite(this.totalDistance)) this.totalDistance = 0;
        if (!Number.isFinite(this.speed)) this.speed = 0;
        if (!Number.isFinite(this.lateral)) this.lateral = 0;
        if (!Number.isFinite(this.lateralVel)) this.lateralVel = 0;
        if (!Number.isFinite(this.steerInput)) this.steerInput = 0;
        if (!Number.isFinite(this.boostLevel)) this.boostLevel = this.isEV ? 1.0 : 0.22;
        if (!Number.isFinite(this.suspOffset)) this.suspOffset = 0;
        if (!Number.isFinite(this.suspVel)) this.suspVel = 0;
        if (!Number.isFinite(this.suspensionBounce)) this.suspensionBounce = 0;
        if (!Number.isFinite(this.potholeDip)) this.potholeDip = 0;
        if (!Number.isFinite(this.chassisPitch)) this.chassisPitch = 0;
        if (!Number.isFinite(this.chassisRoll)) this.chassisRoll = 0;
        if (!Number.isFinite(this.worldY)) this.worldY = 0;
        if (!Number.isFinite(this.gatePenaltyTimer) || this.gatePenaltyTimer < 0) this.gatePenaltyTimer = 0;
    }

    get s() {
        const len = this.track && Number.isFinite(this.track.length) && this.track.length > 0 ? this.track.length : 1;
        const dist = Number.isFinite(this.totalDistance) ? this.totalDistance : 0;
        return ((dist % len) + len) % len;
    }

    triggerStreakShockwave(durationSec = STREAK_OVERDRIVE_DURATION_S) {
        const dur = Number.isFinite(durationSec) && durationSec > 0 ? durationSec : STREAK_OVERDRIVE_DURATION_S;
        this.gatePenaltyTimer = 0;
        this.shockwaveTimer = Math.max(this.shockwaveTimer, dur);
        this.nitro = 100;
        this.nitroState = 2;
    }

    applyWrongGatePenalty(durationSec = GATE_WRONG_STALL_DURATION_S) {
        const dur = Number.isFinite(durationSec) && durationSec > 0 ? durationSec : GATE_WRONG_STALL_DURATION_S;
        this.mathStreak = 0;
        this.gateStreak = 0;
        this.perfectGates = false;
        this.shockwaveTimer = 0;
        this.nitroState = 0;
        this.gatePenaltyTimer = Math.max(this.gatePenaltyTimer, dur);
        this.stuckTimer = 0;
        const curSpd = Number.isFinite(this.speed) ? this.speed : 0;
        this.speed = curSpd > 0 ? (curSpd * GATE_WRONG_SPEED_MULT) : 0;
        this.boostLevel = this.isEV ? 0.30 : 0.10;
    }

    activateNitro() {
        if (this.gatePenaltyTimer > 0) {
            this.nitroState = 0;
            return;
        }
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

    recoverToTrack() {
        if (this.finished || this.recoverCooldown > 0) return false;
        this.recoverCooldown = 2.0;
        this.lateral = 0;
        this.lateralVel = 0;
        this.potholeDip = 0;
        this.stuckTimer = 0;
        if (this.speed < 4.0) {
            this.totalDistance += 2.2;
        }
        this.speed = Math.max(8.0, this.speed * 0.5);
        this.syncVisual(0);
        if (this.isPlayer) {
            audio.playPickup();
            ui.showEventBanner('TRACK RECOVERY', 'text-[#00e5ff]', 'border-[#00e5ff]');
        }
        return true;
    }

    setDriverNameplate(name) {
        const cleanName = String(name || '').trim().slice(0, 20);
        if (cleanName) this.rivalName = cleanName;
        if (this.nameplateSprite) {
            if (this.nameplateSprite.material) {
                if (this.nameplateSprite.material.map) this.nameplateSprite.material.map.dispose();
                this.nameplateSprite.material.dispose();
            }
            if (this.visual && this.visual.root) {
                this.visual.root.remove(this.nameplateSprite);
            }
            this.nameplateSprite = null;
        }
        if (!cleanName || typeof document === 'undefined' || typeof THREE === 'undefined' || !this.visual || !this.visual.root) {
            return;
        }
        const canvas = document.createElement('canvas');
        canvas.width = 256;
        canvas.height = 64;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.fillStyle = 'rgba(13, 15, 18, 0.86)';
        ctx.fillRect(6, 10, canvas.width - 12, canvas.height - 20);
        ctx.strokeStyle = this.isRemoteHuman ? '#00e5ff' : '#ff4d00';
        ctx.lineWidth = 4;
        ctx.strokeRect(6, 10, canvas.width - 12, canvas.height - 20);

        ctx.font = '800 26px system-ui, -apple-system, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = '#f8fafc';
        ctx.fillText(cleanName.toUpperCase(), canvas.width * 0.5, canvas.height * 0.5 + 1, canvas.width - 28);

        const tex = new THREE.CanvasTexture(canvas);
        tex.encoding = THREE.sRGBEncoding;
        tex.needsUpdate = true;
        const mat = new THREE.SpriteMaterial({
            map: tex,
            transparent: true,
            depthTest: true,
            depthWrite: false
        });
        mat.userData = { isNameplateMap: true };
        const sprite = new THREE.Sprite(mat);
        const carH = (this.spec && this.spec.dimensionsMm && this.spec.dimensionsMm.height)
            ? (this.spec.dimensionsMm.height / 1000)
            : 1.6;
        sprite.position.set(0, carH + 1.15, 0);
        sprite.scale.set(3.2, 0.8, 1);
        this.visual.root.add(sprite);
        this.nameplateSprite = sprite;
    }

    applyRemoteState(pkt, dt = 0.016) {
        if (!pkt) return;
        this._sanitizePhysicsState();
        const safeDt = Number.isFinite(dt) ? Math.max(0, Math.min(0.1, dt)) : 0.016;
        const trackLen = (this.track && Number.isFinite(this.track.length) && this.track.length > 0)
            ? this.track.length
            : 5500;

        const rawS = Number.isFinite(pkt.s) ? pkt.s : this.totalDistance;
        const rawLat = Number.isFinite(pkt.lat) ? pkt.lat : (Number.isFinite(pkt.lateral) ? pkt.lateral : this.lateral);
        const rawSpd = Number.isFinite(pkt.spd) ? pkt.spd : (Number.isFinite(pkt.speed) ? pkt.speed : this.speed);
        const rawYaw = Number.isFinite(pkt.yaw) ? pkt.yaw : (Number.isFinite(pkt.steerInput) ? pkt.steerInput : 0);
        const rawNitro = Number.isFinite(pkt.nitro) ? pkt.nitro : (Number.isFinite(pkt.nitroState) ? pkt.nitroState : 0);
        const rawLap = Number.isFinite(pkt.lap) ? Math.max(1, Math.round(pkt.lap)) : this.currentLap;
        const rawFinished = Boolean(pkt.finished);
        const rawFinishTime = Number.isFinite(pkt.finishTime) ? pkt.finishTime : this.finishTime;

        let targetDist = Number.isFinite(pkt.totalDistance) ? pkt.totalDistance : rawS;
        if (!Number.isFinite(pkt.totalDistance) && rawLap > 1 && rawS < (rawLap - 1) * trackLen - 60) {
            targetDist = (rawLap - 1) * trackLen + rawS;
        }

        if (Math.abs(targetDist - this.totalDistance) > 45) {
            this.totalDistance = targetDist;
        } else {
            this.totalDistance = THREE.MathUtils.lerp(this.totalDistance, targetDist, Math.min(1, safeDt * 14));
        }

        const localHalfRoad = (this.track && typeof this.track.getHalfWidthAt === 'function')
            ? this.track.getHalfWidthAt(this.s)
            : HALF_ROAD;

        const latBlend = Math.min(1, safeDt * 14);
        this.lateral = THREE.MathUtils.lerp(
            this.lateral,
            THREE.MathUtils.clamp(rawLat, -(localHalfRoad + 5.0), localHalfRoad + 5.0),
            latBlend
        );
        this.speed = THREE.MathUtils.lerp(this.speed, THREE.MathUtils.clamp(rawSpd, -30, 160), latBlend);
        this.steerInput = THREE.MathUtils.lerp(this.steerInput, THREE.MathUtils.clamp(rawYaw, -1.5, 1.5), Math.min(1, safeDt * 16));
        this.nitroState = Math.max(0, Math.min(2, Math.round(rawNitro)));
        this.currentLap = rawLap;
        this.completedLaps = Math.max(0, rawFinished ? rawLap : rawLap - 1);
        this.finished = rawFinished;
        if (rawFinished && rawFinishTime > 0) {
            this.finishTime = rawFinishTime;
        }

        const rollScale = (0.035 + this.spec.suspTravel * 0.16) * this.cogRollMult;
        const targetRoll = THREE.MathUtils.clamp(-this.steerInput * rollScale * THREE.MathUtils.clamp(this.speed / 28, 0.2, 1.25), -0.14, 0.14);
        this.chassisRoll = THREE.MathUtils.lerp(this.chassisRoll, targetRoll, Math.min(1, safeDt * 8));

        const frame = this.track.getFrameAt(this.s);
        this.currentSurface = frame.surface;
        const surfType = frame.surface.type;
        this.onVerge = Math.abs(this.lateral) > localHalfRoad;
        this.wheelSurface = this.onVerge
            ? 'shoulder'
            : ((surfType === 'dirt' && (frame.surface.mudFactor || 0) >= 0.5) ? 'mud' : surfType);
        this.currentSlopeGrade = frame.tangent.y;

        const kmh = Math.max(0, this.speed * 3.6);
        if (kmh > this.maxSpeedReached) this.maxSpeedReached = kmh;

        this.syncVisual(safeDt);
    }

    update(dt, input, features, particles, allRacers, totalLaps, raceTime, mathGates, gameState, weatherGripMult = 1.0) {
        if (this.isRemoteHuman || this.isRemoteAi) return;
        this._sanitizePhysicsState();
        if (!Number.isFinite(dt) || dt <= 0) return;

        if (this.potholeCooldown > 0) this.potholeCooldown -= dt;
        if (this.obstacleCooldown > 0) this.obstacleCooldown -= dt;
        if (this.recoverCooldown > 0) this.recoverCooldown -= dt;

        const inStreakShockwave = this.shockwaveTimer > 0;
        if (inStreakShockwave) {
            this.shockwaveTimer = Math.max(0, this.shockwaveTimer - dt);
        }

        const inGatePenalty = this.gatePenaltyTimer > 0;
        if (inGatePenalty) {
            this.gatePenaltyTimer = Math.max(0, this.gatePenaltyTimer - dt);
            this.nitroState = 0;
        }

        const frame = this.track.getFrameAt(this.s);
        this.currentSurface = frame.surface;
        const surfType = frame.surface.type;
        const localHalfRoad = (this.track && typeof this.track.getHalfWidthAt === 'function')
            ? this.track.getHalfWidthAt(this.s)
            : HALF_ROAD;
        const onVerge = Math.abs(this.lateral) > localHalfRoad;
        this.onVerge = onVerge;
        this.wheelSurface = onVerge
            ? 'shoulder'
            : ((surfType === 'dirt' && (frame.surface.mudFactor || 0) >= 0.5) ? 'mud' : surfType);

        let throttle = 0, brake = 0, steer = 0;
        if (this.isPlayer && !this.finished) {
            brake = input.down ? 1 : 0;
            throttle = (input.up || input.autoGas) ? 1 : 0;
            if (brake) throttle = 0;
            steer = (input.right ? 1 : 0) - (input.left ? 1 : 0);
        } else {
            const ai = this.computeAI(dt, allRacers, features);
            throttle = ai.throttle; brake = ai.brake; steer = ai.steer;
        }

        this.throttleInput = throttle;
        this.brakeInput = brake;
        const steerLerp = 11 * Math.pow(1350 / Math.max(850, this.spec.weightKg), 0.40);
        this.steerInput = THREE.MathUtils.lerp(this.steerInput, steer, Math.min(1, dt * steerLerp));

        // ---- REAL-WORLD FUEL ECONOMY & OUT-OF-FUEL LOGIC ----
        const hasFuel = !this.isPlayer || this.fuel > 0.01;
        if (!hasFuel) {
            throttle = 0;
            this.nitroState = 0;
            if (this.speed < 2.0 && !this.finished && gameState === 'RACING') {
                this.hooks.onPlayerOutOfFuel && this.hooks.onPlayerOutOfFuel();
            }
        }

        // ---- REAL-WORLD TURBO LAG / BOOST SPOOL SIMULATION (ICE, TURBO, HYBRID & PURE EV) ----
        if (this.isEV) {
            this.boostLevel = 1.0;
        } else if (this.spec.isTurbo) {
            if (throttle > 0 && hasFuel) {
                const antiLagBonus = this.hasTrait('baja_anti_lag_response') ? 1.45 : 1.0;
                const spoolRate = (1.0 / Math.max(0.08, this.spec.turboLag * 1.45)) * antiLagBonus;
                const loadBonus = this.nitroState > 0 ? 1.8 : 1.0;
                this.boostLevel = Math.min(1.0, this.boostLevel + spoolRate * loadBonus * dt);
            } else {
                const minBoost = this.hasTrait('baja_anti_lag_response') ? 0.42 : 0.10;
                this.boostLevel = Math.max(minBoost, this.boostLevel - 1.5 * dt);
            }
        } else {
            this.boostLevel = THREE.MathUtils.lerp(this.boostLevel, (throttle > 0 && hasFuel) ? 1.0 : 0.45, Math.min(1, dt * 15));
        }

        // ---- SURFACE-DEPENDENT SPEED & GRIP MULTIPLIERS ----
        let surfaceSpeedMult = 1.0;
        let surfaceGripMult = 0.72 + ((this.spec.uiRoad || 75) / 100) * 0.34;
        const offroadGripScale = 0.88 + ((this.spec.uiOffroad || 70) / 100) * 0.16;
        const safeWeatherGrip = Number.isFinite(weatherGripMult) ? THREE.MathUtils.clamp(weatherGripMult, 0.5, 1.25) : 1.0;
        const mudFactor = Math.max(0, Number(frame.surface.mudFactor) || 0);
        const mudDragScale = (this.track && this.track.stageConfig && Number(this.track.stageConfig.mudDragScale)) || 1.0;

        const offroadStat = THREE.MathUtils.clamp(Number.isFinite(this.spec.uiOffroad) ? this.spec.uiOffroad : 65, 25, 100);
        const offNorm = THREE.MathUtils.clamp((offroadStat - 32) / 68, 0, 1);

        if (surfType === 'dirt') {
            surfaceSpeedMult = this.spec.dirtMult;
            surfaceGripMult = (this.isAWD ? 0.90 : (this.spec.cat === 'suv' ? 0.78 : 0.65)) * offroadGripScale;
            if (!inStreakShockwave && mudFactor > 0.35) {
                const mudPenaltyBase = (mudFactor - 0.35) * (this.isAWD ? 0.14 : 0.24) * mudDragScale;
                const mudTraitHelp = (this.hasTrait('featherweight_mud_crawler') || this.hasTrait('torque_vectoring_mud_mode') || this.is4WD) ? 0.65 : 1.0;
                surfaceSpeedMult *= Math.max(0.65, 1.0 - mudPenaltyBase * mudTraitHelp);
                surfaceGripMult *= Math.max(0.72, 1.0 - Math.max(0, mudFactor - 0.45) * 0.18 * mudDragScale);
            }
        } else if (surfType === 'rough_gravel') {
            const V4_OFFROAD_roughSpeedMult = 0.40 + 0.50 * Math.pow(offNorm, 0.85);
            surfaceSpeedMult = this.spec.gravelMult * V4_OFFROAD_roughSpeedMult;
            surfaceGripMult = (0.56 + 0.30 * offNorm) * offroadGripScale;
        } else if (surfType === 'gravel') {
            surfaceSpeedMult = this.spec.gravelMult;
            surfaceGripMult = (this.isAWD ? 0.92 : (this.spec.cat === 'suv' ? 0.82 : 0.69)) * offroadGripScale;
        } else if (surfType === 'river') {
            surfaceSpeedMult = this.spec.riverMult;
            surfaceGripMult = (this.isAWD ? 0.84 : (this.spec.cat === 'suv' ? 0.72 : 0.56)) * offroadGripScale;
        }

        // Drivetrain-specific off-road & AWD traction bonuses across all 21 specs
        if (this.spec.drivetrain === '4WD_Baja_AWD' || this.spec.drivetrain === '4WD_FrontRearLockers') {
            if (surfType !== 'asphalt') surfaceGripMult *= 1.08;
        } else if (this.spec.drivetrain === '4WD_LowRange') {
            if (surfType !== 'asphalt') surfaceGripMult *= 1.07;
        } else if (this.spec.drivetrain === 'AWD_TriMotor' || this.spec.drivetrain === 'AWD_DualMotor') {
            surfaceGripMult *= 1.05;
        }

        // Grassy shoulder drag when running off the road edge
        if (onVerge) {
            if (!inStreakShockwave) {
                surfaceSpeedMult *= this.isAWD ? 0.88 : 0.78;
            }
            surfaceGripMult *= 0.82;
        }
        if (inStreakShockwave && (surfType === 'dirt' || surfType === 'gravel' || surfType === 'rough_gravel' || onVerge)) {
            surfaceSpeedMult = Math.max(1.0, surfaceSpeedMult);
        }

        // Handling traits from real Malaysian specs!
        if (this.hasTrait('tarmac_awd_cornering_advantage') || this.hasTrait('active_yaw_control')) {
            surfaceGripMult *= 1.08;
        }
        if (this.hasTrait('narrow_tyre_grip_limit')) {
            surfaceGripMult *= 0.94;
        }
        if (this.hasTrait('wider_tyre_patch') || this.hasTrait('multilink_rear_grip') || this.hasTrait('wide_235_tarmac_grip')) {
            surfaceGripMult *= 1.05;
        }
        if (this.hasTrait('wide_track_desert_stability') || this.hasTrait('wide_track_gravel_attack') || this.hasTrait('twin_diff_lock_traction')) {
            if (surfType !== 'asphalt') surfaceGripMult *= 1.06;
        }
        surfaceGripMult *= safeWeatherGrip;

        // Braking cancels active nitro/boost (unless in 3x+ Shockwave Overdrive)
        if (brake > 0 && this.nitroState > 0 && !inStreakShockwave) {
            this.nitroState = 0;
        }

        if (this.shockwaveTimer > 0) {
            this.nitroState = 2;
        } else if (inStreakShockwave && this.shockwaveTimer <= 0 && this.nitroState === 2) {
            this.nitroState = 0;
        }

        // Passive nitro/boost recharge when not actively boosting (locked out during wrong-gate stall window)
        if (!inGatePenalty && this.nitroState === 0 && !this.finished && gameState === 'RACING' && hasFuel) {
            const speedNorm = THREE.MathUtils.clamp(Math.abs(this.speed) / Math.max(15, this.topSpeedMs), 0, 1);
            const rechargeRate = this.speed > 4 ? (4.5 + 3.5 * speedNorm) : 2.0;
            this.nitro = Math.min(100, this.nitro + rechargeRate * dt);
        }

        // Realistic Nitro Multipliers (thrilling surge while staying within believable rally bounds!)
        let nitroSpeedMult = 1.0;
        let nitroAccelMult = 1.0;
        if (this.nitroState === 2) {
            nitroSpeedMult = 1.28;
            nitroAccelMult = 2.15;
            if (!inStreakShockwave) {
                this.nitro -= 26 * dt;
                if (this.nitro <= 0) { this.nitro = 0; this.nitroState = 0; }
            }
        } else if (this.nitroState === 1) {
            nitroSpeedMult = 1.18;
            nitroAccelMult = 1.65;
            this.nitro -= 20 * dt;
            if (this.nitro <= 0) { this.nitro = 0; this.nitroState = 0; }
        }

        // ---- REALISTIC TOP SPEED, 0-100 KM/H ACCELERATION & MOUNTAIN SLOPE GRADE PHYSICS ----
        const weightRatio = this.spec.weightKg / 1500;

        // Real road slope grade dy/ds = frame.tangent.y (positive = uphill, negative = downhill)
        const roadGrade = frame.tangent.y;
        const effectiveGrade = roadGrade;
        this.currentSlopeGrade = roadGrade;

        // Torque & 4WD climb capability factor (high-torque 4x4 pickups & AWD EVs/hybrids visibly out-climb city hatches!)
        const torqueNorm = THREE.MathUtils.clamp((this.spec.torqueNm - 90) / 520, 0, 1);
        const torqueWeightNorm = THREE.MathUtils.clamp((this.torquePerTon - 100) / 180, 0, 1);
        let climbResist = 0.12 + 0.34 * torqueNorm + 0.22 * torqueWeightNorm;
        if (this.isAWD) climbResist += 0.14;
        if (this.is4WD) climbResist += 0.08;
        if (this.hasTrait('high_torque_climb') || this.hasTrait('strong_low_end_grunt') || this.hasTrait('hybrid_rock_crawl_torque')) {
            climbResist += 0.14;
        }
        if (this.spec.drivetrain === '4WD_LowRange' || this.spec.drivetrain === '4WD_FrontRearLockers' || this.spec.drivetrain === '4WD_Baja_AWD') {
            climbResist += 0.12;
        }
        if (this.isEV || this.isHybrid) climbResist += 0.08;
        climbResist = THREE.MathUtils.clamp(climbResist, 0.12, 0.88);

        // Downhill overspeed allowance & uphill speed ceiling based on grade vs torque!
        const uphillGrade = Math.max(0, roadGrade);
        const downhillGrade = Math.max(0, -roadGrade);
        const uphillTopFactor = 1.0 - uphillGrade * (1.28 * (1.0 - climbResist * 0.72));
        const downhillTopBonus = 1.0 + Math.min(0.14, downhillGrade * 0.65);

        const targetTop = this.topSpeedMs * surfaceSpeedMult * nitroSpeedMult * uphillTopFactor * downhillTopBonus * (this.isPlayer ? 1.0 : this.skill);

        // Powerband & trait shaping (keeps true 0-100 time dead-on while feeling distinct per powertrain!)
        let powerCurveMult = 1.0;
        if (this.spec.isTurbo && !this.isEV && !this.isHybrid) {
            powerCurveMult *= (0.78 + 0.22 * this.boostLevel);
        }
        if ((this.hasTrait('instant_ev_launch') || this.hasTrait('instant_690nm_catapult') || this.hasTrait('explosive_dual_motor_launch') || this.hasTrait('tri_motor_awd_launch') || this.hasTrait('instant_315nm_corner_exit')) && this.speed < 22) {
            powerCurveMult *= 1.08;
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
        if ((this.hasTrait('fast_dct_shifts') || this.hasTrait('crisp_7dct_downshifts')) && this.speed > 14) {
            powerCurveMult *= 1.03;
        }
        if (this.hasTrait('boxy_aero_drag') && this.speed > 36) {
            powerCurveMult *= 0.94;
        }

        const prevSpeed = this.speed;
        if (throttle > 0) {
            // Gravity force along road slope: uphill pulls back strongly on low-torque FWD, downhill accelerates!
            let slopeAccel = 0;
            if (effectiveGrade > 0.005) {
                const rawGravityPull = effectiveGrade * 13.8;
                const nitroClimbHelp = this.nitroState > 0 ? 0.45 : 1.0;
                slopeAccel = -rawGravityPull * (1.0 - climbResist * 0.68) * nitroClimbHelp;
            } else if (effectiveGrade < -0.005) {
                slopeAccel = (-effectiveGrade) * 10.2;
            }

            if (this.speed < targetTop) {
                const vRatio = Math.max(0, this.speed) / Math.max(1, targetTop);
                const dragExp = this.hasTrait('low_top_speed_cap') ? 2.8 : (this.hasTrait('low_aero_drag') ? 2.2 : 2.0);
                const aeroDrop = Math.max(0.06, 1.0 - Math.pow(vRatio, dragExp));
                const tractionMult = this.isAWD ? (0.84 + 0.16 * surfaceSpeedMult) : (0.66 + 0.34 * surfaceSpeedMult);
                // Extra low-end torque punch on steep climbs for high-torque 4x4s
                const torqueClimbBoost = (uphillGrade > 0.08 && (this.isAWD || this.spec.torqueNm >= 400))
                    ? (1.0 + uphillGrade * climbResist * 1.45)
                    : 1.0;
                const penaltyRecovFrac = inGatePenalty
                    ? THREE.MathUtils.clamp(1.0 - (this.gatePenaltyTimer / GATE_WRONG_STALL_DURATION_S), 0, 1)
                    : 1.0;
                const penaltyThrottleMult = inGatePenalty ? (0.18 + 0.34 * penaltyRecovFrac) : 1.0;
                const driveAccel = this.baseAccelMs2 * powerCurveMult * nitroAccelMult * tractionMult * aeroDrop * torqueClimbBoost * penaltyThrottleMult;
                const netAccel = driveAccel + slopeAccel;
                if (inGatePenalty) {
                    const stallCap = Math.min(targetTop, Math.max(8.5, this.topSpeedMs * (0.24 + 0.28 * penaltyRecovFrac)));
                    this.speed = Math.max(0, Math.min(stallCap, this.speed + netAccel * dt));
                } else {
                    this.speed = Math.min(targetTop, this.speed + netAccel * dt);
                    // Ensure even the weakest city hatch never stalls backwards on a 22% grade while on throttle
                    const minClimbSpeed = Math.min(targetTop, 13.5 + climbResist * 10.0);
                    if (this.speed >= 0 && this.speed < minClimbSpeed && netAccel < 0) {
                        this.speed = Math.max(this.speed, minClimbSpeed * 0.85);
                    }
                }
                if (this.speed < 0) this.speed = 0;
            } else {
                const decelRate = (surfType === 'rough_gravel')
                    ? (4.4 - 1.4 * offNorm)
                    : ((surfType === 'river') ? 3.2 : (onVerge ? 2.6 : (uphillGrade > 0.10 ? 2.4 : 1.6)));
                this.speed = THREE.MathUtils.lerp(this.speed, targetTop, Math.min(1, dt * decelRate));
            }
        } else if (brake > 0) {
            // Realistic braking (~0.75G–0.95G), transitioning into controlled reverse creep when stopped
            if (this.speed > 0.35) {
                let brakePower = (15.5 / Math.pow(weightRatio, 0.22)) * this.tyreGripFactor * surfaceGripMult;
                if (this.hasTrait('heavy_braking_inertia')) brakePower *= 0.86;
                if (this.hasTrait('lightweight_braking')) brakePower *= 1.12;
                if (this.isEV || this.isHybrid) brakePower *= 1.06;
                brakePower += effectiveGrade * 8.5; // Uphill helps stop; downhill extends braking distance
                this.speed = Math.max(0, this.speed - Math.max(4.0, brakePower) * dt);
            } else if (this.isPlayer && hasFuel && !this.finished) {
                this.speed = Math.max(-9.5, this.speed - 6.8 * dt);
            } else {
                this.speed = 0;
            }
        } else {
            // Engine braking + aerodynamic rolling resistance + slope gravity
            if (this.speed >= 0) {
                const coastDrag = (hasFuel ? 2.2 : 3.4) + 0.0028 * this.speed * this.speed + effectiveGrade * 9.8;
                this.speed = Math.max(0, this.speed - coastDrag * dt);
            } else {
                this.speed = Math.min(0, this.speed + 5.5 * dt);
            }
        }

        // Burn Fuel proportionally to real-world L/100km, tank capacity, terrain resistance, climb grade & Nitro load
        if (this.isPlayer && !this.finished && this.fuel > 0) {
            const terrainFuelMult = surfType === 'river' ? 1.50 : (surfType === 'rough_gravel' ? 1.32 : (surfType === 'dirt' ? 1.25 : (surfType === 'gravel' ? 1.15 : 1.0)));
            const nitroFuelMult = this.nitroState === 2 ? 1.65 : (this.nitroState === 1 ? 1.32 : 1.0);
            const climbFuelMult = 1.0 + Math.max(0, roadGrade) * 1.6;
            const throttleLoad = throttle > 0 ? (0.42 + 0.58 * (Math.abs(this.speed) / Math.max(1, this.topSpeedMs))) : 0.10;
            const burnPerSec = (this.spec.fuelL100 / Math.pow(this.spec.tankL, 0.42)) * 1.22 * throttleLoad * terrainFuelMult * nitroFuelMult * climbFuelMult;
            this.fuel = Math.max(0, this.fuel - burnPerSec * dt);

            if (this.fuel < 22 && !this.lowFuelWarned) {
                this.lowFuelWarned = true;
                ui.showEventBanner('LOW FUEL! GRAB A FUEL BOTTLE!', 'text-rose-300', 'border-rose-500');
            } else if (this.fuel >= 30) {
                this.lowFuelWarned = false;
            }
        }

        const kmh = Math.max(0, this.speed * 3.6);
        if (kmh > this.maxSpeedReached) this.maxSpeedReached = kmh;

        // Lateral Steering shaped by Wheelbase, Tyre Width, Weight & Traits (true manual cornering: zero implicit corner auto-steer!)
        const wbAgility = 2.75 / this.wheelbaseM;
        const weightSteerFactor = Math.pow(1350 / Math.max(850, this.spec.weightKg), 0.48);
        const baseHandling = 17.5 * Math.pow(wbAgility, 0.55) * this.tyreGripFactor * weightSteerFactor;
        const traitSteerBonus = (this.hasTrait('agile_turn_in') || this.hasTrait('tight_turning_circle') || this.hasTrait('razor_sharp_turn_in') || this.hasTrait('unbeatable_tight_trail_agility')) ? 1.08 : 1.0;
        const steerPower = baseHandling * traitSteerBonus * surfaceGripMult;
        const speedFactor = THREE.MathUtils.clamp(Math.abs(this.speed) / 12, 0.25, 1.0);
        const reverseSteerSign = this.speed < -0.2 ? -1 : 1;
        const steerCommand = this.steerInput * reverseSteerSign;

        let netCornerOutward = 0;
        if (this.isPlayer) {
            // True manual cornering: without steering input, car continues along its straight tangent out of the curve into corners/barriers
            const speedAbsTurn = Math.abs(this.speed);
            const geomOutward = frame.curvature * speedAbsTurn * 0.95;
            const dynCentrifugal = frame.curvature * (this.speed * this.speed) * (0.0042 * Math.pow(weightRatio, 0.58) / Math.max(0.55, surfaceGripMult * this.tyreGripFactor));
            const gripCarve = THREE.MathUtils.clamp(surfaceGripMult * this.tyreGripFactor * Math.pow(wbAgility, 0.35), 0.65, 1.25);
            const intoCornerAlign = (steerCommand * frame.curvature < 0)
                ? Math.min(1.0, Math.abs(steerCommand) * (0.86 + 0.18 * gripCarve))
                : 0;
            netCornerOutward = geomOutward * (1.0 - intoCornerAlign) + dynCentrifugal;
        } else {
            netCornerOutward = frame.curvature * (this.speed * this.speed) * (0.0032 * Math.pow(weightRatio, 0.62) / Math.max(0.55, surfaceGripMult * this.tyreGripFactor));
        }
        const desiredLatVel = steerCommand * steerPower * speedFactor + netCornerOutward;

        const baseLatResp = (surfType === 'dirt' || surfType === 'gravel' || surfType === 'rough_gravel') ? 5.4 : 10.2;
        const latResponse = baseLatResp / Math.pow(weightRatio, 0.52);
        this.lateralVel = THREE.MathUtils.lerp(this.lateralVel, desiredLatVel, Math.min(1, dt * latResponse));

        this.lateral += this.lateralVel * dt;

        const speedAbs = Math.abs(this.speed);
        const latRatio = speedAbs > 4 ? Math.abs(this.lateralVel) / Math.max(8, speedAbs * 0.45) : 0;
        const gripThreshold = 0.42 * surfaceGripMult * this.tyreGripFactor;
        this.lateralSlip = THREE.MathUtils.clamp(Math.max(0, latRatio - gripThreshold) * 1.65, 0, 1);

        // Outer rally shoulder & corner guardrail boundary (zero inward wall-repulsion bounce during manual driving!)
        const maxVergeLat = localHalfRoad + 4.8 - this.halfWidth;
        if (Math.abs(this.lateral) > maxVergeLat) {
            const wallSign = Math.sign(this.lateral) || 1;
            const closingLatSpeed = this.lateralVel * wallSign;
            this.lateral = wallSign * maxVergeLat;

            if (this.isPlayer) {
                if (closingLatSpeed > 0) this.lateralVel = 0;

                if (closingLatSpeed > 3.0) {
                    const hitScrub = THREE.MathUtils.clamp(closingLatSpeed * 0.032, 0.08, 0.44);
                    this.speed = Math.max(0, this.speed * (1.0 - hitScrub));
                    audio.playImpact(THREE.MathUtils.clamp((closingLatSpeed - 1.5) / 13, 0.22, 0.88), 'barrier');
                    this.hooks.triggerCameraShake && this.hooks.triggerCameraShake(THREE.MathUtils.clamp(closingLatSpeed * 0.035, 0.18, 0.72));
                    if (particles) {
                        const wallPos = frame.pos.clone()
                            .addScaledVector(frame.right, this.lateral + wallSign * this.halfWidth * 0.9)
                            .addScaledVector(frame.up, 0.55);
                        particles.burst(wallPos, 0xfbbf24, Math.min(16, Math.max(6, Math.round(closingLatSpeed))));
                    }
                    if (!this.finished && closingLatSpeed > 7.2 && this.speed > 7 && this.obstacleCooldown <= 0) {
                        this.obstacleCooldown = 0.85;
                        const damageScale = 100 / Math.max(100, this.maxHealth || Number(this.spec.maxHealth) || 100);
                        const dmgScale = (1.25 - this.spec.potholeResist * 0.45) * damageScale;
                        const dmg = Math.min(6, Math.max(2, Math.round(closingLatSpeed * 0.36 * dmgScale)));
                        this.health = Math.max(0, this.health - dmg);
                        ui.triggerImpactFlash('rgba(249, 115, 22, 0.40)');
                        ui.showEventBanner(`CORNER BARRIER! -${dmg} HP`, 'text-orange-300', 'border-orange-500');
                        if (this.health <= 0) this.hooks.onPlayerWrecked && this.hooks.onPlayerWrecked();
                    }
                } else if (desiredLatVel * wallSign > 0.6 && this.speed > 2.5) {
                    // Continuous scraping drag when failing to steer away from corner barrier
                    this.speed = Math.max(0, this.speed - (7.8 + this.speed * 0.30) * dt);
                    this.barrierScrapeAccum = (this.barrierScrapeAccum || 0) + dt;
                    if (this.barrierScrapeAccum >= 0.18) {
                        this.barrierScrapeAccum = 0;
                        audio.playImpact(0.24, 'barrier');
                        if (particles) {
                            const scrapePos = frame.pos.clone()
                                .addScaledVector(frame.right, this.lateral + wallSign * this.halfWidth * 0.9)
                                .addScaledVector(frame.up, 0.45);
                            particles.burst(scrapePos, 0xf97316, 4);
                        }
                    }
                }
            } else {
                this.lateralVel *= -0.35;
                this.speed *= 0.96;
            }
        } else {
            this.barrierScrapeAccum = 0;
        }

        // Advance along track (clamp reverse so lap boundaries never decrement)
        this.totalDistance += this.speed * dt;
        const minDistFloor = this.currentLap <= 1
            ? this.lapMinDistance
            : ((this.currentLap - 1) * this.track.length + 1.0);
        if (this.totalDistance < minDistFloor) {
            this.totalDistance = minDistFloor;
            if (this.speed < 0) this.speed = 0;
        }

        // Solid collision solver against ALL boulders, rainforest trees, arch pillars & math-gate pillars!
        this.resolveObstacleCollisions(features, mathGates, particles);

        // Stuck-car auto-glide ONLY for AI bots (never auto-centers manual player!)
        if (!this.isPlayer && !inGatePenalty && throttle > 0 && hasFuel && !this.finished && gameState === 'RACING' && this.speed >= 0 && this.speed < 2.2) {
            this.stuckTimer += dt;
            if (this.stuckTimer > 1.2) {
                let recovSign = this.lateral !== 0 ? -Math.sign(this.lateral) : 1;
                if (mathGates && mathGates.active && Math.abs(mathGates.gateDistance - this.totalDistance) < 12) {
                    const delta = this._nearestGateLaneCenter() - this.lateral;
                    recovSign = Math.abs(delta) > 0.05 ? Math.sign(delta) : 1;
                }
                this.lateral += recovSign * 3.8 * dt;
                this.lateralVel = recovSign * 4.5;
                this.speed = Math.max(this.speed, 6.5);
                this.resolveObstacleCollisions(features, mathGates, particles);
                if (this.speed >= 5.0) this.stuckTimer = 0;
            }
        } else {
            this.stuckTimer = 0;
        }

        // Check lap progression
        const computedLap = Math.floor(Math.max(0, this.totalDistance) / this.track.length) + 1;
        if (computedLap > this.currentLap && !this.finished) {
            const lapDuration = Math.max(0.01, raceTime - this.lapStartTime);
            this.lapTimes.push(lapDuration);
            this.lapStartTime = raceTime;
            this.bestLapTime = this.bestLapTime === null ? lapDuration : Math.min(this.bestLapTime, lapDuration);
            this.completedLaps = Math.min(totalLaps, this.lapTimes.length);
            this.totalLapsTarget = totalLaps;

            if (computedLap > totalLaps) {
                this.finished = true;
                this.finishTime = raceTime;
                this.currentLap = totalLaps;
                this.completedLaps = totalLaps;
                this.totalLapsTarget = totalLaps;
                this.avgSpeedKmh = ((this.track.length * totalLaps) / Math.max(0.1, raceTime)) * 3.6;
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
            const leafFactor = this.hasTrait('leaf_spring_rear_bounce') ? 1.18 : (this.hasTrait('coil_rear_compliance') ? 0.80 : 1.0);
            if (surfType === 'rough_gravel') {
                const chatter = Math.sin(raceTime * 28 + this.totalDistance * 1.45) * 15.0
                    + Math.cos(raceTime * 43 + this.totalDistance * 2.35) * 7.0;
                bumpForce = chatter * (1.28 - 0.44 * offNorm) * leafFactor;
                if (this.isPlayer && this.hooks && typeof this.hooks.triggerCameraShake === 'function') {
                    this.hooks.triggerCameraShake(THREE.MathUtils.clamp((this.speed / 44) * (0.10 - 0.035 * offNorm), 0.025, 0.115));
                }
            } else if (surfType === 'dirt' || surfType === 'gravel' || onVerge) {
                const roughness = (surfType === 'dirt' || onVerge) ? 10.5 : 7.5;
                bumpForce = Math.sin(raceTime * 20 + this.totalDistance * 0.9) * roughness * leafFactor;
            } else if (surfType === 'river') {
                bumpForce = Math.sin(raceTime * 13) * 4.5;
            }
        }
        const maxTravel = Math.max(0.05, this.spec.suspTravel || 0.2);
        const suspSubSteps = Math.max(1, Math.ceil(dt / 0.01));
        const suspDt = dt / suspSubSteps;
        let bottomedOutAudio = false;
        let worstBottomVel = 0;
        if (!Number.isFinite(this.suspOffset)) this.suspOffset = 0;
        if (!Number.isFinite(this.suspVel)) this.suspVel = 0;

        for (let si = 0; si < suspSubSteps; si++) {
            const springAccel = -this.spec.suspStiff * this.suspOffset - this.spec.suspDamp * this.suspVel + bumpForce;
            this.suspVel = THREE.MathUtils.clamp(this.suspVel + springAccel * suspDt, -5.5, 5.5);
            const rawNextSusp = this.suspOffset + this.suspVel * suspDt;
            if (rawNextSusp <= -maxTravel) {
                if (rawNextSusp <= -maxTravel * 0.94 && this.suspVel < -2.6) {
                    bottomedOutAudio = true;
                    worstBottomVel = Math.min(worstBottomVel, this.suspVel);
                }
                this.suspOffset = -maxTravel;
                if (this.suspVel < 0) this.suspVel = 0;
            } else if (rawNextSusp >= maxTravel) {
                this.suspOffset = maxTravel;
                if (this.suspVel > 0) this.suspVel = 0;
            } else {
                if (rawNextSusp <= -maxTravel * 0.94 && this.suspVel < -2.6) {
                    bottomedOutAudio = true;
                    worstBottomVel = Math.min(worstBottomVel, this.suspVel);
                }
                this.suspOffset = rawNextSusp;
            }
        }
        if (this.isPlayer && bottomedOutAudio && this.speed > 8) {
            audio.playImpact(THREE.MathUtils.clamp((-worstBottomVel - 2.2) / 9.0, 0.20, 0.88), 'suspension');
        }
        this.suspensionBounce = this.suspOffset;

        const longAccel = (this.speed - prevSpeed) / Math.max(0.001, dt);
        const targetPitch = THREE.MathUtils.clamp(-longAccel * (0.0032 + this.spec.suspTravel * 0.012), -0.075, 0.075);
        const rollScale = (0.035 + this.spec.suspTravel * 0.16) * this.cogRollMult * (this.hasTrait('higher_ride_height_roll') ? 1.14 : 1.0);
        const targetRoll = THREE.MathUtils.clamp(-this.steerInput * rollScale * THREE.MathUtils.clamp(this.speed / 28, 0.2, 1.25), -0.14, 0.14);
        this.chassisPitch = THREE.MathUtils.lerp(this.chassisPitch, targetPitch, Math.min(1, dt * 8));
        this.chassisRoll = THREE.MathUtils.lerp(this.chassisRoll, targetRoll, Math.min(1, dt * 8));

        // ---- TERRAIN PARTICLES (UPGRADED POOLED SPRITES ON HIGH+ / CLASSIC FALLBACK ON LOW-MED) ----
        if (particles && particles.wheelParticlesEnabled && typeof particles.spawnWheelPlume === 'function') {
            if (Math.abs(this.speed) > 3.5) {
                const carPos = frame.pos.clone()
                    .addScaledVector(frame.right, this.lateral)
                    .addScaledVector(frame.up, 0.08);
                particles.spawnWheelPlume({
                    pos: carPos,
                    forward: frame.tangent,
                    right: frame.right,
                    up: frame.up,
                    speed: this.speed,
                    lateralSlip: this.lateralSlip * 4.5,
                    surfaceType: onVerge ? 'dirt' : surfType,
                    mudFactor: frame.surface.mudFactor || 0,
                    offRoadGrip: Number.isFinite(this.spec.uiOffroad) ? this.spec.uiOffroad : 65,
                    weatherId: (features && features.weatherId) || 'dusk',
                    halfWidth: this.halfWidth,
                    halfLength: this.halfLength,
                    isPlayer: this.isPlayer,
                    dt
                });
            }
        } else if (this.speed > 8) {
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
            } else if (surfType === 'dirt' || surfType === 'gravel' || surfType === 'rough_gravel') {
                const pChance = surfType === 'rough_gravel' ? 0.82 : (this.lateralSlip > 0.25 ? 0.78 : 0.48);
                if (Math.random() < pChance) {
                    const wSide = Math.random() > 0.5 ? this.halfWidth * 0.88 : -this.halfWidth * 0.88;
                    const dustPos = frame.pos.clone()
                        .addScaledVector(frame.right, this.lateral + wSide)
                        .addScaledVector(frame.up, 0.25)
                        .addScaledVector(frame.tangent, -this.halfLength * 0.75);
                    const dustVel = frame.up.clone().multiplyScalar(2.0 + Math.random() * 2.2)
                        .addScaledVector(frame.tangent, -3.5);
                    const dustColor = surfType === 'dirt' ? 0x9a4b21 : (surfType === 'rough_gravel' ? 0x78716c : 0xb8afa2);
                    particles.spawn(dustPos, dustVel, dustColor, 0.65, 0.45, 2.4, 2);
                }
            } else if (this.lateralSlip > 0.35 && this.speed > 18 && Math.random() < 0.45) {
                const smokePos = frame.pos.clone()
                    .addScaledVector(frame.right, this.lateral + (Math.random() > 0.5 ? this.halfWidth * 0.85 : -this.halfWidth * 0.85))
                    .addScaledVector(frame.up, 0.2)
                    .addScaledVector(frame.tangent, -this.halfLength * 0.7);
                particles.spawn(smokePos, frame.up.clone().multiplyScalar(1.5), 0xdbeafe, 0.50, 0.32, 2.0, -1);
            }
        }

        // ---- SHOCKWAVE OVERDRIVE MAGENTA/AMBER EXHAUST PARTICLES ----
        if (inStreakShockwave && this.speed > 4 && particles && Math.random() < 0.85) {
            const sideSign = Math.random() > 0.5 ? 1 : -1;
            const exhaustPos = frame.pos.clone()
                .addScaledVector(frame.right, this.lateral + sideSign * this.halfWidth * 0.45)
                .addScaledVector(frame.up, 0.38)
                .addScaledVector(frame.tangent, -this.halfLength * 1.05);
            const exhaustVel = frame.tangent.clone().multiplyScalar(-Math.max(8, this.speed * 0.45))
                .addScaledVector(frame.up, 0.8 + Math.random() * 1.2);
            const flameHex = Math.random() > 0.48 ? 0xd946ef : 0xf59e0b;
            particles.spawn(exhaustPos, exhaustVel, flameHex, 0.62, 0.26, 1.35, -1);
        }

        // ---- LITERAL 3D POTHOLE CRATER DIP & COLLISION CHECK (ASPHALT SECTIONS, 100% PLANTED) ----
        const rawHole = (!inStreakShockwave && surfType === 'asphalt' && !onVerge && features.samplePotholeDepth)
            ? features.samplePotholeDepth(this.s, this.lateral)
            : 0;
        this.potholeDip = THREE.MathUtils.lerp(this.potholeDip, rawHole * 0.78, Math.min(1, dt * 22));
        if (!inStreakShockwave && this.isPlayer && this.speed > 6 && this.speed <= 12 && rawHole > 0.14 && this.prevPotholeDip < 0.08) {
            audio.playImpact(0.26, 'pothole');
        }
        this.prevPotholeDip = rawHole;

        if (!inStreakShockwave && surfType === 'asphalt' && !onVerge && this.potholeCooldown <= 0 && this.speed > 12) {
            const curS = this.s;
            for (let i = 0; i < features.potholes.length; i++) {
                const ph = features.potholes[i];
                let ds = Math.abs(curS - ph.s);
                if (ds > this.track.length * 0.5) ds = this.track.length - ds;

                if (ds < ph.radius && Math.abs(this.lateral - ph.lateral) < ph.radius) {
                    this.potholeCooldown = 1.05;
                    const impact = 1.0 - this.spec.potholeResist;
                    const speedExcess = Math.max(0, this.speed - 10);
                    const speedDmgFactor = Math.pow(speedExcess / 26, 1.65);
                    const resistMult = 1.25 - this.spec.potholeResist * 0.72;
                    const damageScale = 100 / Math.max(100, this.maxHealth || Number(this.spec.maxHealth) || 100);
                    const dmg = Math.max(1, Math.min(8, Math.round((3.5 + 15.0 * speedDmgFactor) * resistMult * damageScale)));

                    this.speed *= (0.97 - impact * 0.22);
                    this.boostLevel *= (1.0 - impact * 0.42);
                    this.suspVel = THREE.MathUtils.clamp(this.suspVel - (3.8 + impact * 6.4), -5.5, 5.5);
                    this.lateralVel += (Math.random() - 0.5) * (2.5 + impact * 8.5);

                    const pos = this.track.toWorld(curS, this.lateral, 0.22);
                    particles.burst(pos, 0x44403c, 8);
                    particles.burst(pos, 0x38bdf8, 8); // Splash rainwater out of the recessed pothole!

                    if (this.isPlayer && !this.finished) {
                        this.health = Math.max(0, this.health - dmg);
                        const potholeIntensity = THREE.MathUtils.clamp(((this.speed - 8) / 34) * (0.65 + 0.55 * impact), 0.24, 1.0);
                        audio.playImpact(potholeIntensity, 'pothole');
                        this.hooks.triggerCameraShake && this.hooks.triggerCameraShake(0.18 + impact * 0.42 + Math.min(0.25, speedDmgFactor * 0.14));
                        ui.triggerImpactFlash('rgba(245, 158, 11, 0.36)');
                        ui.showEventBanner(dmg >= 6 ? `HEAVY POTHOLE! -${dmg} HP` : `POTHOLE HIT! -${dmg} HP`, 'text-amber-300', 'border-amber-500');
                        if (this.health <= 0) this.hooks.onPlayerWrecked && this.hooks.onPlayerWrecked();
                    }
                    break;
                }
            }
        }

        // ---- 100% PLANTED GROUNDED TRACKING (ZERO AIRBORNE / ZERO SKIPPING / ZERO HOPPING) ----
        const postGround = this._sampleGroundPoint(this.s, this.lateral);
        const safePostDip = (surfType === 'asphalt' && !onVerge && Number.isFinite(this.potholeDip))
            ? THREE.MathUtils.clamp(this.potholeDip, 0, 0.22)
            : 0;
        this.worldY = (Number.isFinite(postGround.y) ? postGround.y : 0) - safePostDip;
        this.y = 0;
        this.vy = 0;
        this.isAirborne = false;
        this.airborneTime = 0;
        this._sanitizePhysicsState();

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
            const seenObs = new Set();
            for (let ox = -1; ox <= 1; ox++) {
                for (let oz = -1; oz <= 1; oz++) {
                    const bucket = grid.get(`${baseCX + ox},${baseCZ + oz}`);
                    if (!bucket) continue;
                    for (let b = 0; b < bucket.length; b++) {
                        const obs = bucket[b];
                        if (!seenObs.has(obs)) {
                            seenObs.add(obs);
                            candidates.push(obs);
                        }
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
                        if (Number.isFinite(dLat)) this.lateral += dLat;
                        if (Number.isFinite(dS)) this.totalDistance += dS;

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

                            const nextSpeed = Math.max(0, nvx * f.tangent.x + nvz * f.tangent.z);
                            const nextLatVel = nvx * f.right.x + nvz * f.right.z;
                            if (Number.isFinite(nextSpeed)) this.speed = nextSpeed;
                            if (Number.isFinite(nextLatVel)) this.lateralVel = nextLatVel;

                            // Glancing deflection ONLY for AI bots (manual drivers must steer/reverse off obstacles!)
                            const headAlignment = Math.abs(nx * f.tangent.x + nz * f.tangent.z);
                            if (!this.isPlayer && headAlignment > 0.65 && this.speed < 2.5 && this.throttleInput > 0) {
                                let slideDir = Math.abs(dLat) > 0.005 ? Math.sign(dLat) : (this.lateral >= 0 ? -1 : 1);
                                if (obs.type === 'divider') {
                                    const delta = this._nearestGateLaneCenter() - this.lateral;
                                    if (Math.abs(delta) > 0.05) slideDir = Math.sign(delta);
                                }
                                this.lateral += slideDir * 0.18;
                                this.lateralVel += slideDir * 4.2;
                            }
                        }
                        resolvedAny = true;
                        break; // Re-read updated car position next pass
                    }
                }
            }

            if (!resolvedAny) break;
        }

        // Hard seal at mandatory classroom gate plane (no early inward auto-steer funnel during manual driving!)
        const localHalfRoad = (this.track && typeof this.track.getHalfWidthAt === 'function')
            ? this.track.getHalfWidthAt(this.s)
            : HALF_ROAD;
        if (mathGatesRef && mathGatesRef.active && !mathGatesRef.resolved) {
            const gateRem = mathGatesRef.gateDistance - this.totalDistance;
            const checkSpan = !this.isPlayer ? 11.5 : 2.2;
            if (gateRem < checkSpan && gateRem > -2.2) {
                const maxGateLat = localHalfRoad - this.halfWidth - 0.15;
                if (Math.abs(this.lateral) > maxGateLat) {
                    const sgn = Math.sign(this.lateral);
                    if (gateRem <= 2.4 || this.isPlayer) {
                        this.lateral = sgn * maxGateLat;
                        if (this.isPlayer) {
                            if (this.lateralVel * sgn > 0) this.lateralVel = 0;
                            this.speed *= 0.65;
                        } else {
                            if (this.lateralVel * sgn > 0) this.lateralVel *= -0.35;
                            this.speed *= 0.90;
                        }
                    } else {
                        const funnelFrac = THREE.MathUtils.clamp((11.5 - gateRem) / 9.1, 0.08, 0.55);
                        this.lateral = THREE.MathUtils.lerp(this.lateral, sgn * maxGateLat, funnelFrac);
                        if (this.lateralVel * sgn > 0) this.lateralVel *= -0.35;
                        this.speed *= 0.90;
                    }
                    if (!hitType) {
                        hitType = 'barrier';
                        maxImpactSpeed = Math.max(maxImpactSpeed, 7.5);
                        const gf = this.track.getFrameAt(this.s);
                        hitWorldPos = gf.pos.clone()
                            .addScaledVector(gf.right, this.lateral + sgn * this.halfWidth)
                            .addScaledVector(gf.up, 1.0);
                    }
                }
            }
        }

        // Always keep vehicle cleanly inside the driveable 5.2m grassy shoulder (zero inward bounce bias for manual player)
        const maxVergeLat = localHalfRoad + 4.8 - this.halfWidth;
        if (Math.abs(this.lateral) > maxVergeLat) {
            const vSign = Math.sign(this.lateral) || 1;
            this.lateral = vSign * maxVergeLat;
            if (this.isPlayer) {
                if (this.lateralVel * vSign > 0) this.lateralVel = 0;
            } else {
                this.lateralVel *= -0.25;
            }
        }

        // Audio impact hook (built-in ~95ms debounce prevents clipping on sustained scraping)
        if (this.isPlayer && hitType && maxImpactSpeed > 1.6) {
            const impactIntensity = THREE.MathUtils.clamp((maxImpactSpeed - 1.4) / 24, 0.15, 1.0);
            audio.playImpact(impactIntensity, hitType);
        }

        // Trigger tactile impact feedback (sparks/bark particles, shake & crash HP on hard hits!)
        if (hitType && maxImpactSpeed > 3.5 && this.obstacleCooldown <= 0) {
            this.obstacleCooldown = 0.85;
            this.suspVel = THREE.MathUtils.clamp(this.suspVel - Math.min(8, maxImpactSpeed * 0.35), -5.5, 5.5);

            const pColor = hitType === 'tree' ? 0x6b4423 : (hitType === 'rock' ? 0x94a3b8 : 0xfbbf24);
            if (hitWorldPos) particles.burst(hitWorldPos, pColor, Math.min(20, Math.round(maxImpactSpeed * 0.9)));

            if (this.isPlayer && !this.finished) {
                this.hooks.triggerCameraShake && this.hooks.triggerCameraShake(THREE.MathUtils.clamp(maxImpactSpeed * 0.032, 0.20, 0.85));

                if (maxImpactSpeed > 11 && hitType !== 'divider') {
                    const damageScale = 100 / Math.max(100, this.maxHealth || Number(this.spec.maxHealth) || 100);
                    const dmgScale = (1.25 - this.spec.potholeResist * 0.45) * damageScale;
                    const dmg = Math.min(7, Math.max(2, Math.round(maxImpactSpeed * 0.35 * dmgScale)));
                    this.health = Math.max(0, this.health - dmg);
                    ui.triggerImpactFlash('rgba(249, 115, 22, 0.42)');
                    const label = hitType === 'tree' ? `TREE IMPACT! -${dmg} HP`
                        : (hitType === 'rock' ? `ROCK IMPACT! -${dmg} HP`
                            : (hitType === 'barrier' ? `BARRIER HIT! -${dmg} HP` : `PILLAR HIT! -${dmg} HP`));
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
                    this.health = Math.min(100, this.health + 30);
                    if (this.isPlayer) {
                        particles.burst(p.worldPos || p.basePos, 0x22c55e, 16);
                        audio.playPickup();
                        ui.triggerImpactFlash('rgba(34, 197, 94, 0.32)');
                        ui.showEventBanner('REPAIR GEAR +30 HP!', 'text-emerald-300', 'border-emerald-400');
                    }
                } else {
                    this.nitro = Math.min(100, this.nitro + 30);
                    if (this.isPlayer) {
                        particles.burst(p.worldPos || p.basePos, 0x06b6d4, 16);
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
                particles.burst(fp.worldPos || fp.basePos, 0xfacc15, 16);
                particles.burst(fp.worldPos || fp.basePos, 0xef4444, 10);
                audio.playFuelPickup();
                ui.triggerImpactFlash('rgba(56, 189, 248, 0.32)');
                ui.showEventBanner('FUEL BOTTLE +34%!', 'text-sky-300', 'border-sky-400');
            }
        }
    }

    computeAI(dt, allRacers, features) {
        this.aiLaneTimer -= dt;
        let refDist = this.totalDistance;
        if (Array.isArray(allRacers) && allRacers.length > 0) {
            let maxHumanDist = -Infinity;
            let hasHuman = false;
            for (let i = 0; i < allRacers.length; i++) {
                const r = allRacers[i];
                if (r && (r.isPlayer || r.isRemoteHuman)) {
                    hasHuman = true;
                    if (r.totalDistance > maxHumanDist) maxHumanDist = r.totalDistance;
                }
            }
            if (hasHuman) {
                refDist = maxHumanDist;
            } else {
                const sortedDists = allRacers.map(r => r ? r.totalDistance : 0).sort((a, b) => a - b);
                const mid = Math.floor(sortedDists.length / 2);
                refDist = sortedDists.length % 2 === 1
                    ? sortedDists[mid]
                    : (sortedDists[mid - 1] + sortedDists[mid]) * 0.5;
            }
        }
        const gap = refDist - this.totalDistance;
        if (gap > 60) this.skill = Math.min(1.10, this.skill + dt * 0.14);
        else if (gap < -80) this.skill = Math.max(0.84, this.skill - dt * 0.12);

        const aiLocalHalf = (this.track && typeof this.track.getHalfWidthAt === 'function')
            ? this.track.getHalfWidthAt(this.s)
            : HALF_ROAD;
        if (this.aiLaneTimer <= 0) {
            this.aiLaneTimer = 1.5 + Math.random() * 2.0;
            this.aiTargetLateral = (Math.random() - 0.5) * Math.max(4, aiLocalHalf * 2 - 7.5);
        }

        // Stay away from road edges / roadside boulders
        if (Math.abs(this.lateral) > aiLocalHalf - 2.6) {
            this.aiTargetLateral = Math.sign(this.lateral) * Math.max(0, aiLocalHalf - 5.2);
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

        return { throttle: 1, brake: 0, steer };
    }

    syncVisual(dt) {
        this._sanitizePhysicsState();
        const safeDt = Number.isFinite(dt) ? Math.max(0, dt) : 0;
        const curS = this.s;
        const curLat = this.lateral;
        const f = this.track.getFrameAt(curS);
        const halfWb = this.wheelbaseM * 0.5;
        const halfW = this.halfWidth;

        // Sample all 4 wheel contact ground points & center point on the actual banked/verge road surface
        const pFL = this._sampleGroundPoint(curS + halfWb, curLat - halfW);
        const pFR = this._sampleGroundPoint(curS + halfWb, curLat + halfW);
        const pRL = this._sampleGroundPoint(curS - halfWb, curLat - halfW);
        const pRR = this._sampleGroundPoint(curS - halfWb, curLat + halfW);
        const pCenter = this._sampleGroundPoint(curS, curLat);

        const pFront = pFL.clone().add(pFR).multiplyScalar(0.5);
        const pRear = pRL.clone().add(pRR).multiplyScalar(0.5);
        const pLeft = pFL.clone().add(pRL).multiplyScalar(0.5);
        const pRight = pFR.clone().add(pRR).multiplyScalar(0.5);

        // Smoothly match 4-wheel contact plane normal & axle tangent on banked turns, crests & valleys
        const axleTangent = new THREE.Vector3().subVectors(pFront, pRear);
        if (axleTangent.lengthSq() < 1e-6) axleTangent.copy(f.tangent);
        axleTangent.normalize();

        const rightAxis = new THREE.Vector3().subVectors(pRight, pLeft);
        if (rightAxis.lengthSq() < 1e-6) rightAxis.copy(f.right);
        rightAxis.normalize();

        const upAxis = new THREE.Vector3().crossVectors(rightAxis, axleTangent);
        if (upAxis.lengthSq() < 1e-6) upAxis.copy(f.up);
        upAxis.normalize();

        const leftAxis = new THREE.Vector3().crossVectors(upAxis, axleTangent);
        if (leftAxis.lengthSq() < 1e-6) leftAxis.copy(rightAxis).negate();
        leftAxis.normalize();

        const basis = new THREE.Matrix4().makeBasis(leftAxis, upAxis, axleTangent);
        const targetQuat = new THREE.Quaternion().setFromRotationMatrix(basis);
        if (!this.visualQuatInit || safeDt <= 0) {
            this.visualQuat.copy(targetQuat);
            this.visualQuatInit = true;
        } else {
            this.visualQuat.slerp(targetQuat, Math.min(1, safeDt * 22.0));
        }
        this.visual.root.quaternion.copy(this.visualQuat);

        // Compute exact wheel-contact & bumper-overhang floor using current visual orientation so tires/bumpers never clip on steep crests/valleys
        const pNose = this._sampleGroundPoint(curS + this.halfLength, curLat);
        const pTail = this._sampleGroundPoint(curS - this.halfLength, curLat);
        const offFL = new THREE.Vector3(halfW, 0, halfWb).applyQuaternion(this.visualQuat);
        const offFR = new THREE.Vector3(-halfW, 0, halfWb).applyQuaternion(this.visualQuat);
        const offRL = new THREE.Vector3(halfW, 0, -halfWb).applyQuaternion(this.visualQuat);
        const offRR = new THREE.Vector3(-halfW, 0, -halfWb).applyQuaternion(this.visualQuat);
        const offNose = new THREE.Vector3(0, 0.15, this.halfLength).applyQuaternion(this.visualQuat);
        const offTail = new THREE.Vector3(0, 0.15, -this.halfLength).applyQuaternion(this.visualQuat);
        const maxCornerFloor = Math.max(
            pFL.y - offFL.y,
            pFR.y - offFR.y,
            pRL.y - offRL.y,
            pRR.y - offRR.y,
            pNose.y - offNose.y,
            pTail.y - offTail.y
        );

        const isAsphalt = this.currentSurface && this.currentSurface.type === 'asphalt' && !this.onVerge;
        const safePotholeDip = isAsphalt && Number.isFinite(this.potholeDip)
            ? THREE.MathUtils.clamp(this.potholeDip, 0, 0.22)
            : 0;

        const floorY = Math.max(pCenter.y, (pFront.y + pRear.y) * 0.5, maxCornerFloor);
        this.worldY = (Number.isFinite(floorY) ? floorY : pCenter.y) - safePotholeDip;
        const finalY = this.worldY + 0.012;

        const worldPos = pCenter.clone();
        if (Number.isFinite(finalY)) worldPos.y = finalY;
        this.visual.root.position.copy(worldPos);

        // Steer yaw rotates whole vehicle + wheels together; sprung body rolls/pitches/bounces above unsprung wheels!
        this.visual.yawGroup.rotation.y = -this.steerInput * 0.08;
        const cg = this.visual.chassisGroup;
        const safePitch = Number.isFinite(this.chassisPitch) ? this.chassisPitch : 0;
        const safeRoll = Number.isFinite(this.chassisRoll) ? this.chassisRoll : 0;
        const safeBounce = Number.isFinite(this.suspensionBounce) ? this.suspensionBounce : 0;
        const tiltLift = Math.abs(safePitch) * (this.halfLength * 0.35) + Math.abs(safeRoll) * (this.halfWidth * 0.35);
        const minCgY = -Math.min(0.05, this.spec.suspTravel * 0.25) + tiltLift;
        const maxCgY = 0.18 + tiltLift;
        cg.position.y = THREE.MathUtils.clamp(safeBounce * 0.50 + tiltLift, minCgY, maxCgY);
        cg.rotation.y = 0;
        cg.rotation.z = safeRoll;
        cg.rotation.x = safePitch;

        const spinDelta = this.speed * safeDt * 2.3;
        for (let i = 0; i < this.visual.wheels.length; i++) {
            this.visual.wheels[i].rotation.x += spinDelta;
        }
        for (let i = 0; i < this.visual.frontPivots.length; i++) {
            this.visual.frontPivots[i].rotation.y = -this.steerInput * 0.36;
        }

        const showFlames = this.nitroState > 0 || this.shockwaveTimer > 0;
        this.visual.flameL.visible = showFlames;
        this.visual.flameR.visible = showFlames;
        if (showFlames) {
            const isShock = this.nitroState === 2 || this.shockwaveTimer > 0;
            if (isShock) {
                const flip = Math.random() > 0.5;
                this.visual.flameMat.color.copy(srgb(flip ? 0xe879f9 : 0xf59e0b));
                if (this.flameMatR) {
                    this.flameMatR.color.copy(srgb(flip ? 0xf59e0b : 0xe879f9));
                }
            } else {
                this.visual.flameMat.color.copy(srgb(0x38bdf8));
                if (this.flameMatR) {
                    this.flameMatR.color.copy(srgb(0x38bdf8));
                }
            }
            const fl = (isShock ? 1.65 : 1.0) + Math.random() * 0.55;
            const fw = isShock ? 1.35 : 1.0;
            this.visual.flameL.scale.set(fw, fw, fl);
            this.visual.flameR.scale.set(fw, fw, fl);
        }
    }
}

