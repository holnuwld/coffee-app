/// <reference types="web-bluetooth" />
import { describe, expect, it, vi } from "vitest";
import {
  FELICITA_DISCOVERY_OPTIONAL_SERVICES,
  FELICITA_RESET_TIMER_COMMAND,
  FELICITA_SCALE_ALT_NAME_PREFIX,
  FELICITA_SCALE_ALT_SERVICE_UUID,
  FELICITA_SCALE_DATA_CHARACTERISTIC_UUID,
  FELICITA_SCALE_DEVICE_NAME_PREFIX,
  FELICITA_SCALE_SERVICE_UUID,
  FELICITA_START_TIMER_COMMAND,
  FELICITA_STOP_TIMER_COMMAND,
  FELICITA_TARE_COMMAND,
  FELICITA_TOGGLE_PRECISION_COMMAND,
  FELICITA_TOGGLE_UNIT_COMMAND,
  FelicitaScaleConnection,
  FlowRateEstimator,
  type IFelicitaDebugEvent,
  type IFelicitaRawNotification,
  decodeFelicitaStatusPacket,
} from "../felicita-scale";
import type {
  BookooConnectionState,
  IBookooScaleReading,
} from "../../interfaces/bookoo-ble.interface";

const buildPacket = (options: {
  sign?: "+" | "-";
  digits?: string;
  unit?: string;
  batteryRaw?: number;
}): DataView => {
  const { sign = "+", digits = "001230", unit = " g", batteryRaw = 144 } = options;
  const bytes = new Uint8Array(18);
  bytes[0] = 0x01;
  bytes[1] = 0x02;
  bytes[2] = sign.charCodeAt(0);
  for (let i = 0; i < 6; i++) bytes[3 + i] = digits.charCodeAt(i);
  bytes[9] = unit.charCodeAt(0);
  bytes[10] = unit.charCodeAt(1);
  bytes[11] = 0x53; // 'S'
  bytes[12] = 0x4f; // 'O'
  bytes[13] = 0x30; // '0'
  bytes[14] = 0x22;
  bytes[15] = batteryRaw;
  bytes[16] = 0x0d;
  bytes[17] = 0x0a;
  return new DataView(bytes.buffer);
};

interface IFakeBleRig {
  bluetooth: Bluetooth;
  emitNotification: (view: DataView) => void;
  emitDisconnect: () => void;
  writeValueWithoutResponse: ReturnType<typeof vi.fn>;
  writeValue: ReturnType<typeof vi.fn>;
  requestDevice: ReturnType<typeof vi.fn>;
  disconnect: ReturnType<typeof vi.fn>;
}

const createFakeBleRig = (writeWithoutResponse = true): IFakeBleRig => {
  const charListeners = new Map<string, Set<EventListener>>();
  const deviceListeners = new Map<string, Set<EventListener>>();

  const writeValueWithoutResponse = vi.fn().mockResolvedValue(undefined);
  const writeValue = vi.fn().mockResolvedValue(undefined);
  const disconnect = vi.fn();

  const characteristic = {
    value: null as DataView | null,
    properties: { writeWithoutResponse, write: true },
    startNotifications: vi.fn().mockResolvedValue(undefined),
    writeValueWithoutResponse,
    writeValue,
    addEventListener: (type: string, listener: EventListener) => {
      if (!charListeners.has(type)) charListeners.set(type, new Set());
      charListeners.get(type)?.add(listener);
    },
    removeEventListener: (type: string, listener: EventListener) => {
      charListeners.get(type)?.delete(listener);
    },
  };

  const service = {
    getCharacteristic: vi.fn(async (uuid: string) => {
      if (uuid !== FELICITA_SCALE_DATA_CHARACTERISTIC_UUID) {
        throw new Error(`Unexpected characteristic: ${uuid}`);
      }
      return characteristic;
    }),
  };

  const server = {
    connect: vi.fn(),
    disconnect,
    getPrimaryService: vi.fn(async (uuid: string) => {
      if (uuid !== FELICITA_SCALE_SERVICE_UUID) {
        throw new Error(`Unexpected service: ${uuid}`);
      }
      return service;
    }),
  };
  server.connect.mockResolvedValue(server);

  const device = {
    name: "FELICITA",
    gatt: server,
    addEventListener: (type: string, listener: EventListener) => {
      if (!deviceListeners.has(type)) deviceListeners.set(type, new Set());
      deviceListeners.get(type)?.add(listener);
    },
    removeEventListener: (type: string, listener: EventListener) => {
      deviceListeners.get(type)?.delete(listener);
    },
  };

  const requestDevice = vi.fn().mockResolvedValue(device);

  return {
    bluetooth: { requestDevice } as unknown as Bluetooth,
    emitNotification: (view: DataView) => {
      characteristic.value = view;
      const event = { target: characteristic } as unknown as Event;
      for (const listener of charListeners.get("characteristicvaluechanged") ?? []) {
        listener(event);
      }
    },
    emitDisconnect: () => {
      const event = new Event("gattserverdisconnected");
      for (const listener of deviceListeners.get("gattserverdisconnected") ?? []) {
        listener(event);
      }
    },
    writeValueWithoutResponse,
    writeValue,
    requestDevice,
    disconnect,
  };
};

