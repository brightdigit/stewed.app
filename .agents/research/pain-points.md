# Simulator runtimes and disk space: developer pain points

Research date: 2026-11-24. 37 pages opened (listed at the end). Dates are shown as the forum gives them, usually month and year only.

**How the quotes were collected:** every quote comes from a page that was fetched. The fetch tool returns text through a summarising step, so a quote can differ from the page by a word or by punctuation. Before you put a quote on the website, open the URL and copy the exact wording. Counts are views / replies / boosts, as the page showed them when fetched.

**Access gaps:** Reddit, Stack Overflow, Ask Different and MacRumors refused automated fetches (blocked or HTTP 403), so this file has **no quotes from those sites**. See Caveats.

---

## Summary: top pain points, ranked

1. **"Deleted it, and it came back."** This is the strongest and most frequent complaint in 2025–2026. A runtime is removed in Xcode > Settings > Components or with `xcrun simctl runtime delete`, and it reappears after a reboot. Sometimes it gets a new UUID and is mounted again. Some threads add "No matching images found to delete" while Xcode still lists the runtime. Posters sound tired and distrustful ("simctl lied", "pretty fragile"). The biggest thread on this has about 11k views, 28 replies and 16 boosts.

2. **Orphaned runtimes that no tool can see, locked by SIP.** Runtimes stay in `/System/Library/AssetsV2/com_apple_MobileAsset_iOSSimulatorRuntime/` or `/Library/Developer/CoreSimulator/Volumes` after Xcode and simctl stop listing them. `sudo rm` fails with "Operation not permitted". Apple DTS says there is no supported way to remove them, other than disabling SIP, Recovery Mode or reinstalling macOS. People strongly dislike being pushed toward disabling SIP: "I'd rather not disable SIP on a work machine."

3. **Huge, hidden "System Data".** Developers discover that tens or hundreds of GB of "System Data" are simulator runtimes. Figures quoted: 60 GB, 90 GB, 125 GB across 19 runtimes, "more than 200gb", 270 GB in AssetsV2, and 866 GB of System Data in one extreme cache case. The macOS storage bar shows a small "Xcode" figure while System Data grows, which confuses people. Each runtime is about 7–10 GB.

4. **Runtimes pile up and Xcode never prunes them.** Old betas, duplicate point releases and versions nobody targets any more stay installed. "Xcode doesn't prune old runtimes on its own." "runtimes for simulators I don't even have installed any more." Users also see the runtime for each beta install, and duplicate runtimes for the same version (two iOS 27.2 builds at 16.64 GB).

5. **"What is safe to delete?"** People ask whether a folder or runtime is safe to remove before they act. They worry about breaking Xcode, losing the ability to build, or deleting something macOS needs. Titles: "Can some of those simulator files be safely deleted ?", "What files used by Xcode can I delete?", "What Can I Safely Clean?". The folder names and asset hashes are opaque: "Content is a bit cryptic."

6. **Low disk space blocks the next runtime install.** People see "Cannot copy the image because the disk is almost full" even with about 22 GB free. Fixing it means deleting old iOS runtimes first. Xcode has also deleted a 2-hour download after a failed install. This links old runtimes directly to the user's next beta cycle. The iOS 17 beta 5 thread has 12k views.

7. **Unavailable or orphaned simulators and their data.** `xcrun simctl delete unavailable` is the standard tip, but people find it removes device records, not the runtime image. A runtime can also outlive its devices. Separate gigabyte-scale culprits get mixed in: SwiftUI Previews (110–165 GB) and the CoreSimulator "Dead" and temp caches (about 600 GB).

8. **Existing tools don't reach runtimes.** DevCleaner, the most popular free cleaner, does not handle runtimes because they live in a root-owned or SIP-protected location: "Apps like DevCleaner do not detect this runtime". `xcodes` installs runtimes but cannot delete them. Users fall back to simctl one-liners and blog scripts, and some scripts fail without any error.

---

## Pain points in detail

### 1. Deleting doesn't stick: runtimes reappear after a reboot

