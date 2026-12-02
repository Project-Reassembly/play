/**
 * @import { BulletInstance } from "./bullet.js";
 * @import { ShootableObject } from "../physical.js";
 */
import { col } from "../../core/color.js";
import { assignPresent } from "../../core/constructor.js";
import { clamp, rnd, roundNum, time, tru, Vector } from "../../core/number.js";
import { Registries } from "../../core/registry.js";
import { rotatedImg, rotatedShape } from "../../core/ui.js";
import { createEffectBetween, createLinearEffect, Explosion, NuclearExplosion, repeat, ShapeParticleEmissionEffect } from "../../play/effects.js";
import { blockSize } from "../../scaling.js";
import { Fire } from "../effect/fire.js";
import { legacyShapeParticle, ShapeParticle } from "../effect/shape-particle.js";
import { Entity } from "../entity/entity.js";
import { BulletModel } from "./bullet-model.js";

// maybe use this pattern later idk
// /** @typedef {{id:symbol,listeners:Set<string>}} ComponentType */
// const listeners = {
//   ontick: Symbol(),
//   onhit: Symbol(),
//   onhits: Symbol(),
//   onkill: Symbol(),
//   onspawn: Symbol(),
//   onexpire: Symbol(),
//   onupdate: Symbol(),
//   ondraw: Symbol(),
// };
// /**
//  * @template T
//  * @param {(T|{[K in keyof listeners]: ((b: BulletInstance) => void)})} definition Events to listen to, and everything else.
//  * @returns {ComponentType}
//  */
// export function registerComponent(definition = {}) {
//   Object.defineProperty(definition, "id", {
//     enumerable: true,
//     writable: false,
//     configurable: false,
//     value: Symbol(),
//   });
//   return definition;
// }

export class BulletComponent {
  /**
   * Called every tick, i.e. whenever the world calls for a tick.
   * ***
   * **Examples:**
   * - Trails
   * @param {BulletInstance} bullet
   */
  ontick(bullet) {}
  /**
   * Called whenever the bullet hits something.
   * ***
   * **Examples:**
   * - Damage
   * - Status effects
   * @param {BulletInstance} bullet
   * @param {ShootableObject} thing
   */
  onhit(bullet, thing) {}
  /**
   * Called before the bullet hits something. Return false to cancel the hit.
   * ***
   * **Examples:**
   * - Hit filters
   * - Pierce
   * @param {BulletInstance} bullet
   * @param {ShootableObject} thing
   * @returns {boolean}
   */
  onhits(bullet, thing) {
    return true;
  }
  /**
   * Called whenever the bullet kills something.
   * ***
   * **Examples:**
   * None currently.
   * @param {BulletInstance} bullet
   * @param {ShootableObject} thing
   */
  onkill(bullet, thing) {}
  /**
   * Called once, when the bullet first ticks.
   * ***
   * **Examples:**
   * - Spawn bullet emission
   * @param {BulletInstance} bullet
   */
  onspawn(bullet) {}
  /**
   * Called once, when the bullet expires.
   * ***
   * **Examples:**
   * - Fragmentation
   * - Area Damage
   * @param {BulletInstance} bullet
   */
  onexpire(bullet) {}
  /**
   * Called for each update, which may happen multiple times per tick.
   * ***
   * **Examples:**
   * - Movement
   * - Tracking
   * - Collision Detection
   * @param {BulletInstance} bullet
   */
  onupdate(bullet) {}
  /**
   * Called for each draw, which happens once per frame.
   * ***
   * **Examples:**
   * - well, drawing.
   * @param {BulletInstance} bullet
   */
  ondraw(bullet) {}
  /** Get CMFT describing this component. @param {BulletModel} model  */
  getInfo(model) {
    return /*#cmft*/ `#c-<? ${this.constructor.name}>`;
  }
}

/** Component which is invisible to the database. */
class InvisibleBulletComponent extends BulletComponent {
  getInfo() {
    return "";
  }
}

