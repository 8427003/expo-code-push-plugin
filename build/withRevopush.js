"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const config_plugins_1 = require("@expo/config-plugins");
const codeMod_1 = require("@expo/config-plugins/build/android/codeMod");
const generateCode_1 = require("@expo/config-plugins/build/utils/generateCode");
const withIosPlugin = (config, { ios }) => {
    if (!ios) {
        return config;
    }
    config = (0, config_plugins_1.withInfoPlist)(config, (config) => {
        if (!ios.CodePushDeploymentKey) {
            throw new Error('Missing iOS CodePushDeploymentKey');
        }
        config.modResults.CodePushDeploymentKey = ios.CodePushDeploymentKey;
        if (ios.CodePushServerUrl) {
            config.modResults.CodePushServerURL = ios.CodePushServerUrl;
        }
        return config;
    });
    config = (0, config_plugins_1.withAppDelegate)(config, (config) => {
        const { modResults } = config;
        const { language } = modResults;
        switch (language) {
            case 'swift': {
                config.modResults.contents = (0, generateCode_1.mergeContents)({
                    src: modResults.contents,
                    comment: '//',
                    tag: 'revopush-updates-header',
                    offset: 1,
                    anchor: /import React/,
                    newSrc: 'import CodePush',
                }).contents;
                config.modResults.contents = config.modResults.contents.replace(/return Bundle\.main\.url\(forResource: "main", withExtension: "jsbundle"\)/, `return CodePush.bundleURL()`);
                break;
            }
            default: {
                throw new Error(`Revopush plugin doesn't support language: ${language}`);
            }
        }
        return config;
    });
    return config;
};
const withAndroidPlugin = (config, { android }) => {
    if (!android) {
        return config;
    }
    config = (0, config_plugins_1.withStringsXml)(config, config => {
        if (!android.CodePushDeploymentKey) {
            throw new Error('Missing Android CodePushDeploymentKey');
        }
        config_plugins_1.AndroidConfig.Strings.setStringItem([
            {
                $: {
                    name: 'CodePushDeploymentKey',
                    translatable: 'false',
                },
                _: android.CodePushDeploymentKey,
            },
        ], config.modResults);
        if (android.CodePushServerUrl) {
            config_plugins_1.AndroidConfig.Strings.setStringItem([
                {
                    $: {
                        name: 'CodePushServerUrl',
                        translatable: 'false',
                    },
                    _: android.CodePushServerUrl,
                },
            ], config.modResults);
        }
        return config;
    });
    config = (0, config_plugins_1.withAppBuildGradle)(config, (config) => {
        if (config.modResults.language !== 'groovy') {
            throw new Error(`Cannot modify build.gradle if it's not groovy`);
        }
        if (!config.modResults.contents.includes('@revopush/gradle')) {
            config.modResults.contents =
                config.modResults.contents +
                    '\n' +
                    '// @revopush/gradle' +
                    '\n' +
                    'apply from: "../../node_modules/@revopush/react-native-code-push/android/codepush.gradle"' +
                    '\n';
        }
        return config;
    });
    config = (0, config_plugins_1.withMainApplication)(config, (config) => {
        const { modResults } = config;
        const { language } = modResults;
        config.modResults.contents = (0, codeMod_1.addImports)(modResults.contents, ['com.microsoft.codepush.react.CodePush'], language === 'java');
        if (language === 'kt') {
            config.modResults.contents = (0, generateCode_1.mergeContents)({
                src: modResults.contents,
                comment: '//',
                tag: '@revopush/main-application-kt',
                offset: 1,
                anchor: /override fun getUseDeveloperSupport\(\): Boolean = BuildConfig\.DEBUG/,
                newSrc: `          override fun getJSBundleFile(): String {
              return CodePush.getJSBundleFile()
          }`,
            }).contents;
            config.modResults.contents = (0, generateCode_1.mergeContents)({
                src: modResults.contents,
                comment: '//',
                tag: '@revopush/main-application-kt-oncreate',
                offset: 1,
                anchor: /super\.onCreate\(\)/,
                newSrc: `super.onCreate()

    try {
        val deploymentKey = getString(R.string.CodePushDeploymentKey)
        CodePush.getInstance(deploymentKey, this, BuildConfig.DEBUG)
    } catch (e: Exception) {}`,
            }).contents;
            return config;
        }
        throw new Error(`Cannot modify MainApplication because the language "${language}" is not supported`);
    });
    return config;
};
const withRevopushPlugin = (config, options = {}) => {
    config = withAndroidPlugin(config, options);
    return withIosPlugin(config, options);
};
exports.default = withRevopushPlugin;