- "it looks like they are deleted, but after restarting my Mac, they simply return." Failing to permanently delete old simulator volumes, Jul 2026, 997 views / 9 replies. https://developer.apple.com/forums/thread/837906
- "Using xcrun simctl runtime delete <SpecificSimRuntime> will not work, as it will always be mounted back after reboot." Same thread, Sep 2026.
- "I can delete them there but as soon as I restart my computer, they will show up again." Can not delete "Other installed Platforms", Feb 2026, 231 views / 3 replies. https://developer.apple.com/forums/thread/815522
- "No matching images found to delete. XCode still showing all the Simulators". Same thread.
- "When I removed the old platform from the Xcode preferences, the platform reappears after a reboot." Same thread.
- "after a normal Mac restart or later CoreSimulator service activity, both runtimes reappear under new image UUIDs and are automatically mounted read-only again." iOS 18.4 and 18.5 Simulator runtimes re-register after simctl deletion, Aug 2026, 442 views / 0 replies. https://developer.apple.com/forums/thread/842603
- "after simctl reported each runtime as Ready, Verified, and Deletable." Same thread.
- "simctl lied and the simulator is still there". Orphaned 9GB Simulator Runtime in /System/Library/AssetsV2, Jan 2026, about 11k views / 28 replies / 16 boosts. https://developer.apple.com/forums/thread/812992
- "Whatever the mechanism is for maintaining these things, it's pretty fragile." Same thread.
- "even after a successful deletion of a runtime via the Xcode GUI". Same thread, page 2, Sep 2026. https://developer.apple.com/forums/thread/812992?page=2
- "I have numerous simulator runtimes marked as "Deleting":" / "A reboot does not fix anything." Simulator runtime stuck "Deleting", Sep 2024, 1.2k views / 2 replies. https://developer.apple.com/forums/thread/763668
- "Despite unmounting the Simulators, they remained." FYI: Xcode and Disk Space, Jan 2025, 1.4k views. https://developer.apple.com/forums/thread/773153
- "Every deletion failed silently." Jonathan Spooner, blog, Apr 16 2026. https://jonathanspooner.com/posts/reclaim-100-gb-from-xcode-the-cleanup-script-i-wish-i-d-written-years-ago

**Phrases people use:** "come back after reboot", "reappears", "re-register", "mounted back", "stuck Deleting", "No matching images found to delete", "simctl lied", "permanently delete".

### 2. Orphaned or "zombie" runtimes, SIP and "Operation not permitted"

- "Because the old version (18.5) is missing from this XML, Xcode and mobileassetd seem to have lost track of it entirely." Thread 812992, Jan 2026. https://developer.apple.com/forums/thread/812992
- "It seems manually disabling SIP is the only solution." Same thread.
- Apple DTS: "This isn't supported because we don't support changing data structures behind the back of running systems." Same thread.
- "I am trying to avoid booting into Recovery Mode just to delete a cache file." Same thread, page 2, Jan 2026. https://developer.apple.com/forums/thread/812992?page=2
- "There seemed to be no resolution to this bug in this forum besides disabling SIP (which I do not want to do.)" Same, Sep 2026.
- "Present enough to be listed, absent enough to be unmanageable." Xcode Bug Installed Platforms, Jun 2026, 650 views / 4 replies. https://developer.apple.com/forums/thread/836364
- "I'd rather not disable SIP on a work machine." Same thread.
- "The MobileAsset remains on disk and occupies storage, but there appears to be no supported method to remove it." CoreSimulator runtime registry becomes inconsistent after upgrading to macOS 27 beta 2, Jul 2026, 918 views / 0 replies. https://developer.apple.com/forums/thread/836929
- "No runtime disk images or bundles found matching '22F77'." Same thread (simctl error).
- "rm: cc1f…asset: Operation not permitted". How to delete iOS simulator runtimes?, Dec 2025, 2.6k views / 3 replies / 2 boosts. https://developer.apple.com/forums/thread/810415
- "Xcode > Settings > Components > Delete (It can delete some but not all of them)". Same thread.
- Apple DTS: "The issue that jamesic and revoceci have encountered indicates that things are not working correctly." Same thread, Apr 2026.
- "Because of Apples decision to not let even the root user write in this directory". Remove old iOS Simulator Runtimes that are not listed in Xcode, Apr 2025, 767 views. https://developer.apple.com/forums/thread/781161
- "How can I get rid of this if even Xcode won't list them?" Same thread.
- "Those are dead weights, but they're being protected by SIP." How to delete rogue iOS simulators and reclaim disk space?, Mar 2026, 1.8k views / 6 replies. https://developer.apple.com/forums/thread/817922
- "I attempted to delete them using root privileges, but it seems that these system files are mounted as read-only." SystemData and IOS Images, Aug 2025, 213 views. https://developer.apple.com/forums/thread/797098
- "Each runtime .dmg can be tens of GB… Deleting via Xcode's Components menu leaves the .dmg files behind" (translated from Japanese). Zenn, "Removing zombie simulator runtime disk images", Aug 20 2025. https://zenn.dev/alohayos/articles/2080d94aa36fc8