export class ExtraUpdatesComponent extends InvisibleBulletComponent {
  amount = 0;
  /**
   * Called every tick, i.e. whenever the world calls for a tick.
   * ***
   * **Examples:**
   * - Trails
   * @param {BulletInstance} bullet
   */
  ontick(bullet) {
    for (let i = 0; i < this.amount; i++) bullet.update();
  }
}

export class MovementComponent extends BulletComponent {
  speed = 20;
  decel = 0;
  maxSpeed = Infinity;
  onspawn(bullet) {
    bullet.data.set("speed", this.speed);
  }
  /**
   * Called for each update, which may happen multiple times per tick.
   * ***
   * **Examples:**
   * - Movement
   * - Tracking
   * - Collision Detection
   * @param {BulletInstance} bullet
   */
  onupdate(bullet) {
    const spd = bullet.data.get("speed");
    const movevct = Vector.fromAngle(bullet.direction);
    //Scale to speed
    movevct.scale(spd, true);
    //Move
    bullet.move(movevct.x, movevct.y, true);
    if (this.decel) bullet.data.set("speed", clamp(spd - this.decel, 0, this.maxSpeed));
  }
  /** Get CMFT describing this component. @param {BulletModel} model */
  getInfo(model) {
    let speed = (this.speed * 60) / blockSize;
    let speedtxt = /*#cmft*/ `Moves#-- at #i-${speed} tiles/s`;
    if (model.has(ExtraUpdatesComponent)) {
      const amt = model.get(ExtraUpdatesComponent).amount;
      if (amt >= model.lifetime - 1) speedtxt = "#i-Hitscan#i-";
      else speedtxt = /*#cmft*/ `Moves#-- at #i-${speed * (amt + 1)} tiles/s`;
    }
    return `#i-${speedtxt}${
      this.decel > 0 ? `\n#-- decelerating to #i-${roundNum((Math.max(this.speed - this.decel * model.lifetime, 0) * 60) / blockSize, 2)} tiles/s#--`
      : this.decel < 0 ? `\n#-- accelerating to #i-${(this.speed - this.decel * model.lifetime * 60) / blockSize} tiles/s#--`
      : ""
    }`;
  }
}
export class FollowSetPathComponent extends BulletComponent {
  onspawn(bullet) {
    const steps = bullet.data.get("steps");
    if (steps) {
      bullet.pos = Vector.fromP5(steps.pop());
    }
  }
  /**
   * Called for each update, which may happen multiple times per tick.
   * ***
   * **Examples:**
   * - Movement
   * - Tracking
   * - Collision Detection
   * @param {BulletInstance} bullet
   */
  onupdate(bullet) {
    /** @type {Vector[]} */
    const steps = bullet.data.get("steps");
    if (steps && steps.length !== 0) {
      bullet.pos.copyFrom(steps.pop());
      if (steps.length !== 0) bullet.direction = bullet.pos.sub(steps.at(-1)).scale(-1).angle;
    } else bullet.remove = true;
  }
  /** Get CMFT describing this component. */
  getInfo() {
    return `#d-Follows parent path`;
  }
}

export class InstantMovementComponent extends BulletComponent {
  onspawn(bullet) {
    bullet.data.set("instantMoved", false);
  }
  /**
   * Called for each update, which may happen multiple times per tick.
   * ***
   * **Examples:**
   * - Movement
   * - Tracking
   * - Collision Detection
   * @param {BulletInstance} bullet
   */
  onupdate(bullet) {
    if (bullet.entity?.target && bullet.data.get("instantMoved")) {
      //If a target exists
      const range = bullet.entity.pos.subXY(bullet.entity.target.x, bullet.entity.target.y).magnitude;
      //find end pos
      bullet.x = bullet.x + Math.cos(bullet.directionRad) * range;
      bullet.y = bullet.y + Math.sin(bullet.directionRad) * range;
      bullet.data.set("instantMoved", true);
    }
  }
  /** Get CMFT describing this component. */
  getInfo() {
    return `#d-Instant Movement`;
  }
}