describe("decodeFelicitaStatusPacket", () => {
  it("decodes a positive gram weight packet and maps battery percent", () => {
    const packet = buildPacket({ sign: "+", digits: "010150", unit: " g", batteryRaw: 144 });
    expect(decodeFelicitaStatusPacket(packet)).toEqual({
      weightGrams: 101.5,
      unit: "g",
      batteryPercent: 52,
    });
  });

  it("decodes negative weights when removing a server", () => {
    const packet = buildPacket({ sign: "-", digits: "004520", unit: " g", batteryRaw: 158 });
    expect(decodeFelicitaStatusPacket(packet)).toEqual({
      weightGrams: -45.2,
      unit: "g",
      batteryPercent: 100,
    });
  });

  it("converts ounce readings to grams", () => {
    const packet = buildPacket({ sign: "+", digits: "000100", unit: "oz", batteryRaw: 129 });
    expect(decodeFelicitaStatusPacket(packet)).toEqual({
      weightGrams: 28.35,
      unit: "oz",
      batteryPercent: 0,
    });
  });

  it("clamps out-of-range battery bytes to 0..100", () => {
    expect(decodeFelicitaStatusPacket(buildPacket({ batteryRaw: 100 }))?.batteryPercent).toBe(0);
    expect(decodeFelicitaStatusPacket(buildPacket({ batteryRaw: 200 }))?.batteryPercent).toBe(100);
  });

  it("returns null for short, wrong-header, bad-sign, or non-digit packets", () => {
    expect(decodeFelicitaStatusPacket(new DataView(new Uint8Array(10).buffer))).toBeNull();

    const badHeader = buildPacket({});
    badHeader.setUint8(0, 0x09);
    expect(decodeFelicitaStatusPacket(badHeader)).toBeNull();

    const badSign = buildPacket({});
    badSign.setUint8(2, 0x3f);
    expect(decodeFelicitaStatusPacket(badSign)).toBeNull();

    const badDigit = buildPacket({ digits: "0012A0" });
    expect(decodeFelicitaStatusPacket(badDigit)).toBeNull();
  });
});

