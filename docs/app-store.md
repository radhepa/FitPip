# Publishing FitPip on the App Store

The iPhone app is the same web app inside a native shell ([Capacitor](https://capacitorjs.com)). Apple
builds must be made on a Mac with Xcode; this repo does that on a GitHub Mac runner, so **everything below
works from Windows, in a browser and Git Bash.**

## What is already in the repo

| Piece | Where |
| --- | --- |
| Native iOS project (iPhone only, portrait, bundle id `com.radhepa.fitpip`) | `ios/`, `capacitor.config.ts` |
| App icon (1024 px, no transparency) and launch screen | `npm run ios:assets` writes them from `scripts/art/app-mark.svg` |
| Native status bar colour, haptics (Taptic Engine), share sheet for exports | `src/lib/native.ts` |
| **Delete account** in Settings (Apple rule 5.1.1(v)) | `DeleteAccountSheet`, migration `20261028000100_delete_account.sql` |
| Privacy policy page, linked from sign-in and Settings | `/privacy` (`PrivacyScreen`) |
| Support page (support URL), community rules | `/support`, `/rules`; the address is `brand.supportEmail` |
| Privacy manifest: file dates (`C617.1`) and the data the app collects | `ios/App/App/PrivacyInfo.xcprivacy` |
| Rest-over notification with the phone locked | `src/lib/restAlert.ts` |
| Group safety: word filter, block, report, ban (guideline 1.2) | [gym-buddies.md](gym-buddies.md#moderation) |
| Unsigned test build on a GitHub Mac when the native side changes | `.github/workflows/ios-check.yml` |
| "No custom encryption" declared, so uploads skip the export-compliance question | `ios/App/App/Info.plist` |
| Build + upload to TestFlight from GitHub | `.github/workflows/ios-testflight.yml` |

> **The bundle id is permanent** once the app exists in App Store Connect. If you want a different one, change
> `appId` in `capacitor.config.ts` and `PRODUCT_BUNDLE_IDENTIFIER` in `ios/App/App.xcodeproj/project.pbxproj`
> before step 3.

## 1. Join the Apple Developer Program

<https://developer.apple.com/programs/enroll/> - US$99 a year. Enrol as an individual (your own name shows
as the seller) unless you have a company with a D-U-N-S number. Approval usually takes a day or two. Nothing
below works until it is active.

## 2. Get the server and website ready

1. **Put the real support address** in `supportEmail` in `src/config/brand.ts`. The one there now
   (`support@fitpip.example`) is a placeholder that can't receive mail.
2. **Run any new migrations** in the Supabase SQL Editor, up to `20261227000300_group_safety.sql`, **before** pushing
   to `main`. Then push, so Vercel deploys, and check that <https://fit-pip.vercel.app/privacy>, `/support` and
   `/rules` open.
3. Supabase > Authentication > URL Configuration should already have Site URL `https://fit-pip.vercel.app`
   and redirect URL `https://fit-pip.vercel.app/reset-password` (password-reset emails from the iPhone app
   open the website).
4. **Connect an email service.** Supabase's own sender only reaches your team and allows 2 emails an hour, so
   nobody else could confirm a new account. You need a domain you own. With any SMTP provider (Resend, Postmark,
   Brevo, Amazon SES...): add the domain there, add the DNS records it lists at your domain registrar, wait until it
   says verified, and create SMTP credentials. Then Supabase > Authentication > Emails > SMTP Settings > enable custom
   SMTP and fill in host, port, username, password and a sender such as `no-reply@your-domain`. That allows 30 emails an
   hour; raise it under Authentication > Rate Limits. **Test it** by signing up with an address that isn't on your
   Supabase team.
5. **Move Supabase to a paid plan.** Free projects are paused after a quiet week, which would lock everyone out, and
   Apple's reviewer too.
6. **Turn on report alerts:** [gym-buddies.md](gym-buddies.md#moderation).

## 3. Apple setup (browser + Git Bash)

All of this is at <https://developer.apple.com/account> > Certificates, Identifiers & Profiles.

**a. App ID.** Identifiers > **+** > App IDs > App. Description `FitPip`, Bundle ID **Explicit**
`com.radhepa.fitpip`. No capabilities needed. Register.

**b. Distribution certificate.** In Git Bash, in a folder outside the repo (these files are secret):

```bash
openssl genrsa -out fitpip-dist.key 2048
```

```bash
openssl req -new -key fitpip-dist.key -out fitpip-dist.csr -subj "/CN=FitPip Distribution/C=US"
```

Certificates > **+** > **Apple Distribution** > upload `fitpip-dist.csr` > download `distribution.cer`. Then:

```bash
openssl x509 -inform DER -in distribution.cer -out distribution.pem
```

```bash
openssl pkcs12 -export -inkey fitpip-dist.key -in distribution.pem -out fitpip-dist.p12 -keypbe PBE-SHA1-3DES -certpbe PBE-SHA1-3DES -macalg sha1
```

It asks for an export password: pick one and keep it (it becomes `IOS_DIST_CERT_PASSWORD`).

**c. Provisioning profile.** Profiles > **+** > Distribution > **App Store Connect** > App ID
`com.radhepa.fitpip` > the certificate from (b) > name it `FitPip App Store` > download the
`.mobileprovision`. (It expires with the certificate after a year: make a new one then.)

**d. App Store Connect API key** (lets the build upload). <https://appstoreconnect.apple.com/access/integrations/api>
> Team Keys > **+** > name `GitHub upload`, access **App Manager**. Download the `.p8` (only possible once).
Note the **Key ID** and the **Issuer ID** shown above the list.

**e. Team ID.** <https://developer.apple.com/account> > Membership details > Team ID (10 characters).

## 4. Create the app in App Store Connect

<https://appstoreconnect.apple.com/apps> > **+** > New App: platform iOS, name `FitPip` (if taken, try e.g.
`FitPip: Workout Log`; the home-screen name stays FitPip), language English, bundle id `com.radhepa.fitpip`,
SKU `fitpip`, full access.

## 5. Add the GitHub secrets

Repo > Settings > Secrets and variables > Actions > **New repository secret**, one for each. Make the base64
text in Git Bash with `base64 -w 0 <file>` and paste the output.

| Secret | Value |
| --- | --- |
| `VITE_SUPABASE_URL` | same as in your `.env` |
| `VITE_SUPABASE_ANON_KEY` | same as in your `.env` |
| `APPLE_TEAM_ID` | Team ID from 3e |
| `IOS_DIST_CERT_P12_BASE64` | `base64 -w 0 fitpip-dist.p12` |
| `IOS_DIST_CERT_PASSWORD` | the export password from 3b |
| `IOS_APPSTORE_PROFILE_BASE64` | `base64 -w 0 "FitPip_App_Store.mobileprovision"` |
| `ASC_KEY_ID` | Key ID from 3d |
| `ASC_ISSUER_ID` | Issuer ID from 3d |
| `ASC_KEY_P8_BASE64` | `base64 -w 0 AuthKey_XXXXXXXXXX.p8` |

The workflow builds the app with whatever is on the branch you run it from, so push first.

## 6. Build and test on your iPhone

1. GitHub > Actions > **iOS: build and upload to TestFlight** > Run workflow. Version `1.0.0`.
   It takes about 10-20 minutes (free: the repo is public).
2. When it is green, wait for Apple's processing (5-30 minutes, you get an email), then App Store Connect >
   your app > TestFlight. Add yourself under Internal Testing.
3. Install **TestFlight** from the App Store on your iPhone and install FitPip from it.
4. Check: sign in, log a workout offline (airplane mode) and see it sync, export a CSV (share sheet), status
   bar in light and dark, the rest timer (lock the phone: the alert should arrive on time), Privacy policy, and Delete account with a throwaway account.

## 7. Fill in the listing

App Store Connect > your app > the **1.0 Prepare for Submission** page.

- **Screenshots:** iPhone 6.9" display, portrait, 1320 x 2868 (or 1290 x 2796). 3 to 10. Screenshots of the
  real app (TestFlight on your phone: side button + volume up) work; the README ones are the right content.
- **Promotional text** (170 max): `Lift, run, swim, stretch. Log it in seconds, even offline, and watch Pip
  cheer every record.`
- **Description:** start from the README's opening: what you can log (sets, cardio, swims, yoga, holds), the
  week plan, weigh-ins, muscle heatmap, ranks and badges, Pip, works offline, syncs between devices, guest mode.
- **Keywords** (100 characters, commas, no spaces):
  `workout,gym,log,tracker,lifting,strength,weightlifting,fitness,exercise,running,progress,planner,offline`
- **Support URL:** `https://fit-pip.vercel.app/support`
- **Privacy policy URL:** `https://fit-pip.vercel.app/privacy` (App Information page)
- **Category:** Health & Fitness. **Age rating:** answer the questionnaire. Calorie tracking and
  exercise advice count as health and wellness topics (9+ at least). Choose 13+, to match the privacy policy.
- **Price:** Free (Pricing and Availability).
- **App Privacy** (the "nutrition label"). Tracking: **No**. Data collected, all *linked to the user*, used
  only for *App Functionality*:
  - Contact Info > Email Address
  - Health & Fitness > Health (body weight) and Fitness (workouts)
  - Health & Fitness > Health (optional food diary, calories, nutrients and goal)
  - User Content > Other User Content (notes, routines, and for gym buddies: group names, posted schedules,
    punishments, reasons for missed days, blocks and reports)
  - Contact Info > Name (the display name group members see)
  - Identifiers > User ID
  - Other Data > Other Data Types (sex, only if chosen, for strength comparisons)
- **Food search:** Vercel relays submitted words or barcodes to Open Food Facts without an account ID. Declare
  Search History (*not linked*, App Functionality): those services may keep logs. Common food searches stay on device.
  Keep this list and `PrivacyInfo.xcprivacy` the same.
- **App Review information:** create a demo account in the app (with a few workouts) and give its email and
  password. Notes:
  `You can also tap "Continue as guest" on the sign-in screen to try everything without an account. Delete
  account is in Settings > Account. FitPip works offline: data is stored on the device and synced.`
  Also add, for gym buddies (guideline 1.2, user-generated content):
  `Gym buddies (Buddies tab) are private groups of 2 to 10 people who join by invite link; there is no public
  content or search. Members choose their own harmless forfeit for a missed workout, and the app asks them to keep
  it safe. People agree to community rules when they make or join a group, and objectionable words are refused.
  Group > menu (three dots) has Report someone, Block someone, Remove someone (owner) and Leave group. We
  review reports and act on them within 24 hours. The demo account is in a sample group.`
  Before submitting, put the demo account in a started group with a second account so every screen has content,
  and check the `buddy_reports` table in Supabase regularly: Apple expects reports to be acted on within 24 hours.
- **Build:** pick the TestFlight build. **Export compliance:** already answered (no custom encryption).

Then **Add for Review** > **Submit**. Reviews usually take one to three days.

## 8. If it is rejected

- **4.2 Minimum functionality** ("a repackaged website"): reply that FitPip stores and works fully offline,
  uses native haptics, notifications and the share sheet, and is a full workout logger, not a web page. A good next
  native feature, if needed: Apple Health export.
- **5.1.1(v) account deletion** or **5.1.1(i) privacy**: check the migration is applied and the privacy URL loads.
- **2.1 crashes / sign-in**: check the demo account works on cellular and Wi-Fi.

## Releasing an update

The iPhone app carries its own copy of the web code, so **web changes reach iPhone users only through a new
build.** Push, run the workflow with a higher version (`1.0.1`, `1.1.0`...), then in App Store Connect add a
new version with that number, pick the build and submit. The build number counts up by itself.

## With a Mac (optional)

```bash
npm run ios:sync
```

```bash
npm run ios:open
```

In Xcode: App target > Signing & Capabilities > pick your team (automatic signing). Run on a plugged-in
iPhone, or Product > Archive > Distribute App > App Store Connect to upload without GitHub.

## Troubleshooting the workflow

- **`macos-26` not found:** change `runs-on` to `macos-latest` in the workflow.
- **"No signing certificate"/"profile doesn't match":** the profile in 3c must be App Store Connect type, for
  `com.radhepa.fitpip`, and include the certificate in the `.p12`.
- **Upload says the version is closed:** that version was already released; run again with a higher version.
- **Changing the art:** `npm run ios:assets` (and `npm run icons` for the web), commit, run the workflow.
