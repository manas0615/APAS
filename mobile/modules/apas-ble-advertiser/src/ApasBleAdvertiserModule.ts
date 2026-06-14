import { NativeModule, requireNativeModule } from 'expo';

declare class ApasBleAdvertiserModule extends NativeModule {
  startAdvertising(uuid: string, payload: string): Promise<string>;
  stopAdvertising(): Promise<string>;
}

export default requireNativeModule<ApasBleAdvertiserModule>('ApasBleAdvertiser');
