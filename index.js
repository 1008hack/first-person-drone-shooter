`use strict`;
const canvas = document.querySelector(`canvas`);
const ctx = canvas.getContext(`2d`);
canvas.width = 1000;
canvas.height = 1000;
const FPS = 120;

let debugNumber = 10000;

/**
 * @description Do not use <iframe>, because it can cause instanceof Error
 */

/**
 * @typedef { typeof Vector.ORTHOGONAL | typeof Vector.POLAR } VectorSystem
 * @typedef { typeof Vector3D.X | typeof Vector3D.Y | typeof Vector3D.Z } Axis3D
 * @typedef { Angle | Number } AngleType
 */

function square(num) {
  return num * num;
}

/**
 * Checks if a value is a real, usable number (not NaN, not null, not undefined).
 * @param { any } value
 * @returns { Boolean }
 */
function isNaNSeriously(value) {
  return value instanceof Number
    ? Number.isNaN(value.valueOf())
    : Number.isNaN(value);
}
/**
 * Checks if a value is a real, usable number.
 * @param { any } value
 * @returns { Boolean }
 */
function isNumberSeriously(value) {
  if (value instanceof Number) return true;
  return typeof value === `number`;
}
/**
 *
 * @param { any } target
 * @returns { String }
 */
function toString(target) {
  return `${target}`;
}

/**
 *
 * @param { Number } Number
 * @param { [ Number, Number ] } range The Array to provide a pair of numbers.
 */
function between(number, range, evenEdge = true) {
  if (!isNumberSeriously(number))
    throw new TypeError(`The provided value is not Number`);
  if (range == null)
    throw new TypeError(
      `Cannot use null or undefined instead the Array that provides Number`,
    );
  if (!(range instanceof Array))
    throw new TypeError(`The provided value is not Array`);
  if (range.length < 2)
    throw new RangeError(`The provided Array is too short to handle`);
  const [a, b] = range;
  if (!isNumberSeriously(a) || !isNumberSeriously(b))
    throw new TypeError(`The provided Array is formed invalid`);
  if (evenEdge) {
    if (a < b) return a <= number && number <= b;
    return b <= number && number <= a;
  }
  if (a < b) return a < number && number < b;
  return b < number && number < a;
}

class ErrorCompact extends Error {
  constructor(message, name) {
    super(message);
    this.name = name;
  }
}
class TypeErrorCompact extends TypeError {
  constructor(message, name) {
    super(message);
    this.name = name;
  }
}
class RangeErrorCompact extends RangeError {
  constructor(message, name) {
    super(message);
    this.name = name;
  }
}

/**
 * @class
 * @template T
 * @extends { Array<T> }
 * has methods to handle null better and easily.
 * @access public
 */
class ArrayX extends Array {
  constructor(...elements) {
    super(...elements);
  }
  /**
   * Replaces the null elements with new elements in order.
   * If there is no null, then appends the left ones to the end of an array.
   * @access public
   * @param { Array<T> } items New elements to add to the array.
   * @returns { Number } The new length of the array
   */
  pushX(...items) {
    let i;
    for (i = 0; i < items.length && this.includes(null); i++)
      this[this.indexOf(null)] = items[i];
    if (i < items.length) while (i < items.length) this.push(items[i++]);
    return this.length;
  }
  /**
   * Replaces each element that matches the condition(depends on the result of the specified callback function) with null.
   * @access public
   * @param { (current : T, index : Number, arrayX : typeof this) => Boolean } callbackfn A function that judges which elements to pass it or fail
   * @returns { void }
   */
  deleteIf(callbackfn) {
    for (let i = 0; i < this.length; i++)
      if (callbackfn(this[i], i, this)) this[i] = null;
  }
  /**
   * Removes null.
   * Does not make empty volume.
   * @access public
   * @returns { void }
   */
  filterNull() {
    while (super.includes(null)) super.splice(super.indexOf(null), 1);
  }
  /**
   * Removes each element that matches the condition(depends on the result of the specified callback function).
   * Does not make empty volume.
   * @access public
   * @param { (current : T, index : Number, arrayX : typeof this) => Boolean } callbackfn A function that judges which elements to pass it or fail
   * @returns { void }
   */
  eliminate(callbackfn) {
    let c = super.reduce(function (acc, curr, index) {
      return callbackfn(curr, index, this) ? index : acc;
    }, -1);
    if (c == -1) return;
    super.splice(c, 1);
    this.eliminate(callbackfn);
  }
}

/**
 * @class
 */
class Angle {
  /**
   *
   * @param { AngleType } angle
   * @returns { Angle }
   */
  static convertAngle(angle) {
    if (angle instanceof Angle) return new Angle(angle.theta);
    if (typeof angle == `number`) return new Angle(angle);
    if (angle === null) return new Angle(null);
    throw new TypeError(`Cannot convert ${angle} to Angle`);
  }
  constructor(theta) {
    this.theta = theta;
  }
  #props = {
    theta: null,
  };
  set theta(theta) {
    if (!isNumberSeriously(theta) && theta !== null)
      throw new TypeError(`Cannot use Non-Number instead Number`);
    this.#props.theta = theta % (Math.PI * 2);
  }
  /**
   * @returns { Number }
   */
  get theta() {
    return this.#props.theta;
  }
  set degree(degree) {
    this.theta = (degree * Math.PI) / 180;
  }
  /**
   * @returns { Number }
   */
  get degree() {
    return (this.theta * 180) / Math.PI;
  }
  clone() {
    return new Angle(this.theta);
  }
  vector() {
    return new Vector(Vector.POLAR, this.theta, 1);
  }
}

/**
 * @class
 */
