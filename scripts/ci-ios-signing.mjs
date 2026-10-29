import { readFileSync, writeFileSync } from 'node:fs'

// CI only (.github/workflows/ios-testflight.yml): switches the App target from automatic signing
// (handy in Xcode on a Mac) to manual signing with the distribution certificate and App Store
// profile installed on the build machine. Only the App target's settings change, so the Swift
// packages (Capacitor and its plugins) build unsigned as usual. Never commit the result.
const [team, profile] = process.argv.slice(2)
if (!team || !profile) throw new Error('usage: node scripts/ci-ios-signing.mjs <team id> <profile name>')

const path = 'ios/App/App.xcodeproj/project.pbxproj'
const project = readFileSync(path, 'utf8')
const automatic = /^(\s*)CODE_SIGN_STYLE = Automatic;$/gm
const found = project.match(automatic)?.length ?? 0
// The App target has exactly two (Debug and Release); anything else means the template changed.
if (found !== 2) throw new Error(`expected 2 automatic signing settings in ${path}, found ${found}`)

const manual = project.replace(automatic, (_, indent) =>
  [
    'CODE_SIGN_STYLE = Manual;',
    'CODE_SIGN_IDENTITY = "Apple Distribution";',
    `DEVELOPMENT_TEAM = ${team};`,
    `PROVISIONING_PROFILE_SPECIFIER = "${profile.replaceAll('"', '\\"')}";`,
  ]
    .map((line) => indent + line)
    .join('\n'),
)
writeFileSync(path, manual)
console.log(`App target signs with "${profile}" (team ${team})`)
