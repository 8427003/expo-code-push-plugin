import { type ConfigPlugin } from '@expo/config-plugins';
type RevopushConfig = {
    ios?: {
        CodePushServerUrl?: string;
        CodePushDeploymentKey: string;
    };
    android?: {
        CodePushServerUrl?: string;
        CodePushDeploymentKey: string;
    };
};
declare const withRevopushPlugin: ConfigPlugin<RevopushConfig>;
export default withRevopushPlugin;