class Vector {
  /**
   * @static
   * @type { Symbol }
   */
  static ORTHOGONAL = Symbol(`The Orthogonal`);
  /**
   * @static
   * @type { Symbol }
   */
  static POLAR = Symbol(`The Polar`);
  /**
   * @static
   * @class
   */
  static RadiusNegativeError = class extends ErrorCompact {
    constructor() {
      super(
        `radius shouldn't negative, instead change angle by 180deg`,
        `VectorError`,
      );
    }
  };
  /**
   * @static
   * @class
   */
  static PolarError = class extends ErrorCompact {
    constructor() {
      super(
        `Before use polar any single property setter, vector properties must be perfect`,
        `VectorError`,
      );
    }
  };
  /**
   * @static
   * @class
   */
  static EmptyInputError = class extends TypeErrorCompact {
    constructor() {
      super(`Cannot use undefined instead Vector`, `VectorError`);
    }
  };
  /**
   * @static
   * @class
   */
  static NonVectorError = class extends TypeErrorCompact {
    constructor() {
      super(`Cannot use Non-Vector instead Vector`, `VectorError`);
    }
  };
  /**
   * @static
   * @class
   */
  static SystemInValidError = class extends RangeErrorCompact {
    constructor() {
      super(
        `'system' should be Vector.ORTHOGONAL to use the orthogonal or Vector.POLAR to use the polar. Anything another NOT ALLOWED.`,
        `VectorError`,
      );
    }
  };
  /**
   * @static
   * @param { Vector } acc
   */
  static #allValid(...vectors) {
    for (const { isValid } of vectors) if (!isValid()) return false;
    return true;
  }
  /**
   * @static
   * @param { Vector } acc
   */
  static #allVector(...vectors) {
    return !vectors.reduce(function (acc, curr) {
      return acc || !(curr instanceof Vector);
    }, false);
  }
  /**
   * @static
   * @param { Vector } acc
   */
  static #assignOrthogonalReduceFunction(acc, { x = acc.x, y = acc.y }) {
    const clone = acc.clone();
    clone.orthogonal = [
      isNaNSeriously(x) ? acc.x : x,
      isNaNSeriously(y) ? acc.y : y,
    ];
    return clone;
  }
  /**
   * @static
   * @param { Array<Vector> } vectors
   */
  static assignOrthogonal(...vectors) {
    if (vectors.length == 0) throw new Vector.EmptyInputError();
    if (!Vector.#allVector(...vectors)) throw new Vector.NonVectorError();
    return vectors.reduce(
      Vector.#assignOrthogonalReduceFunction,
      new Vector(Vector.ORTHOGONAL, null, null),
    );
  }
  /**
   * @static
   * @param { Number } len
   * @param { Array<Vector> } vectors
   */
  static unisized(len = 1, ...vectors) {
    if (!isNumberSeriously(len))
      throw new TypeError(`Cannot use Non-Number instead Number`);
    if (vectors.length == 0) throw new Vector.EmptyInputError();
    if (!Vector.#allVector(...vectors)) throw new Vector.NonVectorError();
    if (!Vector.#allValid(...vectors)) throw new Vector.NonVectorError();
    return vectors.map(function ({ theta }) {
      return new Vector(Vector.POLAR, theta, len);
    });
  }
  /**
   * @static
   * @param { Vector } vI
   * @param { Vector } vII
   */
  static add(vI, vII) {
    if (!(vI instanceof Vector) || !(vII instanceof Vector))
      throw new Vector.NonVectorError();
    const { x: XI, y: YI } = vI;
    const { x: XII, y: YII } = vII;
    return new Vector(this.ORTHOGONAL, XI + XII, YI + YII);
  }
  /**
   * @static
   * @param { Vector } vI
   * @param { Vector } vII
   */
  static sub(vI, vII) {
    if (!(vI instanceof Vector) || !(vII instanceof Vector))
      throw new Vector.NonVectorError();
    const { x: XI, y: YI } = vI;
    const { x: XII, y: YII } = vII;
    return new Vector(this.ORTHOGONAL, XI - XII, YI - YII);
  }
  #props = {
    x: null,
    y: null,
  };
  /**
   *
   * @param { VectorSystem } system
   */
  constructor(system, x = null, y = null) {
    if (![Vector.ORTHOGONAL, Vector.POLAR].includes(system))
      throw new Vector.SystemInValidError();
    if (system == Vector.POLAR) this.polar = [x, y];
    if (system == Vector.ORTHOGONAL) this.orthogonal = [x, y];
  }
  get x() {
    return this.#props.x;
  }
  set x(x) {
    if (!isNumberSeriously(x) && x !== null)
      throw new TypeError(`x of Vector-instance must be a number or null`);
    this.#props.x = x;
  }
  get y() {
    return this.#props.y;
  }
  set y(y) {
    if (!isNumberSeriously(y) && y !== null)
      throw new TypeError(`y of Vector-instance must be a number or null`);
    this.#props.y = y;
  }
  get theta() {
    return this.polar[0];
  }
  set theta(a) {
    if (!isNumberSeriously(a))
      throw new TypeError(`theta of Vector-instance should be number`);
    if (this.x == null || this.y == null) throw new Vector.PolarError();
    this.polar = [a, this.radius];
  }
  get radius() {
    return this.polar[1];
  }
  set radius(r) {
    if (!isNumberSeriously(r))
      throw new TypeError(`radius of Vector-instance should be number`);
    if (this.x == null || this.y == null) throw new Vector.PolarError();
    this.polar = [this.theta, r];
  }
  set orthogonal([x = this.x, y = this.y] = [null, null]) {
    if (x !== null && !isNumberSeriously(x))
      throw new TypeError(`x should be number`);
    if (y !== null && !isNumberSeriously(y))
      throw new TypeError(`y should be number`);
    this.x = x;
    this.y = y;
  }
  get orthogonal() {
    return [this.x, this.y];
  }
  set polar([a, r] = [null, null]) {
    if (a == null || r == null)
      throw new Error(
        `It should be no blank to set by polar. (Or it can cause fatal logical error.)`,
      );
    if (!isNumberSeriously(a)) throw new TypeError(`a should be number`);
    if (!isNumberSeriously(r)) throw new TypeError(`r should be number`);
    if (r < 0) throw new Vector.RadiusNegativeError();
    const COSINE = Math.cos(a) * r;
    const SINE = Math.sin(a) * r;
    this.x = COSINE;
    this.y = SINE;
  }
  get polar() {
    if (this.x === null || this.y === null) return [NaN, NaN];
    const ANGLE = Math.atan2(this.y, this.x);
    const distance = Math.sqrt(this.x * this.x + this.y * this.y);
    return [ANGLE, distance];
  }
  get [Symbol.toStringTag]() {
    return `Vector`;
  }
  clone() {
    return new Vector(Vector.ORTHOGONAL, this.x, this.y);
  }
  methodAssignOrthogonal({ x = this.x, y = this.y }) {
    return new Vector(Vector.ORTHOGONAL, x, y);
  }
  methodAssignPolar({ theta = this.theta, radius = this.radius }) {
    if (theta == null || radius == null)
      throw new Error(
        `There should be no blank(when assigned) to assign by polar. (Or it can cause fatal logical error.)`,
      );
    return new Vector(Vector.POLAR, theta, radius);
  }
  isValid() {
    return isNumberSeriously(this.x) && isNumberSeriously(this.y);
  }
  isUsable() {
    return this.isValid() && !isNaNSeriously(this.x) && !isNaNSeriously(this.y);
  }
  toString() {
    return `${this.constructor.name}(${this.x}, ${this.y})`;
  }
  static dot(vI, vII) {
    if (!(vI instanceof Vector) || !(vII instanceof Vector))
      throw new Vector.NonVectorError();
    return vI.x * vII.x + vI.y * vII.y;
  }
  static cross(vI, vII) {
    if (!(vI instanceof Vector) || !(vII instanceof Vector))
      throw new Vector.NonVectorError();
    return vI.x * vII.y - vI.y * vII.x;
  }
}

/**
 * @class
 */
class Vector3D {
  /**
   * @static
   * @type { Symbol }
   */
  static X = Symbol(`Axis X`);
  /**
   * @static
   * @type { Symbol }
   */
  static Y = Symbol(`Axis Y`);
  /**
   * @static
   * @type { Symbol }
   */
  static Z = Symbol(`Axis Z`);
  /**
   * @static
   * @class
   */
  static InvalidError = class extends ErrorCompact {
    constructor() {
      super(`Cannot use Non-Vector3D instead Vector3D`, `3dVectorError`);
    }
  };
  /**
   *
   * @param { Vector3D } vI
   * @param { Vector3D } vII
   * @returns
   */
  static sub(vI, vII) {
    if (!vI.isValid() || !vII.isValid()) throw new Vector3D.InvalidError();
    const { x: XI, y: YI, z: ZI } = vI;
    const { x: XII, y: YII, z: ZII } = vII;
    return new Vector3D(XI - XII, YI - YII, ZI - ZII);
  }
  /**
   *
   * @param { Vector3D } vI
   * @param { Vector3D } vII
   * @returns
   */
  static add(vI, vII) {
    if (!vI.isValid() || !vII.isValid()) throw new Vector3D.InvalidError();
    const { x: XI, y: YI, z: ZI } = vI;
    const { x: XII, y: YII, z: ZII } = vII;
    return new Vector3D(XI + XII, YI + YII, ZI + ZII);
  }
  /**
   *
   * @param { Number } x
   * @param { Number } y
   * @param { Number } z
   */
  constructor(x = null, y = null, z = null) {
    this.x = x;
    this.y = y;
    this.z = z;
  }
  #props = {
    x: null,
    y: null,
    z: null,
  };
  set x(x) {
    if (typeof x != `number` && !(x instanceof Number) && x !== null)
      throw new TypeError(`x of Vector-instance should be number(null ok)`);
    this.#props.x = x;
  }
  get x() {
    return this.#props.x;
  }
  set y(y) {
    if (typeof y != `number` && !(y instanceof Number) && y !== null)
      throw new TypeError(`y of Vector-instance should be number(null ok)`);
    this.#props.y = y;
  }
  get y() {
    return this.#props.y;
  }
  set z(z) {
    if (typeof z != `number` && !(z instanceof Number) && z !== null)
      throw new TypeError(`z of Vector-instance should be number(null ok)`);
    this.#props.z = z;
  }
  get z() {
    return this.#props.z;
  }
  /**
   *
   * @param { Number } a
   */
  scale(a) {
    if (a === null)
      throw new TypeError(`Cannot convert undefined or null to Number`);
    this.x *= a;
    this.y *= a;
    this.z *= a;
  }
  /**
   * @param { Angle } angle
   */
  #rotateX(angle) {
    const vectorYZ = new Vector(this.y, this.z);
    vectorYZ.theta += angle;
    this.y = vectorYZ.x;
    this.z = vectorYZ.y;
  }
  /**
   * @param { Angle } angle
   */
  #rotateY(angle) {
    const vectorXZ = new Vector(this.x, this.z);
    vectorXZ.theta += angle;
    this.x = vectorXZ.x;
    this.z = vectorXZ.y;
  }
  /**
   * @param { Angle } angle
   */
  #rotateZ(angle) {
    const vectorXY = new Vector(this.x, this.y);
    vectorXY.theta += angle;
    this.x = vectorXY.x;
    this.y = vectorXY.y;
  }
  /**
   * @param { AngleType } angle
   * @param { Axis3D } axis
   */
  rotate(angle, axis) {
    if (Angle.convertAngle(angle) === null)
      throw new RangeError(`Cannot use invalid angle`);
    if (![Vector3D.X, Vector3D.Y, Vector3D.Z].includes(axis))
      throw new RangeError(`Should use Vector3D.X, Vector3D.Y or Vector3D.Z`);
    if (axis == Vector3D.X) this.#rotateX(angle);
    if (axis == Vector3D.Y) this.#rotateY(angle);
    if (axis == Vector3D.Z) this.#rotateZ(angle);
  }
  norm() {
    return Math.sqrt(this.x * this.x + this.y * this.y + this.z * this.z);
  }
  clone() {
    return new Vector3D(this.x, this.y, this.z);
  }
  isValid() {
    return (
      isNumberSeriously(this.x) &&
      isNumberSeriously(this.y) &&
      isNumberSeriously(this.z)
    );
  }
  isUsable() {
    return (
      this.isValid() &&
      isNaNSeriously(this.x) &&
      isNaNSeriously(this.y) &&
      isNaNSeriously(this.z)
    );
  }
}

