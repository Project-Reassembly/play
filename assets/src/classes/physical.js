import { col } from "../core/color.js";
import { _turn, clamp, rnd, turn, Vector } from "../core/number.js";
import Integrate from "../lib/integrate.js";
import { debug } from "../play/debug.js";
import { emitEffect } from "../play/effects.js";
import { blockSize } from "../scaling.js";
import { legacyTextParticle } from "./effect/text-particle.js";
export class PhysicalObject extends Integrate.RegisteredItem {
  static debug = false;
  pos = Vector.ZERO;
  get x() {
    return this.pos.x;
  }
  get y() {
    return this.pos.y;
  }
  set x(_) {
    this.pos.x = _;
  }
  set y(_) {
    this.pos.y = _;
  }
  /**@type {number} */
  width = null;
  /**@type {number} */
  height = null;
  /**Direction in degrees */
  direction = 0;
  _previousRot = 0;
  /** Setter for both width and height. */
  hitSize = 30;
  /** @type {import("./world/world.js").World} */
  world = null;
  /** Should the entity render? Also affects targeting. */
  visible = true;
  /** Should the object be included in collision detection? */
  tangible = true;
  get directionRad() {
    return (this.direction / 180) * Math.PI;
  }
  set directionRad(_) {
    this.direction = (_ / Math.PI) * 180;
  }
  init() {
    this.width ??= this.hitSize;
    this.height ??= this.hitSize;
  }

  oncreated() {}
  ondestroyed() {}

  /**
   * @param {PhysicalObject} other
   */
  collidesWith(other) {
    return !other ? false : this.tangible && other.tangible && hitboxesIntersect(this, other);
  }

  moveVct(vct, ignoresBlocks = false) {
    if (ignoresBlocks) this.pos.add(vct, true);
    else this.move(vct.x, vct.y);
  }

  move(dx, dy, ignoresBlocks = false) {
    this._moveX(dx, ignoresBlocks);
    this._moveY(dy, ignoresBlocks);
  }

  _moveX(dx, ignoresBlocks = false) {
    this.x += dx;
    if (ignoresBlocks) return;
    //COLLISION DETECTION AAAA
    let hx = Math.round(this.x / blockSize);
    let hy = Math.round(this.y / blockSize);
    const blockwidth = Math.min(this.height, 30);
    const blockheight = Math.min(this.width, 30);
    //Blocks
    let upright = this.world.getBlock(hx + 1, hy - 1, "blocks");
    let downright = this.world.getBlock(hx + 1, hy + 1, "blocks");
    let left = this.world.getBlock(hx - 1, hy, "blocks");
    let upleft = this.world.getBlock(hx - 1, hy - 1, "blocks");
    let right = this.world.getBlock(hx + 1, hy, "blocks");
    let downleft = this.world.getBlock(hx - 1, hy + 1, "blocks");
    //Entity colliders
    let topcollision = this.y + blockheight * 0.5;
    let bottomcollision = this.y - blockheight * 0.5;
    let leftcollision = this.x - blockwidth * 0.5;
    let rightcollision = this.x + blockwidth * 0.5;
    //Intermediary
    let hitsupleft = upleft && !upleft.walkable && bottomcollision < upleft.y + blockSize * 0.5 && leftcollision < upleft.x + blockSize * 0.5;
    let hitsupright = upright && !upright.walkable && bottomcollision < upright.y + blockSize * 0.5 && rightcollision > upright.x - blockSize * 0.5;
    let hitsdownleft = downleft && !downleft.walkable && topcollision > downleft.y - blockSize * 0.5 && leftcollision < downleft.x + blockSize * 0.5;
    let hitsdownright =
      downright && !downright.walkable && topcollision > downright.y - blockSize * 0.5 && rightcollision > downright.x - blockSize * 0.5;
    //Movement
    let noleft = (left && !left.walkable && leftcollision < left.x + blockSize * 0.5) || hitsupleft || hitsdownleft;
    let noright = (right && !right.walkable && rightcollision > right.x - blockSize * 0.5) || hitsdownright || hitsupright;
    //Final judgement
    if (noright) {
      const wall = (right ?? upright ?? downright).x - blockSize * 0.5;
      this.x = wall - blockwidth * 0.5;
      this.hitHorizontalWall(wall, this.y);
    }
    if (noleft) {
      const wall = (left ?? upleft ?? downleft).x + blockSize * 0.5;
      this.x = wall + blockwidth * 0.5;
      this.hitHorizontalWall(wall, this.y);
    }
  }