**Phrases people use:** "orphaned runtime", "rogue simulators", "zombie" (in the Japanese post), "dead weight", "SIP protected", "Operation not permitted", "not listed in Xcode", "split brain"/"inconsistent registry", "Recovery Mode".

### 3. Huge "System Data" and the sizes involved

- "I found out that there's 60GB's of old simulator volumes on my mac in /Library/Developer/CoreSimulator/Volumes/." Thread 837906, Jul 2026. https://developer.apple.com/forums/thread/837906
- "AssetsV2 (in System/Library) account for 270 GB." Can some of those simulator files be safely deleted ?, Jun 2025, 417 views. https://developer.apple.com/forums/thread/790900
- "cumulatively taking up more than 200gb of my system space." Unable to reset simulators, Jan 2025, 2.7k views / 6 replies / 5 boosts. https://developer.apple.com/forums/thread/766513
- "After deleting some, it went from about 95 GB to 44 GB." Same thread, Jun 2026.
- "I had to perform another one to see my storage savings (~150GB!)." Thread 812992 page 2, Oct 2026. https://developer.apple.com/forums/thread/812992?page=2
- "my System Data was consuming 866 GB of storage." Issue with Core Simulator Cache Consuming Disk Space, Jul 2024, 3.8k views. Caused by "Dead" caches, not runtimes. https://developer.apple.com/forums/thread/758703
- "the ~/Library/Developer folder is taking up almost 90 GB". Xcode Using 90GB with ~/Library/Developer, Jan 2026, 766 views. https://developer.apple.com/forums/thread/812408
- "The largest remaining files (~33 GB) are iOS Simulator images", left after uninstalling Xcode. Thread 797098, Aug 2025. https://developer.apple.com/forums/thread/797098
- "These img files are costing me 18gb of storage." Thread 817922, Mar 2026. https://developer.apple.com/forums/thread/817922
- "I just updated to Xcode 15.2 and disk usage increased about 20GB". Xcode 15.2 Update Causes Big Increase in Disk Usage, Feb 2024, 712 views. https://developer.apple.com/forums/thread/746361
- "125 GB across 19 installed simulator runtimes" / "Each iOS runtime is 7-8 GB. Each watchOS runtime is 3.5-4.5 GB." Spooner blog, Apr 2026. https://jonathanspooner.com/posts/reclaim-100-gb-from-xcode-the-cleanup-script-i-wish-i-d-written-years-ago
- "it also litters /Library/Developer with about 9GB of shit (mostly simulator runtimes)" / "Almost 80GB disk footprint... just to develop software?" HN, ryandrake, Sep 27 2022. https://news.ycombinator.com/item?id=33002561
- "The Xcode bar feels like it is lying." CleanMyDev blog, 2026-06-28 (a vendor post). https://cleanmydev.com/blog/xcode-vs-system-data-storage/
- "A single iOS 18 simulator runtime can consume 10 GB or more". Crumb blog (vendor), Jun 2026. https://cleanwithcrumb.com/blog/where-does-xcode-store-simulators-and-how-big-do-they-get-2026/
- "In the end, this short post saved me 32 GB of disk space." Craig Hockenberry, furbo.org, Nov 9 2022. https://furbo.org/2022/11/09/managing-xcode-downloads

**Phrases people use:** "System Data", "Developer" (the Storage category), "AssetsV2", "60GB / 90GB / 125GB / 200gb / 270 GB", "reclaim disk space", "storage savings", "ran out of disk space", "disk footprint".

### 4. Accumulation: old betas, duplicates, versions nobody uses