const ALTITUDE_OPTION = {
  LOW: 15,
  MED: 45,
  HIH: 60,
};
Object.freeze(ALTITUDE_OPTION);

class Flight {
  /**
   *
   * @param { Number } altitute
   * @param { Vector } spawnPoint
   * @param { Vector } force
   */
  constructor(
    altitute = ALTITUDE_OPTION.LOW,
    spawnPoint = new Vector(Vector.POLAR, 0, 500),
    force = new Vector(Vector.POLAR, 0, 0),
  ) {
    this.altitute = altitute;
    this.locationVector = spawnPoint;

    this.force = force;
  }
  #props = {
    /**
     * @type { Number }
     */
    altitute: null,
    /**
     * @type { Vector }
     */
    locationVector: null,
    /**
     * @type { Vector }
     */
    force: null,
  };
  set altitute(a) {
    if (!isNumberSeriously(a)) this.#props.altitute = NaN;
    this.#props.altitute = a;
  }
  set locationVector(a) {
    if (!(a instanceof Vector))
      throw new RangeError(
        `Failed to set the 'locationVector' property on 'Flight'`,
      );
    this.#props.locationVector = a;
  }
  set force(a) {
    if (!(a instanceof Vector))
      throw new RangeError(
        `Failed to set the 'locationVector' property on 'Flight'`,
      );
    this.#props.force = a;
  }
  get altitute() {
    return this.#props.altitute;
  }
  get locationVector() {
    return this.#props.locationVector;
  }
  get force() {
    return this.#props.force;
  }
  get vec3d() {
    return new Vector3D(
      this.locationVector.x,
      this.altitute,
      this.locationVector.y,
    );
  }
  tick() {
    const FORCE = this.force.clone();
    // FORCE.theta /= FPS
    this.locationVector = Vector.add(this.locationVector, FORCE);
  }
}
class Hit {
  /**
   * @param { Flight } drone
   */
  constructor(drone) {
    this.locationVector = drone.locationVector;
    this.vec3d = drone.vec3d;
    this.leftTime = FPS * 1;
  }
  tick() {
    this.leftTime--;
  }
}

