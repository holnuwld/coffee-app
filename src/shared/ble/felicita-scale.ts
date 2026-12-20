/// <reference types="web-bluetooth" />
import type {
  BookooConnectionState,
  IBookooScaleReading,
} from "../interfaces/bookoo-ble.interface";

export const FELICITA_SCALE_DEVICE_NAME_PREFIX = "FELICITA";
export const FELICITA_SCALE_ALT_NAME_PREFIX = "Felicita";
export const FELICITA_SCALE_SERVICE_UUID = "0000ffe0-0000-1000-8000-00805f9b34fb";
export const FELICITA_SCALE_ALT_SERVICE_UUID = "0000fee0-0000-1000-8000-00805f9b34fb";
export const FELICITA_SCALE_DATA_CHARACTERISTIC_UUID = "0000ffe1-0000-1000-8000-00805f9b34fb";
export const FELICITA_DISCOVERY_OPTIONAL_SERVICES = [
  FELICITA_SCALE_SERVICE_UUID,
  FELICITA_SCALE_ALT_SERVICE_UUID,
  "0000fff0-0000-1000-8000-00805f9b34fb",
  "0000ffe5-0000-1000-8000-00805f9b34fb",
  "0000180f-0000-1000-8000-00805f9b34fb",
  "0000180a-0000-1000-8000-00805f9b34fb",
];

export interface IFelicitaConnectOptions {
  acceptAllDevices?: boolean;
}

export interface IFelicitaDebugEvent {
  stage: string;
  services?: string[];
}

/** Standard single-byte ASCII commands accepted by the Felicita Arc BLE serial characteristic. */
export const FELICITA_TARE_COMMAND = Uint8Array.of(0x54); // 'T'
export const FELICITA_START_TIMER_COMMAND = Uint8Array.of(0x52); // 'R'
export const FELICITA_STOP_TIMER_COMMAND = Uint8Array.of(0x53); // 'S'
export const FELICITA_RESET_TIMER_COMMAND = Uint8Array.of(0x43); // 'C'
export const FELICITA_TOGGLE_TIMER_COMMAND = Uint8Array.of(0x42); // 'B'
export const FELICITA_TOGGLE_PRECISION_COMMAND = Uint8Array.of(0x44); // 'D'
export const FELICITA_TOGGLE_UNIT_COMMAND = Uint8Array.of(0x55); // 'U'

const PACKET_LENGTH = 18;
const HEADER_BYTE_0 = 0x01;
const HEADER_BYTE_1 = 0x02;
const POSITIVE_SIGN_BYTE = 0x2b; // '+'
const NEGATIVE_SIGN_BYTE = 0x2d; // '-'
const ASCII_ZERO = 0x30;
const ASCII_NINE = 0x39;
const MIN_BATTERY_RAW = 129;
const MAX_BATTERY_RAW = 158;
const GRAMS_PER_OUNCE = 28.349523125;

const FLOW_WINDOW_MS = 1500;
const MIN_FLOW_DT_MS = 50;
const FLOW_EMA_ALPHA = 0.35;
const FLOW_STOP_WINDOW_MS = 400;
const FLOW_STOP_MIN_SPAN_MS = 350;
const FLOW_STOP_DELTA_G = 0.15;
const FLOW_STOP_DECAY_ALPHA = 0.65;
const FLOW_ZERO_SNAP_GPS = 0.15;

const unitDecoder = new TextDecoder();

export type FelicitaScaleUnit = "g" | "oz" | "unknown";

export interface IFelicitaScalePacket {
  /** Signed weight converted to grams (0.01g resolution when the scale is in gram mode). */
  weightGrams: number;
  /** Raw unit reported by the scale. */
  unit: FelicitaScaleUnit;
  /** Estimated battery percentage, clamped to 0–100. */
  batteryPercent: number;
}

export interface IFelicitaRawNotification {
  deviceName: string;
  hex: string;
  ascii: string;
  byteLength: number;
  decoded: boolean;
}

const formatBytesHex = (data: DataView): string => {
  const parts: string[] = [];
  for (let i = 0; i < data.byteLength; i++) {
    parts.push(data.getUint8(i).toString(16).toUpperCase().padStart(2, "0"));
  }
  return parts.join(" ");
};