- "old iOS betas, orphaned watchOS versions, duplicate point releases from Xcode updates". Spooner blog, Apr 2026. https://jonathanspooner.com/posts/reclaim-100-gb-from-xcode-the-cleanup-script-i-wish-i-d-written-years-ago
- "Xcode doesn't prune old runtimes on its own" / "runtimes for iOS versions I hadn't touched in a year". Same post.
- "Xcode doesn't delete old or unused Simulators, causing them to mix and consume valuable space." Thread 773153, Jan 2025. https://developer.apple.com/forums/thread/773153
- "Nearly all of them appear to be runtimes for simulators I don't even have installed any more". Thread 766513, Jan 2025. https://developer.apple.com/forums/thread/766513
- "In my case, I had several different iOS 16 installations on my system, which I obviously did not need anymore." iOS 17.0 beta 5 simulator fails to install, Aug 2023, 12k views / 15 replies. https://developer.apple.com/forums/thread/735408
- "it queued up, downloaded, and installed not one but two simulator SDKs. Why is that?" / "There is no option to delete just one of the two iOS 27.2 SDKs" / "download both simulator SDKs again (16.64GB)". Why does Xcode 27.2 have two iOS 27.2 simulator SDKs?, about Nov 2026, 603 views / 6 replies. https://developer.apple.com/forums/thread/854476
- "Xcode can't clean things up for you because it has no idea what you _need_." furbo.org, Nov 2022. https://furbo.org/2022/11/09/managing-xcode-downloads
- "If you dropped an iOS version from your deployment targets, its runtime is the biggest single thing you can remove." dev.to (chamav), Oct 2026. https://dev.to/chamav/where-51-gb-of-xcode-simulator-storage-went-on-my-mac-4a99

**Evidence note:** few posts complain *specifically* about "beta runtimes left after the final release". Betas come up inside wider complaints about runtimes piling up (Spooner, the 812992 thread on macOS/Xcode 27 betas, and the 854476 duplicates). The *mechanism* is well documented; the exact *phrase* is rare.

**Phrases people use:** "old iOS betas", "duplicate point releases", "don't need anymore", "hadn't touched in a year", "two simulator SDKs".

### 5. "Is it safe to delete?" Fear and opacity

- "Content is a bit cryptic." / "How to know what each forlder relates to ? Is it safe to remove ?" Thread 790900, Jun 2025. https://developer.apple.com/forums/thread/790900
- "Before deleting anything, I'd like to understand which of these folders are safe to clean up". Thread 812408, Jan 2026. https://developer.apple.com/forums/thread/812408
- Apple DTS: "it's probably best to not monkey with that yourself but instead manage it via either Window > Devices & Simulators in Xcode". Same thread.
- Apple DTS: "make sure that Xcode is quit before you start deleting stuff behind its back." Same thread.
- "Can I delete Simulator altogether?" / "It doesn't look like I can run the latest Xcode without iOS 18 installed". What files used by Xcode can I delete?, Nov 2024, 922 views. https://developer.apple.com/forums/thread/768055
- "…to ensure that these files do not contain anything important for macOS, and that it's safe to remove them". Thread 797098, Aug 2025. https://developer.apple.com/forums/thread/797098
- "Removing it will break every device instance that relies on it until you re-download the runtime." Crumb blog (vendor), 2026. https://cleanwithcrumb.com/blog/where-does-xcode-store-simulators-and-how-big-do-they-get-2026/
- "Do not treat the entire Developer folder as disposable." mole.fit blog (vendor), Sep 2026. https://mole.fit/blog/how-to-clean-up-ios-simulator-mac
- "Deleting device UUID folders behind simctl's back can leave Xcode unable to boot simulators until you reboot". dev.to (fastlog). https://dev.to/fastlog/ios-devicesupport-and-simulators-taking-40-gb-what-you-can-safely-remove-52np

**Phrases people use:** "safely delete", "safe to remove", "safe to clean up", "what can I delete", "behind its back", "cryptic", "break Xcode".

### 6. Low disk space blocks the next install

- "Cannot copy the image because the disk is almost full" / "I have almost 22GB free disk space". xCode can't install iOS 17.5 simulator, Jun 2024, 2.1k views / 3 replies. https://developer.apple.com/forums/thread/756909
- Apple DTS: "The iOS 17.5 simulator download is 6.83 GB, and then the system needs to install it". Same thread.
- "a lot of cleaning and 40gb of free space was the solution." Same thread (accepted answer).
- "Ridiculously, Xcode has decided to delete the downloaded iOS 17.0 image that took 2 hours". Thread 735408, Aug 2023, 12k views / 15 replies / 5 boosts. https://developer.apple.com/forums/thread/735408
- "Registering simulator runtime with CoreSimulator failed." Same thread.