class TrackingComponent extends BulletComponent {
  turnSpeed = 1;
  range = 0;
  init() {
    this.turnSpeed = (this.turnSpeed / 180) * Math.PI;
  }
  onspawn(bullet) {
    bullet.data.set("target", null);
  }
  onhit(bullet) {
    // reset target so pierce works with it
    bullet.data.set("target", null);
  }
  /**@param {BulletInstance} bullet */
  onupdate(bullet) {
    const target = bullet.data.get("target");
    // we need to lock the same target until it's gone
    if (target && !target.dead && !target.remove && bullet.distanceTo(target) < this.range) {
      //If target still there, aim at it
      bullet.rotateTowards(target.x, target.y, this.turnSpeed);
    } // if not, then (try to) find a new one
    else bullet.data.set("target", this.selectTarget(bullet));
  }
  /**@param {BulletInstance} bullet */
  selectTarget(bullet) {
    return null;
  }
}

export class TrackNearestComponent extends TrackingComponent {
  /**@param {BulletInstance} bullet */
  selectTarget(bullet) {
    let selected = null;
    //Closest to bullet
    if (bullet.world) {
      //If the bullet exists
      let minDist = Infinity;
      for (let entity of bullet.world.entities) {
        if (entity.team !== bullet.entity.team && !entity.dead && entity.visible && !bullet.componentDeniesHit(entity)) {
          let dist = bullet.distanceTo(entity);
          if (dist < this.range && dist < minDist) {
            //If closer
            selected = entity;
            minDist = dist;
          }
        }
      }
    }
    return selected;
  }
  /** Get CMFT describing this component. */
  getInfo() {
    return /*#cmft*/ `#b-Tracks#-- the #b-nearest enemy#-- ~ #b-${roundNum(this.range / 30, 1)} tiles`;
  }
}

// The old 'hovered' tracking type.
export class TrackNearSourceTargetComponent extends TrackingComponent {
  /**@param {BulletInstance} bullet */
  selectTarget(bullet) {
    let selected = null;
    // source target to aim at
    const pt = bullet.entity?.target;
    //Closest to mouse pointer
    if (bullet.world && pt) {
      //If the bullet exists
      let minDist = Infinity;
      selected = bullet.distanceToPoint(pt.x, pt.y) < this.range ? pt : null;
      for (let entity of bullet.world.entities) {
        if (entity.team !== bullet.entity.team && !entity.dead && !bullet.componentDeniesHit(entity)) {
          //Only select living entities
          let dist = entity.distanceToPoint(pt.x, pt.y);
          if (dist < this.range && dist < minDist) {
            //If closer
            selected = entity;
            minDist = dist;
          }
        }
      }
    }
    return selected;
  }
  /** Get CMFT describing this component. */
  getInfo() {
    return /*#cmft*/ `#b-Tracks#-- the #b-enemy pointed at#-- ~ #b-${roundNum(this.range / 30, 1)} tiles`;
  }
}

// old 'mouse' tracking type. Now probably actually useful.
export class TrackSourceTargetComponent extends TrackingComponent {
  selectTarget(bullet) {
    const pt = bullet.entity?.target;
    //Closest to mouse pointer
    if (bullet.distanceToPoint(pt.x, pt.y) < this.range) return pt;
    return null;
  }
  /** Get CMFT describing this component. */
  getInfo() {
    return /*#cmft*/ `#b-Tracks your mouse#-- ~ #b-${roundNum(this.range / 30, 1)} tiles`;
  }
}

export class VFXTrailComponent extends InvisibleBulletComponent {
  effect = "default";
  init() {
    this.effect = Registries.vfx.get(this.effect);
  }
  /** @param {BulletInstance} bullet  */
  onupdate(bullet) {
    const from = bullet.lastpos,
      to = bullet.pos;
    if (bullet.world?.particles == null) return;
    createEffectBetween(this.effect, bullet.world, from.x, from.y, to.x, to.y, 1, false);
    // if (t instanceof LinearEffect) createLinearEffect(this.effect, bullet.world, from.multiLerp(to, 3));
    // else bullet.emit(this.effect);
  }
}