const formatBytesAscii = (data: DataView): string => {
  let text = "";
  for (let i = 0; i < data.byteLength; i++) {
    const byte = data.getUint8(i);
    text += byte >= 0x20 && byte <= 0x7e ? String.fromCharCode(byte) : ".";
  }
  return text;
};

const clamp = (value: number, min: number, max: number): number =>
  Math.min(Math.max(value, min), max);

const round2 = (value: number): number => Math.round(value * 100) / 100;

const parseUnit = (rawUnit: string): FelicitaScaleUnit => {
  const normalized = rawUnit.trim().toLowerCase();
  if (normalized === "g") return "g";
  if (normalized === "oz") return "oz";
  return "unknown";
};

/**
 * Decodes an 18-byte Felicita Arc BLE status notification from characteristic `0xFFE1`.
 *
 * Frame layout:
 * - `[0..1]` header (`0x01 0x02`)
 * - `[2]` sign byte (`'+'` / `'-'`)
 * - `[3..8]` six ASCII digit bytes representing value × 100
 * - `[9..10]` unit text (`" g"` or `"oz"`)
 * - `[15]` raw battery byte (`129..158` mapped linearly to `0..100%`)
 * - `[16..17]` CRLF terminator (`0x0D 0x0A`)
 */
export const decodeFelicitaStatusPacket = (data: DataView): IFelicitaScalePacket | null => {
  if (data.byteLength < PACKET_LENGTH) return null;
  if (data.getUint8(0) !== HEADER_BYTE_0 || data.getUint8(1) !== HEADER_BYTE_1) return null;

  const signByte = data.getUint8(2);
  if (signByte !== POSITIVE_SIGN_BYTE && signByte !== NEGATIVE_SIGN_BYTE) return null;

  let rawDigits = 0;
  for (let i = 3; i <= 8; i++) {
    const byte = data.getUint8(i);
    if (byte < ASCII_ZERO || byte > ASCII_NINE) return null;
    rawDigits = rawDigits * 10 + (byte - ASCII_ZERO);
  }

  const unitBytes = new Uint8Array(data.buffer, data.byteOffset + 9, 2);
  const unit = parseUnit(unitDecoder.decode(unitBytes));
  const rawValue = rawDigits / 100;
  const signedValue = signByte === NEGATIVE_SIGN_BYTE ? -rawValue : rawValue;
  const weightGrams = round2(unit === "oz" ? signedValue * GRAMS_PER_OUNCE : signedValue);

  const batteryRaw = data.getUint8(15);
  const batteryPercent = clamp(
    Math.round(((batteryRaw - MIN_BATTERY_RAW) / (MAX_BATTERY_RAW - MIN_BATTERY_RAW)) * 100),
    0,
    100,
  );

  return { weightGrams, unit, batteryPercent };
};

interface IWeightSample {
  timestampMs: number;
  weightGrams: number;
}

/**
 * Estimates smoothed flow rate (g/s) using ordinary least-squares linear regression
 * over a 1.5s sliding window plus EMA smoothing, because the Felicita Arc notification
 * frame only reports weight, unit, and battery (not onboard flow rate).
 */
export class FlowRateEstimator {
  private readonly samples: IWeightSample[] = [];
  private readonly windowMs: number;
  private readonly emaAlpha: number;
  private smoothedRate: number | null = null;

  constructor(windowMs = FLOW_WINDOW_MS, emaAlpha = FLOW_EMA_ALPHA) {
    this.windowMs = windowMs;
    this.emaAlpha = emaAlpha;
  }

  reset(): void {
    this.samples.length = 0;
    this.smoothedRate = null;
  }

