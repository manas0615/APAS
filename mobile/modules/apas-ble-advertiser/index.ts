import ApasBleAdvertiserModule from './src/ApasBleAdvertiserModule';

export function startAdvertising(uuid: string, payload: string): Promise<string> {
  return ApasBleAdvertiserModule.startAdvertising(uuid, payload);
}

export function stopAdvertising(): Promise<string> {
  return ApasBleAdvertiserModule.stopAdvertising();
}