  _moveY(dy, ignoresBlocks = false) {
    this.y += dy;
    if (ignoresBlocks) return;
    //COLLISION DETECTION AAAA
    let hx = Math.round(this.x / blockSize);
    let hy = Math.round(this.y / blockSize);
    const blockwidth = Math.min(this.height, 30);
    const blockheight = Math.min(this.width, 30);
    //Blocks
    let up = this.world.getBlock(hx, hy - 1, "blocks");
    let upright = this.world.getBlock(hx + 1, hy - 1, "blocks");
    let down = this.world.getBlock(hx, hy + 1, "blocks");
    let downright = this.world.getBlock(hx + 1, hy + 1, "blocks");
    let upleft = this.world.getBlock(hx - 1, hy - 1, "blocks");
    let downleft = this.world.getBlock(hx - 1, hy + 1, "blocks");
    //Entity colliders
    let topcollision = this.y + blockheight * 0.5;
    let bottomcollision = this.y - blockheight * 0.5;
    let leftcollision = this.x - blockwidth * 0.5;
    let rightcollision = this.x + blockwidth * 0.5;
    //Intermediary
    let hitsupleft = upleft && !upleft.walkable && bottomcollision < upleft.y + blockSize * 0.5 && leftcollision < upleft.x + blockSize * 0.5;
    let hitsupright = upright && !upright.walkable && bottomcollision < upright.y + blockSize * 0.5 && rightcollision > upright.x - blockSize * 0.5;
    let hitsdownleft = downleft && !downleft.walkable && topcollision > downleft.y - blockSize * 0.5 && leftcollision < downleft.x + blockSize * 0.5;
    let hitsdownright =
      downright && !downright.walkable && topcollision > downright.y - blockSize * 0.5 && rightcollision > downright.x - blockSize * 0.5;
    //Movement
    let noup = (up && !up.walkable && bottomcollision < up.y + blockSize * 0.5) || hitsupleft || hitsupright;
    let nodown = (down && !down.walkable && topcollision > down.y - blockSize * 0.5) || hitsdownright || hitsdownleft;
    //Final judgement
    if (noup) {
      const wall = (up ?? upleft ?? upright).y + blockSize * 0.5;
      this.y = wall + blockheight * 0.5;
      this.hitVerticalWall(this.x, wall);
    }
    if (nodown) {
      const wall = (down ?? downleft ?? downright).y - blockSize * 0.5;
      this.y = wall - blockheight * 0.5;
      this.hitVerticalWall(this.x, wall);
    }
  }
  hitVerticalWall(x, y) {}
  hitHorizontalWall(x, y) {}

  rotateTowards(x, y, amount) {
    turn(this.directionRad, this.x, this.y, x, y, amount);
    this.directionRad = _turn.direction;
    return _turn.left <= 1e-12;
  }

  moveTowards(x, y, speed, turnSpeed, rotate = false, ignoreBlocks = false) {
    if (!rotate) {
      let oldRot = this.direction;
      this.direction = this._previousRot;
      this.rotateTowards(x, y, turnSpeed);
      this.moveInDirection(Vector.fromAngle(this.direction).scale(speed), ignoreBlocks);
      this._previousRot = this.direction;
      this.direction = oldRot;
      return true;
    } else {
      let done = this.rotateTowards(x, y, turnSpeed);
      this.moveInDirection(Vector.fromAngle(this.direction).scale(speed), ignoreBlocks);
      return done;
    }
  }

  /** Intent to move in a direction. */
  moveInDirection(vct, ignoreBlocks) {
    this.moveVct(vct, ignoreBlocks);
  }