class Bullet {
  /**
   *
   * @param { AngleType } aos
   * @param { AngleType } direction
   * @param { { speed : Number, livingChance : Number, weight : Number } } id
   */
  constructor(aos, direction, { speed, livingChance, weight }) {
    /**
     * @type { Angle }
     */
    this.aoa = Angle.convertAngle(aos);
    /**
     * @type { Angle }
     */
    this.direction = Angle.convertAngle(direction);
    /**
     * @type { Vector3D }
     */
    this.locationVector = new Vector3D(0, 0, 0);
    this.speed = speed;
    this.leftTime = livingChance;
    this.weight = weight;
  }
  tick() {
    this.leftTime--;
    const { x: X, y: Z } = this.direction.vector();
    const { x: horizontalSpeed, y: verticalSpeed } = this.aoa.vector();
    this.locationVector.x += (X * horizontalSpeed * this.speed) / FPS;
    this.locationVector.z += (Z * horizontalSpeed * this.speed) / FPS;
    this.locationVector.y += (verticalSpeed * this.speed) / FPS;
    this.aoa.theta = Vector.add(
      this.aoa.vector(),
      new Vector(Vector.ORTHOGONAL, 0, -this.weight / FPS),
    ).theta;
  }
  alive() {
    return 0 < this.leftTime;
  }
}

class StandardBullet extends Bullet {
  constructor(aos, direction) {
    super(aos, direction, { speed: 500, livingChance: 10 * FPS, weight: 1 });
  }
}

class Buckshot extends Bullet {
  constructor(aos, direction) {
    super(aos, direction, { speed: 300, livingChance: 1 * FPS, weight: 1.5 });
  }
}

canvas.addEventListener(`click`, function () {
  if (document.pointerLockElement === canvas) return;
  try {
    canvas.requestPointerLock();
  } catch {
    console.log(`faild to lock`);
  }
});

document.addEventListener(
  `pointerlockchange`,
  function () {
    if (document.pointerLockElement === canvas) {
      console.log(`Pointer locked`);
      document.addEventListener(`mousemove`, onMouseMove, true);
    } else {
      console.log(`Pointer unlocked`);
      document.removeEventListener(`mousemove`, onMouseMove, true);
    }
  },
  false,
);

function onMouseMove(event) {
  if (document.pointerLockElement !== canvas) return;
  const { movementX, movementY } = event;
  horizontalPerspective -= movementX;
  verticalPerspective -= movementY;
  if (verticalPerspective < 0) verticalPerspective = 0;
  if (verticalPerspective > 660) verticalPerspective = 660;
  horizontalPerspective = horizontalPerspective % 3000;
  event.stopPropagation();
  event.preventDefault();
}