export class ParticleTrailComponent extends InvisibleBulletComponent {
  colours = [0xffffffac];
  shape = "rhombus";
  width = 0;
  length = 0;
  life = 0;
  light = 0;
  spacing = "speed";
  interval = 3;
  #vfx = new ShapeParticleEmissionEffect();
  /**@param {BulletModel} model */
  init(model) {
    this.colours.forEach((v, i, a) => (a[i] = col.convert(v)));
    assignPresent(this.#vfx.particle, {
      colours: this.colours,
      shape: this.shape,
      widthFrom: this.width || model.hitSize * 1.25,
      widthTo: 0,
      heightFrom: this.width || model.hitSize * 1.25,
      heightTo: 0,
      lifetime: this.life || Math.sqrt(model.lifetime * 1.2),
    });
    this.#vfx.init();
  }
  /**@param {BulletInstance} bullet */
  onupdate(bullet) {
    const spacing =
      this.spacing === "speed" ? (bullet.model.get(MovementComponent)?.speed ?? 1)
      : this.spacing === "timed" ? 1
      : 0;
    const from = bullet.lastpos,
      to = bullet.pos;

    if (bullet.world?.particles != null) this.trail(bullet, from, to, spacing);
  }
  /**@param {BulletInstance} bullet @param {Vector} from @param {Vector} to @param {number} spacing  */
  trail(bullet, from, to, spacing) {
    const poses = from.multiLerp(to, Math.ceil(spacing / this.interval));
    poses.forEach(p => {
      const trailparticle = new ShapeParticle(this.#vfx.particle, p.x, p.y, bullet.directionRad);
      trailparticle.light = this.light;
      bullet.world.particles.push(trailparticle);
    });
  }
}

export class OldTrailComponent extends ParticleTrailComponent {
  /**@param {BulletInstance} bullet  */
  trail(bullet, from, to, spacing) {
    for (let e = 0; e <= spacing; e++) {
      bullet.data.decr("trailCounter");
      if (bullet.data.get("trailCounter") <= 1) {
        let trailparticle = legacyShapeParticle(
          bullet.x - e * Math.cos(bullet.directionRad),
          bullet.y - e * Math.sin(bullet.directionRad),
          bullet.directionRad,
          this.life || (bullet.model.lifetime * 1.2) ** 0.4,
          0,
          0,
          this.shape,
          this.colours,
          this.width || bullet.model.hitSize * 1.9,
          0,
          (this.length || bullet.model.hitSize) * this.interval * 0.25,
          (this.length || bullet.model.hitSize) * this.interval * 0.25,
          0,
        );
        trailparticle.light = this.light;
        bullet.world.particles.push(trailparticle);
        bullet.data.set("trailCounter", this.interval);
      }
    }
  }
}

export class MOABAdventureTrailComponent extends ParticleTrailComponent {
  trailColour = col.white;
  trailColourTo = col.transparent;
  init() {
    this.trailColour = col.convert(this.trailColour);
    this.trailColourTo = this.trailColourTo ? col.convert(this.trailColourTo) : this.trailColour;
    this.colours = undefined;
  }
  /**@param {BulletInstance} bullet @param {Vector} from @param {Vector} to @param {number} spacing  */
  trail(bullet, from, to, spacing) {
    for (let e = 0; e < bullet.model.get(MovementComponent).speed; e++) {
      if (bullet.data.get("trailCounter") <= 0) {
        let v = Vector.fromAngle(this.direction).scale(e);
        bullet.world.particles.push(
          legacyShapeParticle(
            bullet.x - v.x,
            bullet.y - v.y,
            bullet.directionRad,
            bullet.model.lifetime * 0.75,
            0,
            0,
            this.shape,
            this.trailColour,
            this.trailColourTo,
            this.width * 1.9,
            0,
            bullet.model.hitSize * this.interval * 0.25,
            bullet.model.hitSize * this.interval * 0.25,
            0,
          ),
        );
        bullet.data.set("trailCounter", this.interval);
      } else {
        bullet.data.decr("trailCounter");
      }
    }
  }
}

