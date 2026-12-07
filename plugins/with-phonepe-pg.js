const {
  withAppDelegate,
  withInfoPlist,
  withProjectBuildGradle,
} = require('expo/config-plugins');

const PHONEPE_MAVEN_REPOSITORY =
  'https://phonepe.mycloudrepo.io/public/repositories/phonepe-intentsdk-android';
const PHONEPE_URL_SCHEMES = [
  'ppemerchantsdkv1',
  'ppemerchantsdkv2',
  'ppemerchantsdkv3',
  'paytmmp',
  'gpay',
];
const PHONEPE_CALLBACK_NOTIFICATION = 'ApplicationOpenURLNotification';

function withPhonePeAndroidRepository(config) {
  return withProjectBuildGradle(config, (modConfig) => {
    let contents = modConfig.modResults.contents;
    if (!contents.includes(PHONEPE_MAVEN_REPOSITORY)) {
      const repositoriesBlock = /allprojects\s*\{\s*repositories\s*\{/;
      if (!repositoriesBlock.test(contents)) {
        throw new Error('Could not find the allprojects repositories block for PhonePe SDK setup.');
      }

      contents = contents.replace(
        repositoriesBlock,
        (block) => `${block}\n        maven { url "${PHONEPE_MAVEN_REPOSITORY}" }`,
      );
      modConfig.modResults.contents = contents;
    }

    return modConfig;
  });
}

function withPhonePeUrlSchemes(config) {
  return withInfoPlist(config, (modConfig) => {
    const schemes = modConfig.modResults.LSApplicationQueriesSchemes ?? [];
    modConfig.modResults.LSApplicationQueriesSchemes = [
      ...new Set([...schemes, ...PHONEPE_URL_SCHEMES]),
    ];
    return modConfig;
  });
}

function withPhonePeAppDelegate(config) {
  return withAppDelegate(config, (modConfig) => {
    let contents = modConfig.modResults.contents;
    if (contents.includes(PHONEPE_CALLBACK_NOTIFICATION)) return modConfig;

    if (modConfig.modResults.language === 'swift') {
      if (/func\s+application\s*\([^)]*open\s+url/s.test(contents)) {
        throw new Error(
          'AppDelegate already handles URL opens; add the PhonePe ApplicationOpenURLNotification there.',
        );
      }

      const classEnd = contents.lastIndexOf('}');
      if (classEnd === -1) throw new Error('Could not find the Swift AppDelegate class end.');

      const callback = `
  override func application(
    _ application: UIApplication,
    open url: URL,
    options: [UIApplication.OpenURLOptionsKey: Any] = [:]
  ) -> Bool {
    NotificationCenter.default.post(
      name: Notification.Name("${PHONEPE_CALLBACK_NOTIFICATION}"),
      object: nil,
      userInfo: ["options": options, "openUrl": url]
    )
    return super.application(application, open: url, options: options)
  }
`;
      contents = `${contents.slice(0, classEnd)}${callback}${contents.slice(classEnd)}`;
    } else {
      if (/application:\s*\(UIApplication\s*\*\)\s*application\s+openURL:/s.test(contents)) {
        throw new Error(
          'AppDelegate already handles URL opens; add the PhonePe ApplicationOpenURLNotification there.',
        );
      }

      const implementationEnd = contents.lastIndexOf('@end');
      if (implementationEnd === -1) {
        throw new Error('Could not find the Objective-C AppDelegate implementation end.');
      }

      const callback = `
- (BOOL)application:(UIApplication *)application
            openURL:(NSURL *)url
            options:(NSDictionary<UIApplicationOpenURLOptionsKey, id> *)options
{
  [[NSNotificationCenter defaultCenter]
      postNotificationName:@"${PHONEPE_CALLBACK_NOTIFICATION}"
                    object:nil
                  userInfo:@{@"options": options, @"openUrl": url}];
  return [super application:application openURL:url options:options];
}
`;
      contents = `${contents.slice(0, implementationEnd)}${callback}${contents.slice(implementationEnd)}`;
    }

    modConfig.modResults.contents = contents;
    return modConfig;
  });
}

module.exports = function withPhonePePg(config) {
  return withPhonePeAppDelegate(withPhonePeUrlSchemes(withPhonePeAndroidRepository(config)));
};