let aPressed = false;
let sPressed = false;
let dPressed = false;
let wPressed = false;

document.addEventListener(`keydown`, function ({ code }) {
  if (code == `KeyA`) {
    aPressed = true;
    return;
  }
  if (code == `KeyS`) {
    sPressed = true;
    return;
  }
  if (code == `KeyD`) {
    dPressed = true;
    return;
  }
  if (code == `KeyW`) {
    wPressed = true;
    return;
  }
  if (code == `Space`) {
    click = true;
    return;
  }
});

document.addEventListener(`keyup`, function ({ code }) {
  if (code == `KeyA`) {
    aPressed = false;
    return;
  }
  if (code == `KeyS`) {
    sPressed = false;
    return;
  }
  if (code == `KeyD`) {
    dPressed = false;
    return;
  }
  if (code == `KeyW`) {
    wPressed = false;
    return;
  }
  if (code == `Space`) {
    click = false;
    return;
  }
});

/**
 * @type { Boolean }
 * @default false
 */
let click = false;

document.addEventListener(`mousedown`, function () {
  click = true;
});
document.addEventListener(`mouseup`, function () {
  click = false;
});

const DELAY_BETWEEN_SHOT = 48;
const RELOAD_DELAY = 5 * FPS;
const SHOT_PER_RELOAD = 2;
const BULLET_PER_SHOT = 30;
const SPREADING = (5 * Math.PI) / 180;
const READY_TO_SHOOT = Symbol(`ready`);
const RELOADING = Symbol(`reloading`);
const BETWEEN_SHOT = Symbol(`between shot`);

/**
 * @deprecated
 */
let delayCount = 0;
let progressBetweenShot = 0;
let reloading = false;
let reloadingProgress = 0;
let leftShot = SHOT_PER_RELOAD;

let shootingStatus = READY_TO_SHOOT;

function fireBuckshot({ x, y }) {
  bulletArray.pushX(new Buckshot(currentPitch() + x, currentYaw() + y));
}

function beginReloading() {
  shootingStatus = RELOADING;
  reloadingProgress = 0;
  leftShot = 2;
}

function beginPosing() {
  shootingStatus = BETWEEN_SHOT;
  progressBetweenShot = 0;
}

function totalManageShooting() {
  if (shootingStatus === READY_TO_SHOOT) {
    if (!click) return;
    let spreadings = [];
    for (let i = 0; i < BULLET_PER_SHOT; i++)
      spreadings.push(
        new Vector(
          Vector.POLAR,
          Math.random() * Math.PI * 2,
          Math.random() * SPREADING,
        ),
      );
    spreadings.forEach(fireBuckshot);
    if (--leftShot == 0) beginReloading();
    else beginPosing();
    return;
  }
  if (shootingStatus === RELOADING)
    if (++reloadingProgress == RELOAD_DELAY) shootingStatus = READY_TO_SHOOT;
  if (shootingStatus === BETWEEN_SHOT)
    if (++progressBetweenShot == DELAY_BETWEEN_SHOT)
      shootingStatus = READY_TO_SHOOT;
}

let horizontalPerspective = 0;
let verticalPerspective = 0;

/**
 * @type { ArrayX<Bullet> }
 */
let bulletArray = new ArrayX();
/**
 * @type { ArrayX<Flight> }
 */
let droneArray = new ArrayX();
/**
 * @type { ArrayX<Hit> }
 */
let hitArray = new ArrayX();

function currentYaw() {
  return ((horizontalPerspective * Math.PI * (2 / 3)) / 1000) % (Math.PI * 2);
}

function currentPitch() {
  return ((verticalPerspective * Math.PI * (2 / 3)) / 1100) % (Math.PI * 2);
}

/**
 * @param { Vector3D } position
 * @returns { Vector }
 */
function getRenderedVectorOf(
  position,
  yaw = currentYaw(),
  pitch = currentPitch(),
) {
  const { x, y, z } = position;

  const horizontalVector = new Vector(Vector.ORTHOGONAL, x, z);
  // horizontalVector.theta -= yaw

  // const verticalVector = new Vector(Vector.ORTHOGONAL, horizontalVector.radius, y)
  // verticalVector.theta -= pitch
  // const ANGLE_VECTOR = new Vector(Vector.ORTHOGONAL, horizontalVector.theta, verticalVector.theta)
  // if(!between(ANGLE_VECTOR.y, [-Math.PI / 3, Math.PI / 3], false)) {
  //     ANGLE_VECTOR.x *= Math.abs(ANGLE_VECTOR.y) / (Math.PI / 3)
  //     ANGLE_VECTOR.y = Math.PI / 3 * (ANGLE_VECTOR.y < 0 ? -1 : 1)
  // }

  // const canvasVector = ANGLE_VECTOR.isUsable() ? ANGLE_VECTOR.clone() : new Vector(Vector.POLAR, Math.PI / 3, 0)
  // if(canvasVector.y != (Math.PI / 3) && canvasVector.y != (-Math.PI / 3)) canvasVector.x *= (Math.PI * 3) / Math.sqrt(square(Math.PI / 3) - square(canvasVector.y))
  // canvasVector.y *= 11 / 10

  // return new Vector(Vector.ORTHOGONAL, 500 - (canvasVector.x * 1500 / Math.PI), 500 - (canvasVector.y * 1500 / Math.PI))
  const screenYaw = horizontalVector.theta - yaw;
  const screenPitch = Math.atan2(y, horizontalVector.radius) - pitch;
  return new Vector(
    Vector.ORTHOGONAL,
    500 - (screenYaw * 1500) / Math.PI,
    500 - (screenPitch * 1500) / Math.PI,
  );
}