  draw() {
    if (debug.hitboxes) {
      push();
      noFill();
      stroke(0, 255, 0);
      strokeWeight(2);
      rect(this.x, this.y, this.width, this.height);
      rect(this.x, this.y, Math.min(this.width, 30), Math.min(this.height, 30));
      pop();
    }
  }
  tick() {}
  /**
   * @param {PhysicalObject} otherObj
   */
  distanceTo(otherObj) {
    return otherObj ? this.pos.subXY(otherObj.x, otherObj.y).magnitude : 0;
  }
  /**
   * @param {PhysicalObject} otherObj
   */
  isWithinRange(otherObj, range) {
    return otherObj && this.pos.subXY(otherObj.x, otherObj.y).magSqr < range * range;
  }
  /**
   * @param {PhysicalObject} otherObj
   */
  isWithinSquareRange(otherObj, range) {
    return rectanglesIntersect(otherObj.x, otherObj.y, otherObj.width, otherObj.height, this.x, this.y, range, range);
  }
  distanceToPoint(x, y) {
    return ((this.y - y) ** 2 + (this.x - x) ** 2) ** 0.5;
  }
  get size() {
    return (this.width + this.height) * 0.5;
  }
  /**
   * @param {PhysicalObject[]} array Array to find objects in.
   * @param {number} maxDist Maximum distance, above which no entity will be targeted.
   * @param {(obj: PhysicalObject) => boolean} where Predicate for targeted objects.
   * @returns {PhysicalObject | null} The closest `PhysicalObject`, or `null` if the array had no `PhysicalObject`s
   */
  closestFrom(array, maxDist = Infinity, where = null) {
    let mindist = Infinity;
    let chosen = null;
    for (let obj of array) {
      if (!obj) continue;
      if (where && !where(obj)) continue;
      let dist = this.distanceTo(obj);
      if (dist > maxDist) continue;
      if (dist < mindist) {
        mindist = dist;
        chosen = obj;
      }
    }
    return chosen;
  }
  get uiX() {
    return (this.x - ui.camera.x) * ui.camera.zoom;
  }
  get uiY() {
    return (this.y - ui.camera.y) * ui.camera.zoom;
  }

  /**Shortcut for `emitEffect(effect, this, offX, offY)`. */
  emit(effect, offX, offY, impact = false) {
    emitEffect(effect, this, offX, offY, impact);
  }
}

export class ShootableObject extends PhysicalObject {
  health = 100;
  maxHealth = 0;
  team = "neutral";
  dead = false;
  hasHealthbar = true;
  _healthbarShowTime = 0;
  //defense
  /** Extra healthbar, basically. */
  shield = 0;
  _lastMaxShield = 0;
  _shieldShowTime = 0;
  /** uh oh */
  useYellowShield = false;
  /** Damage reduction for shield health. More effective vs. higher damage values. Somehow even more sensitive than armour toughness - values between [0,1] are most common.*/
  shieldRating = 0;