export class PierceComponent extends BulletComponent {
  amount = 0;
  lifeOnHit = 0;
  onspawn(bullet) {
    bullet.data.set("pierce", this.amount);
    bullet.data.set("pierced", []);
  }
  onhits(bullet, thing) {
    return !bullet.data.get("pierced").includes(thing);
  }
  onhit(bullet, thing) {
    const p = bullet.data.get("pierce");
    if (p > 0 && bullet.remove) {
      if (this.lifeOnHit) bullet.lifetime += this.lifeOnHit;
      bullet.remove = false;
      bullet.data.set("pierce", p - 1);
      bullet.data.get("pierced").push(thing);
    }
  }
  /** Get CMFT describing this component. */
  getInfo() {
    return /*#cmft*/ `#e-${this.amount}#-- pierce`;
  }
}
export class InfinitePierceComponent extends BulletComponent {
  lifeOnHit = 0;
  onspawn(bullet) {
    bullet.data.set("pierced", []);
  }
  onhits(bullet, thing) {
    return !bullet.data.get("pierced").includes(thing);
  }
  onhit(bullet, thing) {
    if (bullet.remove) {
      if (this.lifeOnHit) bullet.lifetime += this.lifeOnHit;
      bullet.remove = false;
      bullet.data.get("pierced").push(thing);
    }
  }
  /** Get CMFT describing this component. */
  getInfo() {
    return `#~-infinite#-- pierce`;
  }
}
export class DamageComponent extends BulletComponent {
  damageType = "normal";
  amount = 0;
  spread = 0;
  /**
   * @param {BulletInstance} bullet
   * @param {ShootableObject} thing
   */
  onhit(bullet, thing) {
    thing.damage(this.damageType, this.amount + rnd.float(-this.spread, this.spread), bullet.entity);
  }
  /** Get CMFT describing this component. */
  getInfo() {
    return /*#cmft*/ `#c-${this.amount}${this.spread ? `±${this.spread}` : ""} ${this.damageType}#-- damage`;
  }
}
// old 'conditionalPierce'
export class DamagePierceComponent extends BulletComponent {
  damageType = "normal";
  amount = 0;
  onspawn(bullet) {
    bullet.data.set("pierce-damage", this.amount);
    bullet.data.set("pierced", []);
  }
  onhits(bullet, thing) {
    return !bullet.data.get("pierced").includes(thing);
  }
  onhit(bullet, thing) {
    let amount = bullet.data.get("pierce-damage");
    const taken = Math.min(amount, thing.health);

    thing.damage(this.damageType, taken, bullet.entity);
    amount -= taken;
    bullet.data.set("pierce-damage", amount);
    if (amount > 0) {
      bullet.remove = false;
      bullet.data.get("pierced").push(thing);
    }
  }
  /** Get CMFT describing this component. */
  getInfo() {
    return /*#cmft*/ `#c-${this.amount}${this.spread ? `±${this.spread}` : ""} ${this.damageType}#-- damage\n#e-pierce#-- if damage remaining`;
  }
}

export class StatusInflictionComponent extends BulletComponent {
  effect = "none";
  duration = 180;
  /**
   * @param {BulletInstance} bullet
   * @param {ShootableObject} thing
   */
  onhit(bullet, thing) {
    if (thing instanceof Entity) {
      thing.applyStatus(this.effect, this.duration);
    }
  }
  /** Get CMFT describing this component. */
  getInfo() {
    return /*#cmft*/ `#--Inflicts #a-${Registries.statuses.tryGet(this.effect)?.name ?? this.effect}#-- for #a-${time(this.duration)}`;
  }
}

export class KnockbackComponent extends BulletComponent {
  amount = 2;
  onhit(bullet, thing) {
    if (thing instanceof Entity) {
      thing.knockback(this.amount, bullet.direction);
    }
  }
  /** Get CMFT describing this component. */
  getInfo() {
    return /*#cmft*/ `#b-${(this.amount * 60) / blockSize} tiles/s#-- impulse`;
  }
}
export class InstantKnockbackComponent extends BulletComponent {
  amount = 2;
  onhit(bullet, thing) {
    if (thing instanceof Entity) {
      thing.knock(this.amount * 10, bullet.direction);
    }
  }
  /** Get CMFT describing this component. */
  getInfo() {
    return `#b-${(this.amount * 10) / blockSize} tiles#-- instant knockback`;
  }
}