function drawBullets() {
  ctx.save();
  ctx.fillStyle = `#f00`;
  for (const { locationVector } of bulletArray) {
    if (locationVector.y < 0) continue;
    ctx.beginPath();
    const { x: screenX, y: screenY } = getRenderedVectorOf(locationVector);
    ctx.arc(
      screenX,
      screenY,
      30 / locationVector.norm(),
      0,
      Math.PI * 2,
      false,
    );
    ctx.fill();
  }
  ctx.restore();
}

/**
 * @deprecated
 * @param { Vector3D } position
 * @returns { Vector }
 */
function getRenderedVectorOfWayTo(
  position,
  yaw = currentYaw(),
  pitch = currentPitch(),
) {
  const { x, y, z } = position;

  const horizontalVector = new Vector(Vector.ORTHOGONAL, x, z);
  horizontalVector.theta -= yaw;

  const verticalVector = new Vector(
    Vector.ORTHOGONAL,
    horizontalVector.radius,
    y,
  );
  verticalVector.theta -= pitch;
  const ANGLE_VECTOR = new Vector(
    Vector.ORTHOGONAL,
    horizontalVector.theta,
    verticalVector.theta,
  );
  ANGLE_VECTOR.theta = Math.PI / 3;
  const canvasVector = ANGLE_VECTOR.isUsable()
    ? ANGLE_VECTOR.clone()
    : new Vector(Vector.POLAR, Math.PI / 3, 0);
  if (canvasVector.y != Math.PI / 3 && canvasVector.y != -Math.PI / 3)
    canvasVector.x *=
      (Math.PI * 3) / Math.sqrt(square(Math.PI / 3) - square(canvasVector.y));
  canvasVector.y *= 11 / 10;

  return new Vector(
    Vector.ORTHOGONAL,
    500 - (canvasVector.x * 1500) / Math.PI,
    500 - (canvasVector.y * 1500) / Math.PI,
  );
}

/**
 * @param { Vector3D } vec3d
 */
function drawWayTo(vec3d) {
  const { x, y } = getRenderedVectorOfWayTo(vec3d);
  ctx.save();
  ctx.fillStyle = `#f00`;
  ctx.beginPath();
  ctx.moveTo(500, 500);
  ctx.lineTo(x, y);
  ctx.fill();
  ctx.restore();
}

function drawDrones() {
  ctx.save();
  ctx.fillStyle = `#000`;
  for (const { vec3d } of droneArray) {
    if (vec3d.y < 0) continue;
    const { x: SCREEN_XI, y: SCREEN_YI } = getRenderedVectorOf(
      Vector3D.sub(vec3d, new Vector3D(-0.1, 0, -0.1)),
    );
    const { x: SCREEN_XII, y: SCREEN_YII } = getRenderedVectorOf(
      Vector3D.sub(vec3d, new Vector3D(0.1, 0, -0.1)),
    );
    const { x: SCREEN_XIII, y: SCREEN_YIII } = getRenderedVectorOf(
      Vector3D.sub(vec3d, new Vector3D(0.1, 0, 0.1)),
    );
    const { x: SCREEN_XIV, y: SCREEN_YIV } = getRenderedVectorOf(
      Vector3D.sub(vec3d, new Vector3D(-0.1, 0, 0.1)),
    );
    const { x: SCREEN_XV, y: SCREEN_YV } = getRenderedVectorOf(
      Vector3D.sub(vec3d, new Vector3D(-0.1, 0.1, -0.1)),
    );
    const { x: SCREEN_XVI, y: SCREEN_YVI } = getRenderedVectorOf(
      Vector3D.sub(vec3d, new Vector3D(0.1, 0.1, -0.1)),
    );
    const { x: SCREEN_XVII, y: SCREEN_YVII } = getRenderedVectorOf(
      Vector3D.sub(vec3d, new Vector3D(0.1, 0.1, 0.1)),
    );
    const { x: SCREEN_XVIII, y: SCREEN_YVIII } = getRenderedVectorOf(
      Vector3D.sub(vec3d, new Vector3D(-0.1, 0.1, 0.1)),
    );
    const { x: droneX, y: droneY } = getRenderedVectorOf(vec3d);
    ctx.beginPath();
    ctx.moveTo(SCREEN_XI, SCREEN_YI);
    ctx.lineTo(SCREEN_XII, SCREEN_YII);
    ctx.lineTo(SCREEN_XIII, SCREEN_YIII);
    ctx.lineTo(SCREEN_XIV, SCREEN_YIV);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.lineTo(SCREEN_XVIII, SCREEN_YVIII);
    ctx.lineTo(SCREEN_XVII, SCREEN_YVII);
    ctx.lineTo(SCREEN_XVI, SCREEN_YVI);
    ctx.lineTo(SCREEN_XV, SCREEN_YV);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = `#2d2`;
    ctx.beginPath();
    ctx.arc(droneX, droneY, 20, 0, Math.PI * 2, false);
    ctx.stroke();
  }
  ctx.restore();
}

function drawHits() {
  ctx.save();

  for (const { vec3d, leftTime } of hitArray) {
    if (vec3d.y < 0) continue;
    const { x: SCREEN_X, y: SCREEN_Y } = getRenderedVectorOf(vec3d);
    ctx.fillStyle = `#d00`;
    ctx.beginPath();
    ctx.arc(SCREEN_X, SCREEN_Y, (leftTime * 80) / FPS, 0, Math.PI * 2, false);
    ctx.fill();
    ctx.fillStyle = `#dd0`;
    ctx.beginPath();
    ctx.arc(SCREEN_X, SCREEN_Y, (leftTime * 40) / FPS, 0, Math.PI * 2, false);
    ctx.fill();
  }
  ctx.restore();
}