  /** Damage reduction. Less effective vs. higher damage values. */
  armour = 0;
  /** Increase this to decrease the amount by which higher values reduce damage. By a **lot**. _This is sensitive_, use carefully.*/
  armourToughness = 0;
  //
  init() {
    super.init();
    this.maxHealth = this.health;
  }
  createDamageNumber(amount) {
    this._baseDamageNumber(amount, this.x, this.y);
  }
  createShieldDamageNumber(amount) {
    this._shieldDamageNumber(amount, this.x, this.y);
  }
  _baseDamageNumber(amount, x, y) {
    const mag = Math.abs(amount);
    const frac = mag / this.maxHealth;
    this.world.particles.push(
      legacyTextParticle(
        x,
        y,
        rnd.float(0, Math.PI * 2),
        60,
        this.size / 30 + Math.sqrt(frac),
        0.025,
        Math.round(mag),

        createFlashingColourArray(
          amount >= 0 ?
            col.interp([col.yellow, col.red, col.black], clamp(frac, 0, 1))
          : col.interp([col.from(200, 255, 0), col.green, col.white], clamp(frac, 0, 1)),
          65,
        ),

        (1 + frac * 0.5) * 20,
        (1 + frac / 6) * 10,
        0,
        true,
      ),
    );
  }
  _shieldDamageNumber(amount, x, y) {
    const mag = Math.abs(amount);
    const frac = amount / this._lastMaxShield;
    this.world.particles.push(
      legacyTextParticle(
        x,
        y,
        rnd.float(0, Math.PI * 2),
        60,
        this.size / blockSize + Math.sqrt(frac),
        0.025,
        Math.round(mag),

        createFlashingColourArray(
          amount >= 0 ? col.interp(this.useYellowShield ? [col.yellow, col.white] : [col.blue, col.cyan, col.white], clamp(frac, 0, 1)) : col.magenta,
          65,
        ),

        (1 + frac * 0.5) * 20,
        (1 + frac / 6) * 10,
        0,
        true,
      ),
    );
  }
  onHealthZeroed(type, source) {}
  /**
   * Fired when a bullet hits this object, whatever team it's on.
   * @param {Bullet} bullet
   */
  hitByBullet(bullet) {}
  /**Deals damage to this object. If health goes below zero, the object is removed.
   *  Returns the amount of damage the object should have taken, but didn't either block or take (due to, for example, not having enough health) */
  damage(type = "normal", amount = 0, source = null) {
    if (amount < 0) return 0;

    // If shield, do stuff
    if (this.shield) amount = this.#damage_shield_dr(amount);
    if (!amount) return 0;

    this._healthbarShowTime = 180;

    // If armour, do stuff
    if (this.armour) amount = this.#damage_armour_dr(amount);

    return this.takeDamage(type, amount, source);
  }
  /** First stage of damage - modifies shields based on shield rating. Returns the reduced damage, which may be zero if the shield fully blocks it. @param {number} amount */
  #damage_shield_dr(incoming) {
    // else, show it
    this._shieldShowTime = 30;
    const shieldIDR = DR.shieldim(incoming, this.shieldRating);
    const reduced = incoming / shieldIDR;
    // shield blocks it
    if (reduced <= this.shield) {
      this.shield -= reduced;
      this.createShieldDamageNumber(reduced);
      return 0;
    }
    // shield breaks
    this.createShieldDamageNumber(this.shield);
    this.breakShield();
    // remove shield damage reduction from shield breaks
    return (reduced - this.shield) * shieldIDR;
  }
  /** Second stage - armour and armour toughness. */
  #damage_armour_dr(incoming) {
    return DR.armour(incoming, this.armour, this.armourToughness);
  }
  /** Final stage of damage - actually reducing health. */
  takeDamage(type, amount = 0, source = null) {
    let oldHP = this.health;
    if (amount === 0) return 0;
    this.createDamageNumber(Math.min(amount, this.health));
    this.health -= amount;
    // unlike <=, this handles NaNs properly
    if (!(this.health > 0)) {
      this.health = 0;
      if (!this.dead) {
        this.dead = true;
        this.onHealthZeroed(type, source);
      }
    }
    return oldHP - this.health;
  }
  addShield(amount) {
    if (this.shield == 0) this._lastMaxShield = amount;
    else this._lastMaxShield += amount;
    this.shield += amount;
  }
  move(dx, dy, ignoresBlocks) {
    super.move(dx, dy, ignoresBlocks);
    //time to die
    if (ignoresBlocks) return;
    let hx = Math.round(this.x / blockSize);
    let hy = Math.round(this.y / blockSize);
    let here = this.world.getBlock(hx, hy);
    let inBlock = here && !here.walkable && this.collidesWith(here);
    if (inBlock && this instanceof ShootableObject) {
      this.damage("suffocate", 5);
    }
  }
  breakShield() {
    this.shield = 0;
    this.emit(this.useYellowShield ? "shield-break-yellow" : "shield-break");
  }
  heal(amount) {
    this.health += amount;
    if (this.health > this.maxHealth) {
      this.health = this.maxHealth;
    }
  }
  collidesWith(obj) {
    //No collisions if dead
    return !this.dead && super.collidesWith(obj);
  }
  postDraw() {
    if (this._healthbarShowTime > 0) {
      push();
      rectMode(CORNER);
      stroke(0);
      strokeWeight(1);
      fill(0);
      rect(this.x - this.width * 0.5, this.y + this.height * 0.5 - 5, this.width, 5);
      col.fill(col.interp([col.red, col.yellow, col.green], this.health / this.maxHealth));
      noStroke();
      rect(this.x - this.width * 0.5, this.y + this.height * 0.5 - 5, (this.width * this.health) / this.maxHealth, 5);
      pop();
      this._healthbarShowTime--;
    }
    if (this._shieldShowTime > 0 && this.shield > 0) {
      this.drawShield();
      this._shieldShowTime--;
    }
  }
  drawShield() {
    push();
    const frac = this.shield / this._lastMaxShield;
    if (this.useYellowShield) {
      fill(255, 255, 100, frac * 150);
      stroke(255, 255, 100, frac * 255);
    } else {
      stroke(0, 255, 255, frac * 255);
      fill(0, 255, 255, frac * 150);
    }
    ellipse(this.x, this.y, this.width * 1.5, this.height * 1.5);
    pop();
  }
}

/**
 * Checks collisions between 2 actual objects.
 * @param {PhysicalObject} o1 First object to check
 * @param {PhysicalObject} o2 Second object to check.
 * @returns True if the objects collide.
 */
