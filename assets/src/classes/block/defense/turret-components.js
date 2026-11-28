import { col } from "../../../core/color.js";
import { construct, constructFromType } from "../../../core/constructor.js";
import * as MLF1 from "../../../core/mlf1.js";
import { _turn, roundNum, turn, Vector } from "../../../core/number.js";
import { Registries } from "../../../core/registry.js";
import { drawImg, rotatedImg } from "../../../core/ui.js";
import { debug } from "../../../play/debug.js";
import { autoScaledEffect } from "../../../play/effects.js";
import { blockSize } from "../../../scaling.js";
import { legacyTextParticle } from "../../effect/text-particle.js";
import { legacyWaveParticle } from "../../effect/wave-particle.js";
import { WeaponComponent } from "../../entity/entity-part.js";
import { Entity } from "../../entity/entity.js";
import { Inventory } from "../../inventory.js";
import { Item } from "../../item/item.js";
import { WeaponBulletConfiguration, WeaponShootConfiguration } from "../../item/weapon-exts.js";
import { infoOfShootPattern } from "../../item/weapon.js";
import { PhysicalObject, ShootableObject } from "../../physical.js";
import { ExtraUpdatesComponent, MovementComponent } from "../../projectile/bullet-components.js";
import { Timer } from "../../timer.js";
import { Container } from "../container.js";
/**Turret base structural component. Connects visually to diagonally adjacent blocks. */
export class TurretBase extends Container {
  health = 350;
  inventorySize = 0;
  selectable = false;
  connectorImage = "error";
  otherPart = "none";
  #ur = false; // ◥, -45
  #ul = false; // ◤, -135
  #dr = false; // ◢, 45
  #dl = false; // ◣, 135
  #center = false; // ◆, any 2 connections on the same face
  #cover = false; // ▢, any 2 diagonal connections and not centered
  tick() {
    super.tick();
    this.#dr = this.checkConnectionTo(1, 1);
    this.#dl = this.checkConnectionTo(-1, 1);
    this.#ur = this.checkConnectionTo(1, -1);
    this.#ul = this.checkConnectionTo(-1, -1);
    this.#center =
      (this.#ul && this.#dl) ||
      (this.#dr && this.#ur) ||
      (this.#ul && this.#ur) ||
      (this.#dl && this.#dr);
    this.#cover = (this.#ul && this.#dr) || (this.#dl && this.#ur);
  }
  draw() {
    if (!this.#cover) super.draw();
  }
  postDraw() {
    if (this.#center)
      rotatedImg(
        this.image,
        this.x,
        this.y,
        blockSize * Math.SQRT2,
        blockSize * Math.SQRT2,
        Math.PI / 4,
      );
    else {
      if (this.#dr) this.drawConnection(1, 1);
      if (this.#dl) this.drawConnection(-1, 1);
      if (this.#ur) this.drawConnection(1, -1);
      if (this.#ul) this.drawConnection(-1, -1);
    }
    super.postDraw();
  }
  drawConnection(x, y) {
    let vct = new Vector(x, y).scale(11 * Math.SQRT1_2).addXY(this.x, this.y);
    if (x === y)
      rotatedImg(
        this.connectorImage,
        vct.x,
        vct.y,
        Math.ceil(blockSize * Math.SQRT2),
        Math.ceil(blockSize * Math.SQRT2),
        Math.PI,
        true,
      );
    else
      drawImg(
        this.connectorImage,
        vct.x,
        vct.y,
        Math.ceil(blockSize * Math.SQRT2),
        Math.ceil(blockSize * Math.SQRT2),
      );
  }
  checkConnectionTo(x, y) {
    let blk = this.world.getBlock(this.gridX + x, this.gridY + y, "blocks");
    return blk?.registryName === this.registryName || blk?.registryName === this.otherPart;
  }
  createExtendedDetails() {
    return `#=-Building:#--\n  Controller is #>>${Registries.blocks.tryGet(this.otherPart)?.image ?? "error"}#e-${Registries.blocks.tryGet(this.otherPart)?.name ?? this.otherPart}#--`;
  }
}

export class TurretController extends TurretBase {
  maxSize = 2;
  gunCanFire = false;
  get gunDirection() {
    return (this.gunDirectionRad * 180) / Math.PI;
  }
  gunDirectionRad = 0;
  //defaults
  turnSpeed = 5;
  shootCone = -1;
  /**@type {PhysicalObject} */
  target = null;

  inventorySize = 1;
  selectable = true;
  /**@type {Inventory} */
  turretinv = null;

  get lastAmmo() {
    return this.turret?.lastAmmo;
  }
  /** @type {TurretItem} */
  get turret() {
    let i = this.turretinv.get(0)?.getItem();
    return i instanceof TurretItem ? i : null;
  }
  get gunTurnSpeed() {
    return this.turret?.turnSpeed;
  }
  get gunShootCone() {
    return this.turret?.shootCone;
  }
  get range() {
    return this.turret?.range;
  }
  init() {
    super.init();
    this.turretinv = new Inventory(1, this.turretinv);
  }
  postDraw2() {
    if (debug.ai) this._debugAI();
    this.turret?.component?.draw(
      this.x,
      this.y,
      this.gunDirection,
      Math.cos(this.gunDirectionRad) < 0,
    );
  }
  fire() {
    this.turret?.fire(this);
  }
  tick() {
    super.tick();
    const turret = this.turret;
    if (turret) {
      if (this.getSize() < turret.baseSize) {
        this.warnSize(turret.baseSize);
        return;
      }
      turret.tick(this);
      if (this.target) {
        if (this.target.dead) this.target = null;
        else if (this.target instanceof Entity) {
          const ammo = turret.bullets.getAmmo(this.lastAmmo);
          const mc = ammo ? ammo.get(MovementComponent) : null;
          const ef = ammo ? ammo.get(ExtraUpdatesComponent) : null;
          const spd = (mc?.speed ?? 10) * (1 + (ef?.amount ?? 0));
          const framesToImpact = this.distanceTo(this.target) / spd;
          const predictedOffset =
            this.target instanceof Entity ?
              this.target.predictMotion(framesToImpact || 0)
            : Vector.ZERO;
          turn(
            this.gunDirectionRad,
            this.x,
            this.y,
            this.target.x + predictedOffset.x,
            this.target.y + predictedOffset.y,
            this.gunTurnSpeed ?? this.turnSpeed,
          );
          this.gunDirectionRad = _turn.direction;
          this.gunCanFire = _turn.left < this.gunShootCone ?? this.shootCone;
        } else {
          turn(
            this.gunDirectionRad,
            this.x,
            this.y,
            this.target.x,
            this.target.y,
            this.gunTurnSpeed ?? this.turnSpeed,
          );
          this.gunDirectionRad = _turn.direction;
          this.gunCanFire = _turn.left < this.gunShootCone ?? this.shootCone;
        }
        // Math.abs(this.gunDirection - target.pos.sub(this.pos).angle) <
        // (this.gunShootCone ?? this.shootCone);
      }
      this.ai();
    }
  }
  serialise() {
    let b = super.serialise();
    b.turretinv = this.turretinv.serialise();
    return b;
  }
  /**
   * @param {Container} deserialised
   * @param {object} creator
   */
  static applyExtraProps(deserialised, creator) {
    super.applyExtraProps(deserialised, creator);
    deserialised.turretinv = Inventory.deserialise(creator.turretinv);
  }
  createExtendedDetails() {
    const base = Registries.blocks.tryGet(this.otherPart);
    const baseImg = base?.image ?? "error";

    // Make base image
    const ms = this.maxSize;
    const l = ms * 2 + 1;
    /** @type {Array<string>} */
    const visualiser = new Array(l);
    for (let i = 0; i < ms; i++) {
      const spacing = (ms - i) * 2 - 1;
      visualiser[i] =
        `${"#>>spacer".repeat(i)}#>>${baseImg}${"#>>spacer".repeat(spacing)}#>>${baseImg}${"#>>spacer".repeat(i)}#--`;
    }
    visualiser[ms] =
      `${"#>>spacer".repeat(ms)}#>>${this.image ?? "error"}${"#>>spacer".repeat(ms)}#--`;
    for (let i = 0; i < ms; i++) {
      const spacing = (ms - i) * 2 - 1;
      visualiser[ms * 2 - i] =
        `${"#>>spacer".repeat(i)}#>>${baseImg}${"#>>spacer".repeat(spacing)}#>>${baseImg}${"#>>spacer".repeat(i)}#--`;
    }

    return `#=-Inventory:\n  #d-${this.inventorySize}#-- ammo slots\n#=-Building:\n  #e-${this.maxSize}#-- maximum cross radius\n  Base block is #>>${baseImg}#e-${base?.name ?? this.otherPart}#--\n  Max. size diagram:\n  ${visualiser.join("\n  ")}\n  Key:\n    #>>${baseImg}#-- Base\n    #>>${this.image ?? "error"}#-- Controller (this)\n    #>>spacer#-- Any block, including air`;
  }
  drawTooltip(x, y, outlineColour, backgroundColour, forceVReverse = false) {
    super.drawTooltip(x, y, outlineColour, backgroundColour, forceVReverse);
    MLF1.draw(
      x - 70,
      y - 30,
      "Turret",
      null,
      Item.getColourFromRarity(0, "dark"),
      outlineColour,
      backgroundColour,
      15,
    );
    this.turretinv.draw(
      x + 17,
      y - 20,
      null,
      6,
      30,
      outlineColour,
      backgroundColour,
      forceVReverse,
    );
  }
  /** Generic AI for attacking entities.
   * @param {(phys: PhysicalObject) => boolean} conditions Condition for selecting entities, to make this AI less generic.
   * @param {boolean} [shoots=true] Whether or not the entity should shoot at the new target.
   * @returns {boolean} `true` if an entity is being targeted, `false` if not.
   */
  ai(conditions = () => true, shoots = true, attackBlocks = true, attackEntities = true) {
    let tempTarget = this.target;
    let entity =
      attackEntities ?
        this.closestFrom(
          this.world.entities,
          this.range,
          (ent) => !ent.dead && ent.team !== this.team && ent.visible && conditions(ent),
        )
      : null;
    let block =
      attackBlocks ?
        this.closestFrom(
          this.world.blocksInSquare(
            Math.round(this.gridX),
            Math.round(this.gridY),
            Math.round(this.range / blockSize),
            "blocks",
          ),
          this.range,
          (blk) => blk.team !== this.team && conditions(blk),
        )
      : null;
    this.target = this.closestFrom([entity, block], this.range);
    if (this.target) {
      if (this.gunCanFire && shoots && this.distanceTo(this.target) < this.range) {
        this.fire();
      }
      return true;
    } else {
      this.target = tempTarget;
      this.gunCanFire = false;
      return false;
    }
  }
  _debugAI() {
    push();
    noFill();
    strokeWeight(4);
    col.stroke(this.target instanceof ShootableObject ? col.red : col.green);
    if (this.target) {
      square(this.target.x, this.target.y, this.size);
      line(this.x, this.y, this.target.x, this.target.y);
    }
    let directionLine = Vector.fromAngle(this.gunDirection).scale(this.range);
    if (this.gunCanFire) stroke(0, 255, 255);
    else stroke(100, 0, 255);
    line(this.x, this.y, this.x + directionLine.x, this.y + directionLine.y);
    if (this.target instanceof ShootableObject) stroke(200, 0, 255, 100);
    else stroke(255, 255, 0, 100);
    circle(this.x, this.y, this.attackRange * 2);
    pop();
  }
  getSize() {
    for (let size = 1; size < this.maxSize; size++) {
      if (
        !this.checkConnectionTo(size, size) ||
        !this.checkConnectionTo(size, -size) ||
        !this.checkConnectionTo(-size, size) ||
        !this.checkConnectionTo(-size, -size)
      )
        return size;
    }
    return this.maxSize;
  }
  warnSize(targetSize) {
    if (targetSize > this.maxSize) {
      this.#warnSquare(0, 0);
      this.world.particles.push(
        legacyTextParticle(
          (this.gridX + 0.5) * blockSize,
          (this.gridY + 0.5 - targetSize) * blockSize - 10 * targetSize,
          0,
          1,
          0,
          0,
          "Controller\nincompatible",
          [col.red],
          10 * targetSize,
          10 * targetSize,
          0,
          true,
        ),
      );
    } else {
      for (let size = 1; size < targetSize; size++) {
        if (!this.checkConnectionTo(size, size)) this.#warnSquare(size, size);
        if (!this.checkConnectionTo(size, -size)) this.#warnSquare(size, -size);
        if (!this.checkConnectionTo(-size, size)) this.#warnSquare(-size, size);
        if (!this.checkConnectionTo(-size, -size)) this.#warnSquare(-size, -size);
      }
      this.world.particles.push(
        legacyTextParticle(
          (this.gridX + 0.5) * blockSize,
          (this.gridY + 0.5 - targetSize) * blockSize - 10 * targetSize,
          0,
          1,
          0,
          0,
          "Base too small\n" + this.getSize() + "/" + targetSize,
          [col.red],
          10 * targetSize,
          10 * targetSize,
          0,
          true,
        ),
      );
    }
  }
  #warnSquare(x, y) {
    this.world.particles.push(
      legacyWaveParticle(
        (this.gridX + x) * blockSize,
        (this.gridY + y) * blockSize,
        0,
        blockSize / 2,
        blockSize / 2,
        [col.red],
        5,
        5,
      ),
      legacyTextParticle(
        (this.gridX + x) * blockSize,
        (this.gridY + y) * blockSize,
        0,
        0,
        0,
        0,
        "!",
        [col.red],
        blockSize / 1.2,
        blockSize / 1.2,
        0,
        true,
      ),
    );
  }
  break(type) {
    if (super.break(type)) this.turretinv.drop(this.world, this.x, this.y);
    return true;
  }
  value() {
    return (
      super.value() +
      (this.turretinv.get(0) ? this.turretinv.get(0).getItem()?.baseSize || 0 : 0) +
      2
    );
  }
}

export class TurretItem extends Item {
  timer = new Timer();
  ammoUse = 1;

  shootX = 15;
  shootY = 0;
  bullets = new WeaponBulletConfiguration();
  shoot = new WeaponShootConfiguration();

  //Mounting
  range = 180;
  baseSize = 0;

  //Internal
  #cooldown = 0;

  //Special weapon effects
  accel = 0;
  accelDecay = 0;
  maxAccel = 2;
  #acceleration = 0;
  #accelerated = 0;
  #lastReload = 0;
  #lastCharge = 0;
  lastAmmo = "none";

  component = {};

  turnSpeed = 5;
  shootCone = 10;

  init() {
    super.init();
    this.component = construct(this.component, "component");
    this.shoot = constructFromType(this.shoot, WeaponShootConfiguration);
    this.bullets = constructFromType(this.bullets, WeaponBulletConfiguration);
    // make turnspeed and cone radians
    this.turnSpeed = this.turnSpeed / 180 * Math.PI;
    if (this.shootCone === -1) this.shootCone = this.turnSpeed * 2;
    else this.shootCone = this.shootCone / 180 * Math.PI;
  }

  /**@param {TurretController} turret  */
  tick(turret) {
    super.tick();
    this.timer.tick();
    this.decelerate();
    this.component?.tick(turret);
    if (this.#cooldown > 0) {
      this.#cooldown--;
      if (this.#cooldown <= 0) {
        let pos = this._getShootPos(turret);
        autoScaledEffect(this.shoot.readyEffect, this.world, pos.x, pos.y, pos.direction);
      }
    }
  }
  getAcceleratedReloadRate(shoot) {
    if (this.#acceleration <= -1 || this.#acceleration > this.maxAccel) return shoot.reload; //If bad acceleration then ignore it
    return shoot.reload / (1 + this.#acceleration); //2 acceleration = 200% fire rate increase = 3x fire rate
  }
  accelerate(shoot) {
    this.#accelerated = this.getAcceleratedReloadRate(shoot) * 1.1; //Always wait for at least the reload time before deceling
    if (this.#acceleration < this.maxAccel) {
      this.#acceleration += this.accel;
    }
    if (this.#acceleration > this.maxAccel) {
      this.#acceleration = this.maxAccel;
    }
  }
  decelerate() {
    //If accelerated this frame, don't slow down
    if (this.#accelerated > 0) {
      this.#accelerated--;
      return;
    }
    //Else do
    if (this.#acceleration > 0) {
      this.#acceleration -= this.accelDecay;
    }
    if (this.#acceleration < 0) {
      this.#acceleration = 0;
    }
  }
  _getShootPos(turret) {
    let pos = this.component.getPosOn(turret);
    pos.direction = turret.gunDirectionRad;
    pos.x += Math.cos(pos.direction) * this.shootX + Math.sin(pos.direction) * this.shootY;
    pos.y += Math.sin(pos.direction) * this.shootX + Math.cos(pos.direction) * this.shootY;
    return pos;
  }
  /**
   * @param {TurretController} turret
   */
  fire(turret, shoot = this.shoot, bulletConfig = this.bullets) {
    if (this.#cooldown <= 0) {
      //choose ammo
      let ammoType = "-";
      for (let ammo in bulletConfig.ammos) {
        if (bulletConfig.getAmmo(ammo) !== null && turret.inventory.hasItem(ammo, this.ammoUse)) {
          ammoType = ammo;
          break;
        }
      }
      // stop if no ammo type found
      if (ammoType === "-") return;
      // fire
      this.#lastReload = shoot.reload;
      this.#lastCharge = shoot.charge;
      this.lastAmmo = ammoType;
      if (shoot.charge > 0) {
        let pos = this._getShootPos(turret);
        autoScaledEffect(shoot.chargeEffect, turret.world, pos.x, pos.y, pos.direction, () =>
          this._getShootPos(turret),
        );
        this.#cooldown = shoot.reload + shoot.charge;
        this.timer.do(() => {
          this._internalFire(turret, shoot, ammoType, bulletConfig);
        }, shoot.charge);
      } else this._internalFire(turret, shoot, ammoType, bulletConfig);
    }
  }
  _useAmmo(turret, ammoType) {
    if (ammoType === "none") return true;
    if (turret.inventory.hasItem(ammoType, this.ammoUse))
      turret.inventory.removeItem(ammoType, this.ammoUse);
    else return false;
    return true;
  }
  _internalFire(turret, shoot = this.shoot, ammoType, bulletConfig = this.bullets) {
    if (!this._useAmmo(turret, ammoType)) return;

    this.#cooldown = this.getAcceleratedReloadRate(shoot);
    this.accelerate(shoot); //Apply acceleration effects

    this.timer.repeat(
      () => {
        let pos = this._getShootPos(turret);
        autoScaledEffect(shoot.effect, turret.world, pos.x, pos.y, pos.direction);
        const model = bulletConfig.getAmmo(ammoType);
        if (model)
          model.emit(
            pos.x,
            pos.y,
            shoot.pattern.amount,
            degrees(pos.direction),
            shoot.pattern.spread,
            shoot.pattern.spacing,
            turret.world,
            turret,
          );
        if (this.component instanceof WeaponComponent) {
          this.component.trigger(shoot.recoilScale, 0);
        }
      },
      shoot.pattern.burst,
      shoot.pattern.interval,
    );
  }
  createProgressBar() {
    if (this.#cooldown <= this.#lastReload)
      return ""
        .padEnd((this.#cooldown / this.#lastReload) * 15, "■")
        .padEnd(15, "□")
        .substring(0, 15);
    else
      return ""
        .padEnd(15 - ((this.#cooldown - this.#lastReload) / this.#lastCharge) * 15, "■")
        .padEnd(15, "□")
        .substring(0, 15);
  }
  createExtendedDetails() {
    return `#=-Attack:\n  #d-${roundNum(this.range/30, 1)}#-- tiles detection range\n${infoOfShootPattern(this.shoot, this.bullets, this.ammoUse)}`;
  }
}