function drawHorizontalHeadingGuide() {
  ctx.save();
  ctx.translate(500 + (horizontalPerspective % 750), 0);
  ctx.strokeStyle = `#f00`;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(0, 1000);
  ctx.moveTo(750, 0);
  ctx.lineTo(750, 1000);
  ctx.moveTo(-750, 0);
  ctx.lineTo(-750, 1000);
  ctx.stroke();
  ctx.strokeStyle = `#0f0`;
  ctx.beginPath();
  ctx.moveTo(375, 0);
  ctx.lineTo(375, 1000);
  ctx.moveTo(-375, 0);
  ctx.lineTo(-375, 1000);
  ctx.moveTo(1125, 0);
  ctx.lineTo(1125, 1000);
  ctx.moveTo(-1125, 0);
  ctx.lineTo(-1125, 1000);
  ctx.stroke();
  ctx.restore();
}

function drawPlain() {
  ctx.save();
  ctx.fillStyle = `#363`;
  ctx.fillRect(0, 500 + verticalPerspective, 1000, 1000);
  ctx.restore();
}

function drawAim() {
  ctx.save();
  ctx.strokeStyle = `#f00`;
  ctx.translate(500, 500);
  ctx.beginPath();
  ctx.moveTo(-10, 10);
  ctx.lineTo(10, -10);
  ctx.moveTo(10, 10);
  ctx.lineTo(-10, -10);
  ctx.stroke();
  ctx.restore();
}

function drawStaus() {
  ctx.save();
  const PROGRESS =
    shootingStatus === READY_TO_SHOOT
      ? 1
      : shootingStatus === RELOADING
        ? reloadingProgress / RELOAD_DELAY
        : 1 -
          DELAY_BETWEEN_SHOT / RELOAD_DELAY +
          progressBetweenShot / RELOAD_DELAY;
  ctx.translate(500, 500);
  ctx.strokeStyle = `#0f0`;
  ctx.beginPath();
  ctx.moveTo(-80, 0);
  ctx.lineTo(-80 + PROGRESS * 60, 0);
  ctx.moveTo(80, 0);
  ctx.lineTo(80 - PROGRESS * 60, 0);
  ctx.stroke();
  ctx.fillStyle = `#0f0`;
  for (let i = 0; i < leftShot && shootingStatus !== RELOADING; i++) {
    ctx.save();
    ctx.translate(100 + i * 15, 0);
    ctx.beginPath();
    ctx.moveTo(0, -15);
    ctx.lineTo(10, -15);
    ctx.lineTo(10, -5);
    ctx.lineTo(0, -5);
    ctx.closePath();
    ctx.stroke();
    ctx.fillRect(-1, -5, 12, 20);
    ctx.restore();
  }
  ctx.restore();
}

function drawMiniMap() {
  ctx.save();
  ctx.fillStyle = `#fff`;
  ctx.strokeStyle = `#000`;
  ctx.beginPath();
  ctx.arc(110, 890, 100, 0, Math.PI * 2, false);
  ctx.stroke();
  ctx.fill();
  ctx.strokeStyle = `#000`;
  ctx.beginPath();
  ctx.moveTo(110, 990);
  ctx.lineTo(110, 790);
  ctx.moveTo(10, 890);
  ctx.lineTo(210, 890);
  ctx.stroke();

  ctx.save();

  ctx.translate(110, 890);
  ctx.scale(-1, 1);

  ctx.fillStyle = `#aaaa`;
  ctx.beginPath();
  ctx.arc(
    0,
    0,
    100,
    currentYaw() - Math.PI / 6,
    currentYaw() + Math.PI / 6,
    false,
  );
  ctx.fill();
  ctx.save();
  const XI = Math.cos(currentYaw() - Math.PI / 6) * 100;
  const YI = Math.sin(currentYaw() - Math.PI / 6) * 100;
  const XII = Math.cos(currentYaw() + Math.PI / 6) * 100;
  const YII = Math.sin(currentYaw() + Math.PI / 6) * 100;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(XI, YI);
  ctx.lineTo(XII, YII);
  ctx.closePath();
  ctx.fill();

  ctx.restore();

  ctx.fillStyle = `#f00a`;
  for (const currentDrone of droneArray) {
    ctx.save();
    const { x, y: z } = currentDrone.locationVector;
    ctx.strokeStyle = `#f00`;
    ctx.translate(x / 2, z / 2);
    ctx.beginPath();
    ctx.moveTo(-10, -10);
    ctx.lineTo(10, 10);
    ctx.moveTo(10, -10);
    ctx.lineTo(-10, 10);
    ctx.stroke();
    ctx.restore();
  }
  for (const currentBullet of bulletArray) {
    const { x, z, y } = currentBullet.locationVector;
    if (new Vector(Vector.ORTHOGONAL, x, z).radius > 200) continue;
    if (y < 0) continue;
    ctx.save();
    ctx.strokeStyle = `#f00`;
    ctx.translate(x / 2, z / 2);
    ctx.rotate(currentBullet.direction.theta);
    ctx.beginPath();
    ctx.moveTo(-10, 0);
    ctx.lineTo(0, 0);
    ctx.stroke();
    ctx.restore();
  }
  ctx.restore();
  ctx.restore();
}

function draw() {
  ctx.save();
  drawPlain();
  drawDrones();
  drawBullets();
  drawHits();
  drawHorizontalHeadingGuide();
  drawAim();
  drawStaus();
  drawMiniMap();
  ctx.restore();
}

/**
 * @deprecated
 * @returns { Boolean }
 */
function manageShooting() {
  if (delayCount == 0 && click) {
    delayCount = DELAY_BETWEEN_SHOT;
    return true;
  }
  return false;
}

/**
 * @deprecated
 */