**Phrases people use:** "disk is almost full", "fails to install", "free up some space", "40gb of free space".

### 7. Unavailable simulators, simulator data, and related bloat

- "If you drop the `sudo` from that command, it will work. Using sudo operates on root's sims, not yours ;)" (Apple engineer, about `delete unavailable`). Thread 817922, Mar 2026. https://developer.apple.com/forums/thread/817922
- "'sudo xcrun simctl delete unavailable' does not delete them". Thread 837906, Jul 2026. https://developer.apple.com/forums/thread/837906
- "It does not uninstall runtime images." (about `delete unavailable`). mole.fit, Sep 2026. https://mole.fit/blog/how-to-clean-up-ios-simulator-mac
- "Erasing a simulator leaves its runtime in place." / "47 of 53 simulators: under 200 MB each". dev.to (chamav), Oct 2026. https://dev.to/chamav/where-51-gb-of-xcode-simulator-storage-went-on-my-mac-4a99
- "the Previews folder is taking up 165 GB of my disk and the size is increasing every day". SwiftUI Previews - Disk space issue, 2021–2024, 8.3k views / 7 replies. https://developer.apple.com/forums/thread/682439
- "found multiple directories named "Dead" nested within my developer data, consuming nearly 600 GB" / "Throwing away the simulators periodically is just a bad workarround." Thread 758703, Jul 2024. https://developer.apple.com/forums/thread/758703

**Insight:** device data is usually small. The big wins are runtimes, plus the occasional runaway cache. People often run `delete unavailable` hoping to free runtime space, and it doesn't.

### 8. Tools fall short (details under Existing alternatives)

- "Apps like DevCleaner do not detect this runtime". Thread 812992 page 2, Jan 2026. https://developer.apple.com/forums/thread/812992?page=2
- "If you download a simulator runtime via Xcode, there is no easy way to delete it." DevCleaner issue #15, Sep 2020. https://github.com/vashpan/xcode-dev-cleaner/issues/15
- "To write/delete files from this folder you need a root access, not only file access." (DevCleaner maintainer). Issue #38, Nov 2022. https://github.com/vashpan/xcode-dev-cleaner/issues/38
- "I also don't want any app to run with root access, so the first option is a non-starter." (Craig Hockenberry). Same issue.
- "I use the DaisyDisk app to help identify what and where Xcode is consuming massive amounts of storage space." Thread 773153, Jan 2025. https://developer.apple.com/forums/thread/773153

---

## Search vocabulary (deduplicated)

**Post titles seen (verbatim or near-verbatim):**
- Orphaned 9GB Simulator Runtime in /System/Library/AssetsV2 - Cannot Delete (SIP protected)
- Failing to permanently delete old simulator volumes
- How to delete iOS simulator runtimes?
- How to delete rogue iOS simulators and reclaim disk space?
- Remove old iOS Simulator Runtimes that are not listed in Xcode
- Can not delete "Other installed Platforms"
- Simulator runtime stuck "Deleting"
- Xcode Bug Installed Platforms
- iOS 18.4 and 18.5 Simulator runtimes re-register after simctl deletion and rebuild dyld cache
- CoreSimulator runtime registry becomes inconsistent… an old runtime that cannot be deleted
- Can some of those simulator files be safely deleted ?
- What files used by Xcode can I delete?
- Xcode Using 90GB with ~/Library/Developer — What Can I Safely Clean?
- FYI: Xcode and Disk Space
- SystemData and IOS Images
- Issue with Core Simulator Cache Consuming Disk Space
- Xcode 15.2 Update Causes Big Increase in Disk Usage
- Why does Xcode 27.2 have two iOS 27.2 simulator SDKs?
- Unable to reset simulators
- Where 51 GB of Xcode simulator storage went on my Mac
- Reclaim 100+ GB from Xcode
- Xcode Simulators & DeviceSupport Taking Up 50GB+ on Mac?
- iOS DeviceSupport and Simulators Taking 40 GB? What You Can Safely Remove