  push(timestampMs: number, weightGrams: number): number {
    if (this.samples.length > 0) {
      const lastPrev = this.samples[this.samples.length - 1];
      const dtStepMs = timestampMs - lastPrev.timestampMs;
      const stepDelta = weightGrams - lastPrev.weightGrams;
      const stepRateGps = (stepDelta / Math.max(1, dtStepMs)) * 1000;
      // Clear history on discontinuous jumps (tare, dripper lift/place-back, hard impact, or stale gap).
      if (
        dtStepMs < 0 ||
        dtStepMs > this.windowMs * 2 ||
        stepDelta <= -2.0 ||
        (stepDelta >= 15.0 && stepRateGps > 30)
      ) {
        this.samples.length = 0;
        this.smoothedRate = null;
      }
    }

    this.samples.push({ timestampMs, weightGrams });

    const cutoff = timestampMs - this.windowMs;
    while (this.samples.length > 2 && this.samples[0].timestampMs < cutoff) {
      this.samples.shift();
    }

    if (this.samples.length < 2) return 0;

    const first = this.samples[0];
    const last = this.samples[this.samples.length - 1];
    const dtMs = last.timestampMs - first.timestampMs;
    if (dtMs < MIN_FLOW_DT_MS) return 0;

    // Quick zero-return when pouring stops instead of waiting out the full 1.5s regression window.
    const stopCutoff = timestampMs - FLOW_STOP_WINDOW_MS;
    const recentFirst = this.samples.find((sample) => sample.timestampMs >= stopCutoff);
    if (
      recentFirst &&
      timestampMs - recentFirst.timestampMs >= FLOW_STOP_MIN_SPAN_MS &&
      Math.abs(last.weightGrams - recentFirst.weightGrams) < FLOW_STOP_DELTA_G
    ) {
      this.smoothedRate =
        this.smoothedRate === null ? 0 : this.smoothedRate * (1 - FLOW_STOP_DECAY_ALPHA);
      if (Math.abs(this.smoothedRate) < FLOW_ZERO_SNAP_GPS) {
        this.smoothedRate = 0;
      }
      return round2(this.smoothedRate);
    }

    // Ordinary least-squares slope across all samples in the window suppresses single-packet spikes.
    const n = this.samples.length;
    const t0 = first.timestampMs;
    let sumT = 0;
    let sumW = 0;
    for (let i = 0; i < n; i++) {
      sumT += (this.samples[i].timestampMs - t0) / 1000;
      sumW += this.samples[i].weightGrams;
    }
    const meanT = sumT / n;
    const meanW = sumW / n;
    let num = 0;
    let den = 0;
    for (let i = 0; i < n; i++) {
      const dt = (this.samples[i].timestampMs - t0) / 1000 - meanT;
      num += dt * (this.samples[i].weightGrams - meanW);
      den += dt * dt;
    }
    const rawRate = den > 0 ? num / den : 0;

    this.smoothedRate =
      this.smoothedRate === null
        ? rawRate
        : this.emaAlpha * rawRate + (1 - this.emaAlpha) * this.smoothedRate;
    return round2(this.smoothedRate);
  }
}

/**
 * Web Bluetooth connection wrapper for the Felicita Arc coffee scale.
 * Adapts Felicita's `0xFFE0` / `0xFFE1` serial stream to the same `IBookooScaleReading`
 * telemetry shape consumed by `telemetry.store.ts` and the Timer screen.
 */
export class FelicitaScaleConnection {
  private readonly bluetooth: Bluetooth;
  private readonly now: () => number;
  private readonly flowEstimator = new FlowRateEstimator();
  private device: BluetoothDevice | null = null;
  private deviceName = "";
  private dataCharacteristic: BluetoothRemoteGATTCharacteristic | null = null;
  private state: BookooConnectionState = "disconnected";
  private timerStartMs: number | null = null;
  private elapsedOffsetMs = 0;
  private readonly readingListeners = new Set<(reading: IBookooScaleReading) => void>();
  private readonly rawNotificationListeners = new Set<(info: IFelicitaRawNotification) => void>();
  private readonly debugListeners = new Set<(event: IFelicitaDebugEvent) => void>();
  private readonly stateListeners = new Set<(state: BookooConnectionState) => void>();

  constructor(bluetooth?: Bluetooth, now: () => number = () => Date.now()) {
    this.bluetooth = bluetooth ?? navigator.bluetooth;
    this.now = now;
  }

  getState(): BookooConnectionState {
    return this.state;
  }

  getDeviceName(): string {
    return this.deviceName;
  }

  onReading(listener: (reading: IBookooScaleReading) => void): () => void {
    this.readingListeners.add(listener);
    return () => this.readingListeners.delete(listener);
  }

  onRawNotification(listener: (info: IFelicitaRawNotification) => void): () => void {
    this.rawNotificationListeners.add(listener);
    return () => this.rawNotificationListeners.delete(listener);
  }