describe("FlowRateEstimator", () => {
  it("computes smoothed g/s from weight changes over time and resets cleanly", () => {
    const estimator = new FlowRateEstimator(1500);
    expect(estimator.push(0, 0)).toBe(0);
    expect(estimator.push(20, 0.1)).toBe(0); // below 50ms minimum delta
    expect(estimator.push(200, 1.0)).toBe(5);
    expect(estimator.push(400, 2.0)).toBe(5);
    expect(estimator.push(1000, 5.0)).toBe(5);

    estimator.reset();
    expect(estimator.push(1100, 5.0)).toBe(0);
  });

  it("damps a single noisy packet spike smoothly across the 1.5s regression window", () => {
    const estimator = new FlowRateEstimator(1500);
    let lastRate = 0;
    for (let t = 0; t <= 1200; t += 100) {
      lastRate = estimator.push(t, (t / 1000) * 5.0);
    }
    expect(lastRate).toBe(5);

    // One transient +1.5g wobble should move smoothed flow rate gently, not spike wildly
    const spikedRate = estimator.push(1300, 6.5 + 1.5);
    expect(spikedRate).toBeGreaterThan(5);
    expect(spikedRate).toBeLessThan(6.5);
  });

  it("returns quickly toward 0 g/s once pouring stops", () => {
    const estimator = new FlowRateEstimator(1500);
    for (let t = 0; t <= 1500; t += 100) {
      estimator.push(t, (t / 1000) * 5.0);
    }
    // Weight stays flat at 7.5g after pouring stops
    estimator.push(1600, 7.5);
    estimator.push(1700, 7.5);
    estimator.push(1800, 7.5);
    const firstZeroDecay = estimator.push(1900, 7.5);
    const secondZeroDecay = estimator.push(2000, 7.5);
    const thirdZeroDecay = estimator.push(2100, 7.5);
    expect(firstZeroDecay).toBeLessThan(2.5);
    expect(secondZeroDecay).toBeLessThan(firstZeroDecay);
    expect(thirdZeroDecay).toBeLessThan(0.5);
  });

  it("resets history on sudden tare drops so immediate pouring reports positive flow", () => {
    const estimator = new FlowRateEstimator(1500);
    expect(estimator.push(0, 15.2)).toBe(0);
    expect(estimator.push(200, 15.2)).toBe(0);
    // Sudden tare drop resets sliding window instead of computing negative flow
    expect(estimator.push(400, 0.0)).toBe(0);
    // Next pouring sample 200ms later computes positive flow (2.0g / 0.2s = 10 g/s)
    expect(estimator.push(600, 2.0)).toBe(10);
  });

  it("resets history on dripper lift and place-back spikes", () => {
    const estimator = new FlowRateEstimator(1500);
    expect(estimator.push(0, 0.0)).toBe(0);
    expect(estimator.push(200, 0.0)).toBe(0);
    // Lifting dripper drops weight sharply
    expect(estimator.push(400, -120.0)).toBe(0);
    // Placing dripper back jumps sharply (> 15g and > 30 g/s)
    expect(estimator.push(700, 0.0)).toBe(0);
    expect(estimator.push(900, 0.0)).toBe(0);
  });
});