**Recurring terms:** System Data · Developer (Storage category) · simulator runtimes · runtime(s) · simulator volumes · Other Installed Platforms · Components / Platforms (Xcode Settings) · orphaned · rogue · zombie · dead weight · unavailable · not listed in Xcode · reappear / come back after reboot · re-register · stuck "Deleting" · permanently delete · SIP protected · Operation not permitted · read-only · Recovery Mode · AssetsV2 · MobileAsset · CoreSimulator · Volumes · Images · Cryptex (vendor blogs only) · dyld cache · DerivedData · iOS DeviceSupport · safe to delete / safely clean / what can I delete · reclaim disk space / free up space / storage savings · disk is almost full · ran out of disk space · old iOS betas · duplicate point releases.

**Size phrasing:** "9GB", "18gb", "20GB", "33 GB", "50GB+", "60GB's", "90GB", "100+ GB", "125 GB across 19 runtimes", "more than 200gb", "270 GB", "~150GB!", "40-170GB".

**Commands people paste:** `xcrun simctl runtime list`, `xcrun simctl runtime delete <id>`, `xcrun simctl delete unavailable`, `xcrun simctl list runtimes`, `xcrun simctl runtime scan-and-mount`, `xcrun simctl delete all`, `xcrun simctl --set previews delete all`, `du -h`, `sudo rm -rf`, `csrutil disable`.

---

## Existing alternatives and their gaps