  onDebugEvent(listener: (event: IFelicitaDebugEvent) => void): () => void {
    this.debugListeners.add(listener);
    return () => this.debugListeners.delete(listener);
  }

  onStateChange(listener: (state: BookooConnectionState) => void): () => void {
    this.stateListeners.add(listener);
    return () => this.stateListeners.delete(listener);
  }

  async connect(options?: IFelicitaConnectOptions): Promise<void> {
    if (this.state !== "disconnected") {
      throw new Error("Felicita Arc is already connecting or connected");
    }
    this.setState("connecting");
    try {
      this.emitDebug({ stage: "requestDevice" });
      const device = options?.acceptAllDevices
        ? await this.bluetooth.requestDevice({
            acceptAllDevices: true,
            optionalServices: FELICITA_DISCOVERY_OPTIONAL_SERVICES,
          })
        : await this.bluetooth.requestDevice({
            filters: [
              { namePrefix: FELICITA_SCALE_DEVICE_NAME_PREFIX },
              { namePrefix: FELICITA_SCALE_ALT_NAME_PREFIX },
            ],
            optionalServices: [FELICITA_SCALE_SERVICE_UUID, FELICITA_SCALE_ALT_SERVICE_UUID],
          });
      await this.attachDevice(device, false);
    } catch (error) {
      this.teardown();
      throw error;
    }
  }

  /**
   * Silently reconnects to a previously paired Felicita Arc returned by
   * `navigator.bluetooth.getDevices()` (requires Chrome's persistent Web Bluetooth
   * permissions flag on Android). Never throws; returns `true` when connected.
   */
  async autoReconnect(): Promise<boolean> {
    if (this.state !== "disconnected") return false;
    if (typeof this.bluetooth.getDevices !== "function") return false;

    try {
      const devices = await this.bluetooth.getDevices();
      const match = devices.find(
        (d) => typeof d.name === "string" && d.name.toLowerCase().startsWith("felicita"),
      );
      if (!match) return false;

      this.setState("connecting");
      this.emitDebug({ stage: `autoReconnect: ${match.name ?? "(unnamed)"}` });
      await this.attachDevice(match, true);
      return true;
    } catch {
      this.teardown();
      this.emitDebug({ stage: "autoReconnect unavailable" });
      return false;
    }
  }

  private async attachDevice(device: BluetoothDevice, useWatchFallback: boolean): Promise<void> {
    device.addEventListener("gattserverdisconnected", this.handleGattDisconnected);
    this.device = device;
    this.deviceName = device.name ?? "(unnamed)";
    this.emitDebug({ stage: `selected: ${this.deviceName}` });

    let server: BluetoothRemoteGATTServer | undefined;
    try {
      server = await device.gatt?.connect();
    } catch (error) {
      if (!useWatchFallback || typeof device.watchAdvertisements !== "function") {
        throw error;
      }
      await this.waitForAdvertisement(device, 2500);
      server = await device.gatt?.connect();
    }
    if (!server) throw new Error("Felicita Arc GATT server is unavailable");
    this.emitDebug({ stage: "gatt connected" });

    if (typeof server.getPrimaryServices === "function") {
      try {
        const services = await server.getPrimaryServices();
        this.emitDebug({
          stage: "services discovered",
          services: services.map((service) => service.uuid),
        });
      } catch {
        // Best-effort service enumeration for diagnostics only.
      }
    }

    const service = await server.getPrimaryService(FELICITA_SCALE_SERVICE_UUID);
    this.dataCharacteristic = await service.getCharacteristic(
      FELICITA_SCALE_DATA_CHARACTERISTIC_UUID,
    );

    this.dataCharacteristic.addEventListener(
      "characteristicvaluechanged",
      this.handleScaleNotification,
    );
    await this.dataCharacteristic.startNotifications();
    this.emitDebug({ stage: "notifications active (0xFFE1)" });

    this.flowEstimator.reset();
    this.timerStartMs = null;
    this.elapsedOffsetMs = 0;
    this.setState("connected");
  }

