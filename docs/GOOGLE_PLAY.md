# Google Play website and submission checklist

Use this checklist alongside the Android repository's [Play Store checklist](https://github.com/hossain-khan/trmnl-android-companion/blob/main/docs/PLAY_STORE_CHECKLIST.md).

## Public links

| Purpose | URL |
| --- | --- |
| Privacy Policy | [companion.trmnl.us/privacy](https://companion.trmnl.us/privacy) |
| Delete synced data | [companion.trmnl.us/privacy#delete-data](https://companion.trmnl.us/privacy#delete-data) |
| Terms of Service | [companion.trmnl.us/terms](https://companion.trmnl.us/terms) |
| Setup and support | [companion.trmnl.us/docs#support](https://companion.trmnl.us/docs#support) |

- [ ] After the Worker deploys, open the privacy and deletion links in a signed-out browser. Verify the deletion instructions and privacy email are easy to find.
- [ ] In the Android release build, point the Privacy & Disclosures screen to the published policy. Update the policy content shown from the Health Connect permissions rationale so it displays the same policy as Play Console. Keep the setup guide available for onboarding. Verify both Android entry points on a device. [Health Connect publishing guide](https://developer.android.com/health-and-fitness/health-connect/publish)
- [ ] Enter the privacy URL in **App content > Privacy policy** and use the support URL in the listing. Set a monitored store support email. The privacy page lists `security@hossain.dev` for privacy and deletion inquiries. [Play review preparation](https://support.google.com/googleplay/android-developer/answer/9859455) and [store contact details](https://support.google.com/googleplay/android-developer/answer/9859152)

## Play Console declarations

- [ ] Complete **Data safety** using the release build's actual permissions, data transfers, and deletion behavior. Review device and pairing information as well as health and screen time summaries. Account for the gateway operator and TRMNL's role in displaying data before choosing the Play collection and sharing answers. [Data safety guidance](https://support.google.com/googleplay/android-developer/answer/10787469)
- [ ] Confirm whether the release build creates an app account or directs users to create one outside the app. Google Play requires an in-app deletion path and a public account-deletion URL when the app supports account creation. The portal's data wipe keeps the plugin installation. Uninstalling the plugin removes the gateway installation record and associated data. Use the deletion link in the relevant Data safety field if it matches the capability being declared. [Account deletion requirements](https://support.google.com/googleplay/android-developer/answer/13327111)
- [ ] Complete **Health apps** and justify each requested Health Connect data type, including background access if present in the release build. Keep the manifest, in-app disclosure, and declaration aligned. [Health apps declaration](https://support.google.com/googleplay/android-developer/answer/14738291)
- [ ] Provide **App access** instructions for reviewing pairing and sync. Explain how the reviewer can access a test installation and generate a fresh pairing code. Use synthetic data and submit any needed test credentials privately through Play Console. [App review access instructions](https://support.google.com/googleplay/android-developer/answer/9859455)
