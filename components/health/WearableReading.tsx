"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";

type Sensor = {
  startNotifications(): Promise<void>;
  addEventListener(type: string, listener: (event: Event) => void): void;
  removeEventListener(type: string, listener: (event: Event) => void): void;
};

type Bluetooth = {
  requestDevice(options: {filters: {services: string[]}[]}): Promise<{
    gatt?: {
      connect(): Promise<{
        getPrimaryService(name: string): Promise<{getCharacteristic(name: string): Promise<Sensor>}>;
      }>;
      disconnect(): void;
    };
  }>;
};

function readPulse(sensor: Sensor) {
  return new Promise<number>((resolve, reject) => {
    function finish() {
      clearTimeout(timeout);
      sensor.removeEventListener("characteristicvaluechanged", receive);
    }
    function receive(event: Event) {
      const data = (event.target as EventTarget & { value?: DataView }).value;
      if (!data || data.byteLength < 2) return;
      const wide = data.getUint8(0) & 1;
      if (wide && data.byteLength < 3) return;
      finish();
      resolve(wide ? data.getUint16(1, true) : data.getUint8(1));
    }
    const timeout = setTimeout(() => {
      finish();
      reject(new Error("No reading received"));
    }, 15000);
    sensor.addEventListener("characteristicvaluechanged", receive);
    sensor.startNotifications().catch(error => {
      finish();
      reject(error);
    });
  });
}

export function WearableReading({ onRead }: { onRead: (bpm: number) => void }) {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  async function connect() {
    const bluetooth = (navigator as Navigator & {bluetooth?: Bluetooth}).bluetooth;
    if (!bluetooth) {
      setMessage("This browser does not support Bluetooth readings. You can enter a reading manually.");
      return;
    }
    setBusy(true);
    setMessage("");
    try {
      const device = await bluetooth.requestDevice({filters: [{services: ["heart_rate"]}]});
      if (!device.gatt) throw new Error("No device connection");
      try {
        const server = await device.gatt.connect();
        const service = await server.getPrimaryService("heart_rate");
        const pulse = await readPulse(await service.getCharacteristic("heart_rate_measurement"));
        onRead(pulse);
        setMessage("Reading ready. Review it in Daily log and select Save entry.");
      } finally {
        device.gatt.disconnect();
      }
    } catch (error) {
      if (!(error instanceof DOMException && error.name === "NotFoundError")) {
        setMessage("Could not read the device. Check its Bluetooth broadcasting setting and try again.");
      }
    } finally {
      setBusy(false);
    }
  }

  return <div className="mb-4">
    <Button variant="secondary" isLoading={busy} onClick={connect}>Read heart rate via Bluetooth</Button>
    <p className="text-sm mt-2" role="status">{message}</p>
  </div>;
}