describe("FelicitaScaleConnection", () => {
  it("connects with FFE0/FELICITA filters, streams readings with flow rate, and handles commands", async () => {
    let nowMs = 1000;
    const rig = createFakeBleRig(true);
    const connection = new FelicitaScaleConnection(rig.bluetooth, () => nowMs);

    const states: BookooConnectionState[] = [];
    const readings: IBookooScaleReading[] = [];
    connection.onStateChange((state) => states.push(state));
    connection.onReading((reading) => readings.push(reading));

    await connection.connect();

    expect(rig.requestDevice).toHaveBeenCalledWith({
      filters: [
        { namePrefix: FELICITA_SCALE_DEVICE_NAME_PREFIX },
        { namePrefix: FELICITA_SCALE_ALT_NAME_PREFIX },
      ],
      optionalServices: [FELICITA_SCALE_SERVICE_UUID, FELICITA_SCALE_ALT_SERVICE_UUID],
    });
    expect(states).toEqual(["connecting", "connected"]);

    await connection.startTimer();
    rig.emitNotification(buildPacket({ digits: "000000", batteryRaw: 158 }));
    nowMs = 1500;
    rig.emitNotification(buildPacket({ digits: "000250", batteryRaw: 158 }));

    expect(readings).toHaveLength(2);
    expect(readings[0]).toEqual({
      timeMs: 0,
      weightGrams: 0,
      flowRateGramsPerSecond: 0,
      batteryPercent: 100,
    });
    expect(readings[1]).toEqual({
      timeMs: 500,
      weightGrams: 2.5,
      flowRateGramsPerSecond: 5,
      batteryPercent: 100,
    });

    await connection.tare();
    await connection.stopTimer();
    await connection.resetTimer();
    await connection.togglePrecision();
    await connection.toggleUnit();

    expect(rig.writeValueWithoutResponse.mock.calls.map((c) => c[0])).toEqual([
      FELICITA_START_TIMER_COMMAND,
      FELICITA_TARE_COMMAND,
      FELICITA_STOP_TIMER_COMMAND,
      FELICITA_RESET_TIMER_COMMAND,
      FELICITA_TOGGLE_PRECISION_COMMAND,
      FELICITA_TOGGLE_UNIT_COMMAND,
    ]);

    rig.emitDisconnect();
    expect(connection.getState()).toBe("disconnected");
  });

  it("falls back to writeValue when writeWithoutResponse is unsupported", async () => {
    const rig = createFakeBleRig(false);
    const connection = new FelicitaScaleConnection(rig.bluetooth);

    await connection.connect();
    await connection.tare();

    expect(rig.writeValueWithoutResponse).not.toHaveBeenCalled();
    expect(rig.writeValue).toHaveBeenCalledWith(FELICITA_TARE_COMMAND);
    connection.disconnect();
  });

  it("emits onRawNotification for both valid and malformed packets with device metadata", async () => {
    const rig = createFakeBleRig(true);
    const connection = new FelicitaScaleConnection(rig.bluetooth);
    const rawEvents: IFelicitaRawNotification[] = [];
    const readings: IBookooScaleReading[] = [];

    connection.onRawNotification((info) => rawEvents.push(info));
    connection.onReading((reading) => readings.push(reading));

    await connection.connect();
    expect(connection.getDeviceName()).toBe("FELICITA");

    rig.emitNotification(buildPacket({ digits: "001230", batteryRaw: 144 }));
    const malformed = new DataView(Uint8Array.of(0xab, 0xcd, 0x41).buffer);
    rig.emitNotification(malformed);

    expect(readings).toHaveLength(1);
    expect(rawEvents).toHaveLength(2);
    expect(rawEvents[0]).toMatchObject({
      deviceName: "FELICITA",
      byteLength: 18,
      decoded: true,
    });
    expect(rawEvents[0].hex.startsWith("01 02 2B")).toBe(true);
    expect(rawEvents[0].ascii).toContain("001230");

    expect(rawEvents[1]).toEqual({
      deviceName: "FELICITA",
      hex: "AB CD 41",
      ascii: "..A",
      byteLength: 3,
      decoded: false,
    });

    connection.disconnect();
    expect(connection.getDeviceName()).toBe("");
  });

  it("supports acceptAllDevices scan mode and emits step-by-step debug events", async () => {
    const rig = createFakeBleRig(true);
    const connection = new FelicitaScaleConnection(rig.bluetooth);
    const debugEvents: IFelicitaDebugEvent[] = [];

    connection.onDebugEvent((event) => debugEvents.push(event));

    await connection.connect({ acceptAllDevices: true });

    expect(rig.requestDevice).toHaveBeenCalledWith({
      acceptAllDevices: true,
      optionalServices: FELICITA_DISCOVERY_OPTIONAL_SERVICES,
    });
    expect(debugEvents.map((e) => e.stage)).toEqual([
      "requestDevice",
      "selected: FELICITA",
      "gatt connected",
      "notifications active (0xFFE1)",
    ]);

    connection.disconnect();
  });

  it("autoReconnects silently to a remembered FELICITA device and ignores non-Felicita devices", async () => {
    const rig = createFakeBleRig(true);
    const felicitaDevice = await (rig.requestDevice as () => Promise<BluetoothDevice>)();
    const otherDevice = { name: "elite", gatt: { connect: vi.fn() } } as unknown as BluetoothDevice;
    const bluetooth = {
      requestDevice: rig.requestDevice,
      getDevices: vi.fn().mockResolvedValue([otherDevice, felicitaDevice]),
    } as unknown as Bluetooth;

    const connection = new FelicitaScaleConnection(bluetooth);
    const ok = await connection.autoReconnect();

    expect(ok).toBe(true);
    expect(connection.getState()).toBe("connected");
    expect(connection.getDeviceName()).toBe("FELICITA");
    connection.disconnect();
  });

  it("returns false cleanly when getDevices is unavailable or no Felicita device is reachable", async () => {
    const rig = createFakeBleRig(true);
    const noGetDevices = new FelicitaScaleConnection(rig.bluetooth);
    expect(await noGetDevices.autoReconnect()).toBe(false);
    expect(noGetDevices.getState()).toBe("disconnected");

    const emptyBluetooth = {
      requestDevice: rig.requestDevice,
      getDevices: vi.fn().mockResolvedValue([{ name: "elite" }]),
    } as unknown as Bluetooth;
    const emptyConn = new FelicitaScaleConnection(emptyBluetooth);
    expect(await emptyConn.autoReconnect()).toBe(false);
    expect(emptyConn.getState()).toBe("disconnected");

    const offlineDevice = {
      name: "FELICITA",
      gatt: { connect: vi.fn().mockRejectedValue(new Error("offline")), disconnect: vi.fn() },
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    } as unknown as BluetoothDevice;
    const offlineBluetooth = {
      requestDevice: rig.requestDevice,
      getDevices: vi.fn().mockResolvedValue([offlineDevice]),
    } as unknown as Bluetooth;
    const offlineConn = new FelicitaScaleConnection(offlineBluetooth);
    expect(await offlineConn.autoReconnect()).toBe(false);
    expect(offlineConn.getState()).toBe("disconnected");
  });
});