  private waitForAdvertisement(device: BluetoothDevice, timeoutMs: number): Promise<void> {
    return new Promise((resolve, reject) => {
      const controller = new AbortController();
      const timer = setTimeout(() => {
        device.removeEventListener("advertisementreceived", onAdv);
        controller.abort();
        reject(new Error("Felicita Arc advertisement timed out"));
      }, timeoutMs);

      const onAdv = (): void => {
        clearTimeout(timer);
        device.removeEventListener("advertisementreceived", onAdv);
        controller.abort();
        resolve();
      };

      device.addEventListener("advertisementreceived", onAdv);
      device.watchAdvertisements({ signal: controller.signal }).catch((err) => {
        clearTimeout(timer);
        device.removeEventListener("advertisementreceived", onAdv);
        reject(err);
      });
    });
  }

  disconnect(): void {
    this.teardown();
  }

  async tare(): Promise<void> {
    await this.sendCommand(FELICITA_TARE_COMMAND);
    this.flowEstimator.reset();
  }

  async startTimer(): Promise<void> {
    await this.sendCommand(FELICITA_START_TIMER_COMMAND);
    if (this.timerStartMs === null) {
      this.timerStartMs = this.now();
    }
  }

  async stopTimer(): Promise<void> {
    await this.sendCommand(FELICITA_STOP_TIMER_COMMAND);
    if (this.timerStartMs !== null) {
      this.elapsedOffsetMs += this.now() - this.timerStartMs;
      this.timerStartMs = null;
    }
  }

  async resetTimer(): Promise<void> {
    await this.sendCommand(FELICITA_RESET_TIMER_COMMAND);
    this.timerStartMs = null;
    this.elapsedOffsetMs = 0;
  }

  async togglePrecision(): Promise<void> {
    await this.sendCommand(FELICITA_TOGGLE_PRECISION_COMMAND);
  }

  async toggleUnit(): Promise<void> {
    await this.sendCommand(FELICITA_TOGGLE_UNIT_COMMAND);
  }

  private getElapsedMs(nowMs: number): number {
    if (this.timerStartMs === null) return this.elapsedOffsetMs;
    return this.elapsedOffsetMs + Math.max(0, nowMs - this.timerStartMs);
  }

  private async sendCommand(command: Uint8Array<ArrayBuffer>): Promise<void> {
    const characteristic = this.dataCharacteristic;
    if (!characteristic) throw new Error("Felicita Arc is not connected");

    if (characteristic.properties?.writeWithoutResponse) {
      await characteristic.writeValueWithoutResponse(command);
    } else {
      await characteristic.writeValue(command);
    }
  }

  private readonly handleScaleNotification = (event: Event): void => {
    const characteristic = event.target as BluetoothRemoteGATTCharacteristic;
    const data = characteristic.value;
    if (!data) return;

    const packet = decodeFelicitaStatusPacket(data);
    if (this.rawNotificationListeners.size > 0) {
      const info: IFelicitaRawNotification = {
        deviceName: this.deviceName,
        hex: formatBytesHex(data),
        ascii: formatBytesAscii(data),
        byteLength: data.byteLength,
        decoded: packet !== null,
      };
      for (const listener of this.rawNotificationListeners) listener(info);
    }
    if (!packet) return;

    const nowMs = this.now();
    const reading: IBookooScaleReading = {
      timeMs: this.getElapsedMs(nowMs),
      weightGrams: packet.weightGrams,
      flowRateGramsPerSecond: this.flowEstimator.push(nowMs, packet.weightGrams),
      batteryPercent: packet.batteryPercent,
    };

    for (const listener of this.readingListeners) listener(reading);
  };

  private readonly handleGattDisconnected = (): void => {
    this.teardown();
  };

  private teardown(): void {
    this.dataCharacteristic?.removeEventListener(
      "characteristicvaluechanged",
      this.handleScaleNotification,
    );
    this.device?.removeEventListener("gattserverdisconnected", this.handleGattDisconnected);
    this.device?.gatt?.disconnect();
    this.device = null;
    this.deviceName = "";
    this.dataCharacteristic = null;
    this.flowEstimator.reset();
    this.timerStartMs = null;
    this.elapsedOffsetMs = 0;
    this.setState("disconnected");
  }

  private setState(state: BookooConnectionState): void {
    this.state = state;
    for (const listener of this.stateListeners) listener(state);
  }

  private emitDebug(event: IFelicitaDebugEvent): void {
    for (const listener of this.debugListeners) listener(event);
  }
}