export class ImageDrawerComponent extends InvisibleBulletComponent {
  image = "error";
  width = 20;
  height = 20;
  ondraw(bullet) {
    rotatedImg(this.image, bullet.x, bullet.y, this.width, this.height, bullet.directionRad);
  }
}
export class ShapeDrawerComponent extends InvisibleBulletComponent {
  shape = "rect";
  width = 20;
  height = 20;
  fill = col.red;
  init() {
    this.fill = col.convert(this.fill);
  }
  ondraw(bullet) {
    noStroke();
    col.fill(this.fill);
    rotatedShape(this.shape, bullet.x, bullet.y, this.width, this.height, bullet.directionRad);
  }
}
class TraceComponent extends BulletComponent {
  onspawn(bullet) {
    bullet.data.set("positions", []);
  }
  onupdate(bullet) {
    bullet.data.get("positions").push(bullet.pos.clone());
  }
  onexpire(bullet) {
    bullet.data.get("positions").push(bullet.pos.clone());
  }
}
export class LinearVFXTraceComponent extends TraceComponent {
  effect = "none";
  onexpire(bullet) {
    super.onexpire(bullet);
    createLinearEffect(this.effect, bullet.world, bullet.data.get("positions"));
  }
  getInfo() {
    return "";
  }
}
/** Traces the bullet's path with a different bullet. */
export class BulletTraceComponent extends TraceComponent {
  /**@type {BulletModel} */
  bullet = {};
  number = 1;
  direction = 0;
  spread = 0;
  spacing = 0;
  /** @param {BulletModel} model  */
  init(model) {
    this.bullet = BulletModel.constructOnce(this.bullet, model.name);
    this.bullet.add(FollowSetPathComponent);
    this.bullet.removeAll(MovementComponent);
    this.bullet.removeAll(InstantMovementComponent);
  }
  onexpire(bullet) {
    super.onexpire(bullet);

    const bullets = this.bullet.emit(
      bullet.x,
      bullet.y,
      this.number,
      bullet.direction + this.direction,
      this.spread,
      this.spacing,
      bullet.world,
      bullet.entity,
    );
    bullets.forEach(b => {
      b.data.set("steps", bullet.data.get("positions").toReversed());
      b.oncreated();
    });
  }
  /** Get CMFT describing this component. */
  getInfo() {
    return /*#cmft*/ `#=-Creates ${this.number} bullet(s) on expiry:\n#=-| ${this.bullet.createInfo().replaceAll("\n", "\n#=-| ")}`;
  }
}

export class SpawnVFXComponent extends InvisibleBulletComponent {
  effect = "none";
  /** impact frame helper */
  frame = "none";
  onspawn(bullet) {
    bullet.emit(this.frame, 0, 0, true);
    bullet.emit(this.effect);
  }
}
export class HitVFXComponent extends InvisibleBulletComponent {
  effect = "none";
  /** impact frame helper */
  frame = "none";
  onhit(bullet) {
    bullet.emit(this.frame, 0, 0, true);
    bullet.emit(this.effect);
  }
}
export class ExpiryVFXComponent extends InvisibleBulletComponent {
  effect = "none";
  /** impact frame helper */
  frame = "none";
  /**@param {BulletInstance} bullet */
  onexpire(bullet) {
    bullet.emit(this.frame, 0, 0, true);
    bullet.emit(this.effect);
  }
}
export class KillVFXComponent extends InvisibleBulletComponent {
  effect = "none";
  /** impact frame helper */
  frame = "none";
  onkill(bullet) {
    bullet.emit(this.frame, 0, 0, true);
    bullet.emit(this.effect);
  }
}