function countShootingDelay() {
  if (delayCount != 0) delayCount--;
}

/**
 * @param { Vector  } A
 * @param { Vector } B
 * @param { Number } R
 * @returns { Boolean }
 */
function isSegmentIntersectingCircle(A, B, R) {
  const AB = Vector.sub(B, A);
  const AO = Vector.sub(new Vector(Vector.ORTHOGONAL, 0, 0), A);
  const abDot = Vector.dot(AB, AB);
  if (abDot === 0) return A.radius <= R;
  let t = Vector.dot(AO, AB) / abDot;
  t = Math.max(0, Math.min(1, t));
  const closest = new Vector(Vector.ORTHOGONAL, A.x + t * AB.x, A.y + t * AB.y);

  return closest.radius <= R;
}

function findPoints(rA, rB, d) {
  const xA = (square(rB) - square(rA) - square(d)) / (2 * d);
  const ySquared = square(rA) - square(xA);
  if (ySquared < 0) return null;
  const y = Math.sqrt(ySquared);
  const A = new Vector(Vector.ORTHOGONAL, xA, y);
  const B = new Vector(Vector.ORTHOGONAL, xA + d, y);

  return [A, B];
}

/**
 *
 * @param { Flight } drone
 * @param { Bullet } bullet
 */
function isHitted(
  { vec3d: droneLocation, force: { radius: droneSpeed, theta: droneHeading } },
  {
    weight: bulletWeight,
    locationVector: bulletLocation,
    speed: bulletSpeed,
    aoa: bulletAOA,
    direction: bulletHeading,
  },
) {
  const PREVIOUS_BULLET_AOA = Vector.add(
    bulletAOA.vector(),
    new Vector(Vector.ORTHOGONAL, 0, bulletWeight / FPS),
  ).theta;
  const RELATIVE_BULLET_VECTOR = Vector3D.sub(bulletLocation, droneLocation);
  const VERTICAL_BULLET_FORCE =
    (Math.sin(PREVIOUS_BULLET_AOA) * bulletSpeed) / FPS;
  const HORIZONTAL_BULLET_FORCE =
    (Math.cos(PREVIOUS_BULLET_AOA) * bulletSpeed) / FPS;
  const X_AXIS_BULLET_FORCE =
    Math.cos(bulletHeading.theta) * HORIZONTAL_BULLET_FORCE;
  const Z_AXIS_BULLET_FORCE =
    Math.sin(bulletHeading.theta) * HORIZONTAL_BULLET_FORCE;
  const BULLET_FORCE_VECTOR = new Vector3D(
    X_AXIS_BULLET_FORCE,
    VERTICAL_BULLET_FORCE,
    Z_AXIS_BULLET_FORCE,
  );
  const DRONE_X_AXIS_SPEED = Math.cos(droneHeading) * droneSpeed;
  const DRONE_Z_AXIS_SPEED = Math.sin(droneHeading) * droneSpeed;
  const RELATIVE_BULLET_LOCATION_VECTOR_OF_PREVIOUS_TICK = Vector3D.sub(
    Vector3D.sub(RELATIVE_BULLET_VECTOR, BULLET_FORCE_VECTOR),
    new Vector3D(DRONE_X_AXIS_SPEED, 0, DRONE_Z_AXIS_SPEED),
  );
  if (RELATIVE_BULLET_LOCATION_VECTOR_OF_PREVIOUS_TICK.norm() <= 0.2)
    return true;
  if (RELATIVE_BULLET_VECTOR.norm() <= 0.2) return true;
  const [DOTI, DOTII] = findPoints(
    RELATIVE_BULLET_VECTOR.norm(),
    RELATIVE_BULLET_LOCATION_VECTOR_OF_PREVIOUS_TICK.norm(),
    Vector3D.sub(
      RELATIVE_BULLET_LOCATION_VECTOR_OF_PREVIOUS_TICK,
      RELATIVE_BULLET_VECTOR,
    ).norm(),
  );
  return isSegmentIntersectingCircle(DOTI, DOTII, 0.2);
}

function tick() {
  ctx.clearRect(0, 0, 1000, 1000);
  // if(manageShooting()) bulletArray.pushX(new StandardBullet(new Angle(currentPitch()), currentYaw()))
  // countShootingDelay()
  totalManageShooting();
  for (const currentBullet of bulletArray) currentBullet.tick();
  bulletArray.eliminate(function (currentBullet) {
    return !currentBullet.alive();
  });
  for (const currentDrone of droneArray) currentDrone.tick();
  droneArray.eliminate(function (currentDrone) {
    if (currentDrone.locationVector.radius > 200) return true;
    let hit = false;
    for (const currentBullet of bulletArray)
      if (isHitted(currentDrone, currentBullet)) hit = true;
    if (hit) hitArray.pushX(new Hit(currentDrone));
    return hit;
  });
  for (const currentHit of hitArray) currentHit.tick();
  hitArray.eliminate(function ({ leftTime }) {
    return leftTime < 0;
  });
  horizontalPerspective += (aPressed ? 8 : 0) - (dPressed ? 8 : 0);
  verticalPerspective += (wPressed ? 10 : 0) - (sPressed ? 10 : 0);
  if (verticalPerspective < 0) verticalPerspective = 0;
  if (verticalPerspective > 660) verticalPerspective = 660;
  draw();
}

setInterval(tick, 1000 / FPS);

setInterval(function () {
  // const DIR = (Math.random() * Math.PI * 2)
  const DIR = Math.random() * Math.PI;
  droneArray.pushX(
    new Flight(
      ALTITUDE_OPTION.LOW,
      new Vector(Vector.POLAR, DIR, 199),
      new Vector(Vector.POLAR, DIR - Math.PI, 20 / FPS),
    ),
  );
}, 8000);