function hitboxesIntersect(o1, o2) {
  return rectanglesIntersect(o1.x, o1.y, o1.width / 2, o1.height / 2, o2.x, o2.y, o2.width / 2, o2.height / 2);
}
/**
 * Checks for collision between 2 rectangular objects/hitboxes.
 * @param {number} ox Object X position
 * @param {number} oy Object Y position
 * @param {number} odx Object width
 * @param {number} ody Object height
 * @param {number} cx Collider X
 * @param {number} cy Collider Y
 * @param {number} dx Collider width
 * @param {number} dy Collider height
 * @returns True if the rectangles are colliding or not.
 */
export function rectanglesIntersect(ox, oy, odx, ody, cx, cy, dx, dy) {
  return ox + odx >= cx - dx && ox - odx <= cx + dx && oy + ody >= cy - dy && oy - ody <= cy + dy;
}
/** Point-to-rectangle collision where x,y are the center. */
export function pointInRect(px, py, rx, ry, rw, rh) {
  return px < rx + rw * 0.5 && px > rx - rw * 0.5 && py < ry + rh * 0.5 && py > ry - rh / 2;
}
/** Point-to-rectangle collision where x,y are the top-left corner. */
export function pointInRectC(px, py, rx, ry, rw, rh) {
  return px < rx + rw && px > rx && py < ry + rh && py > ry;
}

function createFlashingColourArray(basecol, lightness = 255) {
  let lcol = col.lighten(basecol, lightness);
  return [basecol, lcol, basecol, lcol, basecol, lcol, basecol, lcol, basecol];
}
/** Damage Reduction functions. */
export const DR = {
  /**
   * Calculates the received damage for a given armour state.
   * @param {number} incoming Amount of damage being taken.
   * @param {number} armour Current armour value.
   * @param {number} toughness Current armour toughness value.
   * @param {number} p Controls how quickly the DR falls off for high $d_i$ - higher $p$ gives faster/more falloff for high $d_i$.
   * @param {number} r Controls how steeply the DR curve rises for armor values.
   * @returns The reduced damage value.
   */
  armour(incoming, armour, toughness) {
    if (incoming === 0 || armour === 0 || toughness === 0) return incoming;

    const R0 = 1 / (1 + armour);
    const denom = incoming + Math.sqrt(armour) * toughness;
    return incoming * (R0 + ((1 - R0) * incoming) / denom);
  },
  /**
   * Calculates the received damage for a given armour state, with given modifiers `p` and `r`. \
   * The normal `DR.armour(...)` uses `p=1`, `r=0.5`.
   * @param {number} incoming Amount of damage being taken.
   * @param {number} armour Current armour value.
   * @param {number} toughness Current armour toughness value.
   * @param {number} p Controls how quickly the DR falls off for high $d_i$ - higher $p$ gives faster/more falloff for high $d_i$.
   * @param {number} r Controls how steeply the DR curve rises for armor values.
   * @returns The reduced damage value.
   */
  armourpr(incoming, armour, toughness, p, r) {
    if (incoming === 0 || armour === 0 || toughness === 0) return incoming;

    const R0 = 1 / (1 + armour);

    // Inline common exponents — avoids Math.pow overhead
    const dp =
      p === 1 ? incoming
      : p === 2 ? incoming * incoming
      : p === 3 ? incoming * incoming * incoming
      : p === 0.5 ? Math.sqrt(incoming)
      : Math.pow(incoming, p);
    const ar =
      r === 1 ? armour
      : r === 2 ? armour * armour
      : r === 0.5 ? Math.sqrt(armour)
      : Math.pow(armour, r);

    const denom = dp + ar * toughness;
    return incoming * (R0 + ((1 - R0) * dp) / denom);
  },
  /**
   * Calculates the received damage for a shield state.
   * @param {number} damage Amount of damage being taken.
   * @param {number} rating Current shield rating.
   * @returns The reduced damage value.
   */
  shield(damage, rating) {
    if (damage === 0) return 0;
    return damage / this.shieldim(damage, rating);
  },
  /**
   * Calculates the inverse of the damage multiplier for a shield state.
   * @param {number} damage Amount of damage being taken.
   * @param {number} rating Current shield rating.
   * @returns The reduced damage value.
   */
  shieldim(damage, rating) {
    if (damage === 0) return 0;
    return 1 + damage * Math.sqrt(rating);
  },
  /**
   * Calculates the damage multiplier for a shield state.
   * @param {number} damage Amount of damage being taken.
   * @param {number} rating Current shield rating.
   * @returns The reduced damage value.
   */
  shieldm(damage, rating) {
    if (damage === 0) return 0;
    return 1 / this.shieldim(damage, rating);
  },
};
