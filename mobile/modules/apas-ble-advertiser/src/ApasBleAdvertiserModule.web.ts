import { registerWebModule, NativeModule } from 'expo';

class ApasBleAdvertiserModule extends NativeModule<{}> {}

export default registerWebModule(ApasBleAdvertiserModule, 'ApasBleAdvertiserModule');