export class ExplosionComponent extends BulletComponent {
  damage = 0;
  damageType = "explosion";
  knockback = NaN;
  radius = 0;
  spread = 0;
  effect = "explosion";
  /**@param {BulletInstance} bullet  */
  onexpire(bullet) {
    //If it explodes
    const boom = new Explosion({
      amount: this.damage,
      type: this.damageType,
      knockback: this.knockback,
      radius: this.radius,
      spread: this.spread,
      effect: this.effect,
    });
    boom.x = bullet.x;
    boom.y = bullet.y;
    boom.world = bullet.world;
    boom.source = bullet.entity;
    const stat = bullet.model.get(StatusInflictionComponent);
    if (stat) {
      boom.status = stat.effect;
      boom.statusDuration = stat.duration;
    }
    boom.create();
    boom.dealDamage();
  }
  /** Get CMFT describing this component. */
  getInfo() {
    return /*#cmft*/ `#c-${this.damage}${this.spread ? `±${this.spread}` : ""} ${this.damageType}#-- damage ~ #e-${roundNum(this.radius / 30, 1)} tile#-- radius`;
  }
}

export class HitExplosionComponent extends BulletComponent {
  damage = 0;
  damageType = "explosion";
  knockback = NaN;
  radius = 0;
  spread = 0;
  effect = "explosion";
  /**@param {BulletInstance} bullet @param {ShootableObject} thing   */
  onhit(bullet, thing) {
    //If it explodes
    const boom = new Explosion({
      amount: this.damage,
      type: this.damageType,
      knockback: this.knockback,
      radius: this.radius,
      spread: this.spread,
      effect: this.effect,
    });
    boom.x = bullet.x;
    boom.y = bullet.y;
    boom.world = bullet.world;
    boom.source = bullet.entity;
    const stat = bullet.model.get(StatusInflictionComponent);
    if (stat) {
      boom.status = stat.effect;
      boom.statusDuration = stat.duration;
    }
    boom.create();
    boom.dealDamage();
  }
  /** Get CMFT describing this component. */
  getInfo() {
    return /*#cmft*/ `#c-${this.damage}${this.spread ? `±${this.spread}` : ""} ${this.damageType}#-- damage ~ #e-${roundNum(this.radius / 30, 1)} tile#-- radius`;
  }
}
export class NuclearExplosionComponent extends BulletComponent {
  damage = 0;
  damageType = "explosion";
  knockback = NaN;
  radius = 0;
  spread = 0;
  effect = "explosion";
  /**@param {BulletInstance} bullet  */
  onexpire(bullet) {
    //If it explodes
    let boom = new NuclearExplosion({
      amount: this.damage,
      type: this.damageType,
      knockback: this.knockback,
      radius: this.radius,
      spread: this.spread,
      effect: this.effect,
    });
    boom.x = bullet.x;
    boom.y = bullet.y;
    boom.world = bullet.world;
    boom.source = bullet.entity;
    const stat = bullet.model.get(StatusInflictionComponent);
    if (stat) {
      boom.status = stat.effect;
      boom.statusDuration = stat.duration;
    }
    boom.dealDamage();
  }
  /** Get CMFT describing this component. */
  getInfo() {
    return /*#cmft*/ `#a*nuclear explosion!#--\n#c- ${this.damage}${this.spread ? `±${this.spread}` : ""} ${this.damageType}#-- damage ~ #e-${roundNum(this.radius / 30, 1)} tile#-- radius`;
  }
}

class BulletEmissionComponent extends BulletComponent {
  /**@type {BulletModel} */
  bullet = {};
  number = 1;
  direction = 0;
  spread = 0;
  spacing = 0;

  speedMin = 0.8;
  speedMax = 1.2;
  init(model) {
    this.bullet = BulletModel.constructOnce(this.bullet, model.name);
  }
  emit(bullet) {
    this.bullet.emit(
      bullet.x,
      bullet.y,
      this.number,
      bullet.direction + this.direction,
      this.spread,
      this.spacing,
      bullet.world,
      bullet.entity,
      this.speedMin,
      this.speedMax,
    );
  }
}