| What people use | What it does | Gaps people mention |
|---|---|---|
| **Xcode > Settings > Components** ("Other Installed Platforms") | Apple's supported route. Shows the space you'd recover and has a Delete button ([Apple docs](https://developer.apple.com/tutorials/data/documentation/xcode/downloading-and-installing-additional-xcode-components.md); DTS in [768055](https://developer.apple.com/forums/thread/768055)) | "can delete some but not all" ([810415](https://developer.apple.com/forums/thread/810415)). Deleted runtimes reappear after a reboot ([815522](https://developer.apple.com/forums/thread/815522), [837906](https://developer.apple.com/forums/thread/837906)). Orphans aren't listed. You can't delete one of two runtimes with the same version ([854476](https://developer.apple.com/forums/thread/854476)). Doesn't say which runtimes are betas or outdated. In late 2026 one user reported the GUI Delete button *did* remove orphans on Xcode 27.2 beta 2 ([812992](https://developer.apple.com/forums/thread/812992)). |
| **`xcrun simctl runtime delete`** (also `--notUsedSinceDays`, `--unusable`, `--outdated`, `--dry-run`) | Command-line deletion. The `--outdated` flag ("Delete runtimes that have a newer version available with the same runtime identifier") appears in the local `simctl` help text on this Mac. No forum post found discusses it. | People must find the runtime's ID first. Fails with "No runtime disk images or bundles found" for orphans ([836929](https://developer.apple.com/forums/thread/836929)). Re-registers after a reboot ([842603](https://developer.apple.com/forums/thread/842603)). Shows nothing before you act unless you add `--dry-run`. |
| **`xcrun simctl delete unavailable`** | Removes device records | Doesn't remove runtime images (mole.fit). Running it with sudo targets root's simulators. Commonly misunderstood. |
| **System Settings > General > Storage > Developer** | Mentioned as a way to remove runtimes ([773153](https://developer.apple.com/forums/thread/773153)) | Only mentioned in passing; no feedback on how well it works. |
| **DevCleaner** (free, 1.6k GitHub stars) | Cleans DerivedData, DeviceSupport, Archives, logs and doc caches ([repo](https://github.com/vashpan/xcode-dev-cleaner)) | **Does not handle runtimes.** Sandboxed and needs root ([#15](https://github.com/vashpan/xcode-dev-cleaner/issues/15), [#38](https://github.com/vashpan/xcode-dev-cleaner/issues/38)). "Apps like DevCleaner do not detect this runtime" ([812992 p2](https://developer.apple.com/forums/thread/812992?page=2)). |
| **xcodes** CLI (4.9k stars) | Lists and installs runtimes, including betas (`xcodes runtimes --include-betas`) ([repo](https://github.com/XcodesOrg/xcodes)) | Its README lists no runtime delete or uninstall command. |
| **SimCleaner for Xcode** (free, Mac App Store, v1.0 Dec 2025) | Manages simulators. Newer versions add a Runtimes page with disk usage per runtime ([App Store](https://apps.apple.com/us/app/simcleaner-for-xcode/id6755651521)) | Too few ratings to show. One review: "when I deleted simulators they still showed in the XCode device list". |
| **DaisyDisk** and other disk visualisers | Find where space went ([773153](https://developer.apple.com/forums/thread/773153)) | Show the size but don't say what is safe to delete or delete it safely. |
| **Blog scripts and cheat sheets** (Spooner, bysiber gist "Reclaim 40-170GB", Zenn script that keeps only the newest runtime, furbo.org) | One-liners and shell scripts | Scripts can fail without any error ("Every deletion failed silently"). Users must read and trust each script. They don't help with orphans. |
| **Disabling SIP or Recovery Mode + `rm`** | The last resort for orphans ([812992](https://developer.apple.com/forums/thread/812992), [837906](https://developer.apple.com/forums/thread/837906)) | Apple doesn't support it. Users don't want to do it ("I'd rather not disable SIP on a work machine"). |
| **Commercial "cleaner" apps and SEO blogs** (CleanMyDev, Crumb, mole.fit, DeepClean, CacheCleaner, PixelDisk, AskClean, StorageCleaner, 1dot) | General Mac and Xcode cleaners | Many showed up in search results. Most are paid or freemium and their posts are partly marketing. Only CleanMyDev, Crumb and mole.fit were opened. The rest are named from search results only. |

---

## Myths and misconceptions

- **"`simctl delete unavailable` frees runtime space."** It removes device records only. The runtime images stay ([mole.fit](https://mole.fit/blog/how-to-clean-up-ios-simulator-mac); [chamav](https://dev.to/chamav/where-51-gb-of-xcode-simulator-storage-went-on-my-mac-4a99): "Erasing a simulator leaves its runtime in place.").
- **"Add sudo if it doesn't work."** For simctl, sudo acts on root's simulators, not yours (Apple engineer, [817922](https://developer.apple.com/forums/thread/817922)). For runtime folders, sudo still fails because of SIP.
- **"Uninstalling Xcode frees the space."** About 33 GB of simulator images remained after uninstalling ([797098](https://developer.apple.com/forums/thread/797098)). Reinstalling Xcode also didn't fix orphaned runtimes ([837906](https://developer.apple.com/forums/thread/837906)).
- **"The Storage bar's 'Xcode' figure is what Xcode uses."** Most of it is filed under System Data ([CleanMyDev](https://cleanmydev.com/blog/xcode-vs-system-data-storage/), [Medium headline seen in search](https://medium.com/@amitnadir_18883/how-can-ios-developers-free-tons-of-space-from-mac-system-data-850cdc59b613), which returned 403 when fetched).
- **"`du` on these folders tells you what you'd free."** du counts files inside the mounted images ([chamav](https://dev.to/chamav/where-51-gb-of-xcode-simulator-storage-went-on-my-mac-4a99): "du walks into the mounted images and counts the files inside them.").
- **"Deleting a runtime breaks Xcode."** This is a common fear ([768055](https://developer.apple.com/forums/thread/768055), [797098](https://developer.apple.com/forums/thread/797098)). Apple's answer: you need the *current* runtime to build, and older ones are optional and can be downloaded again. What actually breaks is the simulators that use a deleted runtime, until it is reinstalled (Crumb). An HN commenter in 2023 said deleting unused simulators doesn't break the IDE (seen in an HN search summary only, not opened: comment 35311432).
- **"Delete the files in Finder or with rm."** Apple and the blogs say to manage runtimes through Xcode or simctl ([812408](https://developer.apple.com/forums/thread/812408) DTS; chamav: "Remove runtimes with simctl, not Finder.").
- **A dangerous myth:** one forum poster called `com.apple.CoreSimulator.CoreSimulatorService` "malicious" and advised removing it ([773153](https://developer.apple.com/forums/thread/773153), Oct 2026). It is Apple's own service. This shows how confused and anxious people get.
- **"The Previews or 'Dead' bloat is runtimes."** Separate causes get mixed up with runtimes in "System Data" threads ([682439](https://developer.apple.com/forums/thread/682439), [758703](https://developer.apple.com/forums/thread/758703)).

---

## Caveats

- **No Reddit, Stack Overflow, Ask Different or MacRumors quotes.** Those sites refused automated fetches, and web search returned no Reddit or Stack Overflow hits for these queries. Community discussion there almost certainly exists. Check it by hand before claiming "Reddit says…". Mastodon and X weren't searchable; no posts were found.
- **Heavy reliance on Apple Developer Forums.** About 22 of the 37 sources are Apple forum threads. Most view counts are modest (hundreds to low thousands). The strongest signals are 812992 (~11k views, 16 boosts) and 735408 (12k views, 2023).
- **Many problems are from beta OSes.** The re-registration and orphan reports cluster around macOS 26/27 betas and Xcode 26/27 betas (2025–2026). Some may be fixed in later builds. Thread 812992 reports Xcode 27.2 beta 2 fixed it for one user.
- **The beta-specific pain is inferred.** "Old beta runtimes left after the final release" is well supported as a *mechanism*, but the explicit complaint appears in few posts (Spooner's "old iOS betas", the duplicates thread, Hockenberry's point that Xcode can't know what you need). Website copy should frame it as part of "runtimes pile up", not as a widely voiced complaint.
- **Vendor blogs.** CleanMyDev, Crumb and mole.fit are cleaner-app marketing posts. Their sizes are plausible, but treat them as secondary sources.
- **Quote fidelity.** Quotes came back through a summarising fetch tool. Some may have small differences, such as the original's typos ("workarround", "forlder") being kept or fixed. Check each one against the live page before publishing.
- **Dates.** Forums show month and year only. Thread 854476 was "Created 3w" ago, so about early November 2026. The dev.to fastlog post shows no year.
- **Not found:** an official Xcode release note that lists the runtime-deletion or re-registration bug as a known issue.

---

## Sources opened (37)

Apple Developer Forums:
1. https://developer.apple.com/forums/thread/812992
2. https://developer.apple.com/forums/thread/812992?page=2
3. https://developer.apple.com/forums/thread/837906
4. https://developer.apple.com/forums/thread/773153
5. https://developer.apple.com/forums/thread/768055
6. https://developer.apple.com/forums/thread/842603
7. https://developer.apple.com/forums/thread/836929
8. https://developer.apple.com/forums/thread/810415
9. https://developer.apple.com/forums/thread/812408
10. https://developer.apple.com/forums/thread/763668
11. https://developer.apple.com/forums/thread/790900
12. https://developer.apple.com/forums/thread/836364
13. https://developer.apple.com/forums/thread/817922
14. https://developer.apple.com/forums/thread/758703
15. https://developer.apple.com/forums/thread/815522
16. https://developer.apple.com/forums/thread/746361
17. https://developer.apple.com/forums/thread/797098
18. https://developer.apple.com/forums/thread/756909
19. https://developer.apple.com/forums/thread/766513
20. https://developer.apple.com/forums/thread/781161
21. https://developer.apple.com/forums/thread/854476
22. https://developer.apple.com/forums/thread/735408
23. https://developer.apple.com/forums/thread/740632
24. https://developer.apple.com/forums/thread/682439

Apple documentation:
25. https://developer.apple.com/tutorials/data/documentation/xcode/downloading-and-installing-additional-xcode-components.md

Blogs, HN and tools:
26. https://news.ycombinator.com/item?id=33002561
27. https://furbo.org/2022/11/09/managing-xcode-downloads
28. https://jonathanspooner.com/posts/reclaim-100-gb-from-xcode-the-cleanup-script-i-wish-i-d-written-years-ago
29. https://dev.to/chamav/where-51-gb-of-xcode-simulator-storage-went-on-my-mac-4a99
30. https://dev.to/fastlog/ios-devicesupport-and-simulators-taking-40-gb-what-you-can-safely-remove-52np
31. https://zenn.dev/alohayos/articles/2080d94aa36fc8
32. https://cleanmydev.com/blog/xcode-vs-system-data-storage/
33. https://cleanwithcrumb.com/blog/where-does-xcode-store-simulators-and-how-big-do-they-get-2026/
34. https://mole.fit/blog/how-to-clean-up-ios-simulator-mac
35. https://gist.github.com/bysiber/a4e87c46367dffcf946c88e226dc0ef7
36. https://github.com/vashpan/xcode-dev-cleaner (and issues [#15](https://github.com/vashpan/xcode-dev-cleaner/issues/15), [#38](https://github.com/vashpan/xcode-dev-cleaner/issues/38))
37. https://github.com/XcodesOrg/xcodes and https://apps.apple.com/us/app/simcleaner-for-xcode/id6755651521

Tried but blocked or failed: reddit.com, old.reddit.com, stackoverflow.com, apple.stackexchange.com, forums.macrumors.com (403), medium.com (403), discussions.apple.com (redirected), discussions-jp-prz.apple.com (502).