export class FragBulletComponent extends BulletEmissionComponent {
  onexpire(bullet) {
    this.emit(bullet);
  }
  /** Get CMFT describing this component. */
  getInfo() {
    return /*#cmft*/ `#=-${this.number} frag bullet(s):\n#=-| ${this.bullet.createInfo().replaceAll("\n", "\n#=-| ")}`;
  }
}
export class HitBulletComponent extends BulletEmissionComponent {
  onhit(bullet) {
    this.emit(bullet);
  }
  /** Get CMFT describing this component. */
  getInfo() {
    return /*#cmft*/ `#=-${this.number} bullet(s) on hit:\n#=-| ${this.bullet.createInfo().replaceAll("\n", "\n#=-| ")}`;
  }
}
export class SpawnBulletComponent extends BulletEmissionComponent {
  onspawn(bullet) {
    this.emit(bullet);
  }
  /** Get CMFT describing this component. */
  getInfo() {
    return /*#cmft*/ `#=-${this.number} bullet(s) on spawn:\n#=-| ${this.bullet.createInfo().replaceAll("\n", "\n#=-| ")}`;
  }
}
export class KillBulletComponent extends BulletEmissionComponent {
  onkill(bullet) {
    this.emit(bullet);
  }
  /** Get CMFT describing this component. */
  getInfo() {
    return /*#cmft*/ `#=-${this.number} bullet(s) on kill:\n#=-| ${this.bullet.createInfo().replaceAll("\n", "\n#=-| ")}`;
  }
}
export class IntervalBulletComponent extends BulletEmissionComponent {
  interval = 0;
  onspawn(bullet) {
    bullet.data.set("intervalCounter", 0);
  }
  onupdate(bullet) {
    let i = bullet.data.get("intervalCounter");
    i--;
    if (i <= 0) {
      this.emit(bullet);
      bullet.data.set("intervalCounter", this.interval);
    } else {
      bullet.data.set("intervalCounter", i);
    }
  }
  /** Get CMFT describing this component. */
  getInfo() {
    return /*#cmft*/ `#=-${this.number} bullet(s) every ${roundNum(this.interval / 60, 1)}s:\n#=-| ${this.bullet.createInfo().replaceAll("\n", "\n#=-| ")}`;
  }
}
export class IncendiaryComponent extends BulletComponent {
  /** @type {Fire} */
  fire = {};
  chance = 1;
  count = 0;
  spread = 0;
  /** If true, the number of fires created (`F`) will follow a binomial distribution: `F ~ B(fires,fireChance)`.\
   * Each fire will have `fireChance` probability of being created.\
   * If this is the case, the mean number of fires will be `fireChance * fires`, with variance `fireChance * (1 - fireChance) * fires`.\
   * If false, all fire will be created at once with a probability of `fireChance`.\
   * Generally, this option allows any integer number of fires between 0 and `fires` to spawn, whereas, with this off, the only options are `fires` fires, or no fires.
   */
  binomial = false;
  onexpire(bullet) {
    if (this.binomial)
      repeat(this.count, () => {
        if (tru(this.chance))
          Fire.create(
            Object.assign(this.fire, {
              x: bullet.x + rnd.float(this.spread, -this.spread),
              y: bullet.y + rnd.float(this.spread, -this.spread),
              world: bullet.world,
              team: bullet.entity.team,
            }),
          );
      });
    else if (tru(this.chance))
      repeat(this.count, () =>
        Fire.create(
          Object.assign(this.fire, {
            x: bullet.x + rnd.float(this.spread, -this.spread),
            y: bullet.y + rnd.float(this.spread, -this.spread),
            world: bullet.world,
            team: bullet.entity.team,
          }),
        ),
      );
  }
  /** Get CMFT describing this component. */
  getInfo() {
    return /*#cmft*/ `#--${this.binomial ? "up to " : `#6-${this.chance * 100}%#-- chance of `}#6-${this.count} fires#-- ~ #6-${this.fire.damage} damage#-- / #6-${roundNum(this.fire.interval, 1)}s`;
  }
}

export class DisableDefaultVFXComponent extends InvisibleBulletComponent {}
export class NoEntityCollisionComponent extends InvisibleBulletComponent {}
export class NoBlockCollisionComponent extends InvisibleBulletComponent {}
export class CollisionFilterComponent extends InvisibleBulletComponent {}
