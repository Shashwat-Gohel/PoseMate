# PoseMate — Phase 4 Implementation Todo: Videography Support

> **Audience:** Antigravity / Gemini coding agent
>
> **Feature:** Add Photo/Video capture modes to the existing PoseMate camera workflow. Video recordings must be saved without the reference overlay burned into the file.
>
> **Rule:** Follow the tasks in order. Do not start the next task until the current task's verification passes. Do not implement features listed as out of scope.

---

## Agent Operating Rules

1. Read `plan/phase4.md` before starting and treat it as the feature specification.
2. Inspect the current implementation before editing. At minimum inspect:
   - `app/camera.tsx`
   - `app/preview.tsx`
   - `app/_layout.tsx`
   - `app/settings.tsx`
   - `app.json`
   - `package.json`
   - `constants/theme.ts`
3. Preserve existing photo capture behavior, navigation, styling, overlay gestures, permissions, sharing, and gallery saving.
4. Use the existing `expo-camera` integration. Do not introduce a second camera library.
5. Do not add a dependency unless the existing SDK/packages cannot render the recorded video preview. If a dependency is required, use the official Expo-compatible package for the installed SDK, update the lockfile, and explain the choice in `DECISIONS.md`.
6. Use existing theme tokens from `constants/theme.ts`. Do not introduce arbitrary hardcoded colors or unrelated visual redesigns.
7. Every new `Pressable` must include an `accessibilityLabel`.
8. Do not use `any` for new application logic unless an existing Expo type definition forces it and the cast is narrowly scoped.
9. Do not infer media type from a filename extension. Pass an explicit `mediaType` value (`photo` or `video`) through the preview flow.
10. Do not commit, push, deploy, or change production configuration unless the user explicitly requests it.
11. Do not implement video editing, trimming, filters, music, cloud uploads, accounts, AI pose tracking, background recording, or social publishing.

## Required Final Behavior

- Photo mode works exactly as before.
- Video mode starts and stops recording using the existing Expo camera API.
- The camera overlay remains a visual guide only and is not present in the saved video.
- The user sees a clear recording state and elapsed duration.
- The user can preview, save, share, discard, and retake a recorded video.
- Permission and recording failures are recoverable and never show false save success.

---

## Task 1 — Inspect the Existing Camera and Media Flow

**Files:** Read-only inspection of the files listed in the operating rules.

### Steps

- Confirm the current `CameraView` ref type and the exact `expo-camera` API exposed by the installed SDK.
- Confirm how photo capture calls `takePictureAsync` and navigates to `/preview`.
- Confirm how `app/preview.tsx` saves and shares photos.
- Confirm whether a video playback component already exists in installed dependencies.
- Confirm how app backgrounding, camera readiness, and cleanup currently work.
- Confirm whether the current camera screen already has a timer, capture lock, or controls that must not be reused incorrectly for video.
- Confirm the app's available scripts from `package.json`.

### Do not do

- Do not modify code in this task.
- Do not guess an API from memory if the installed package types or documentation in `node_modules` provide the answer.

### Verification

- Record the confirmed API names and affected files in the task notes or implementation comments only if needed for the next task.
- Continue only after identifying the correct video recording method for the installed Expo SDK.

---

## Task 2 — Add Explicit Camera Media Mode State

**Primary file:** `app/camera.tsx`

### Steps

- Add a typed state value with exactly two modes: `photo` and `video`.
- Default the mode to `photo` so existing behavior is unchanged.
- Add a visible Photo/Video mode selector near the existing shutter controls.
- Make the selected mode visually distinct using existing theme tokens.
- Add accessibility labels and state descriptions for both mode controls.
- Disable or prevent mode switching while a video is actively recording.
- Keep all existing overlay controls and camera hardware controls available unless the native API requires a control to be frozen during recording.

### Acceptance criteria

- The camera screen visibly offers Photo and Video.
- Photo is selected by default.
- Switching modes does not reset the reference URI or overlay transform state.
- Mode controls are keyboard/screen-reader accessible where supported.
- Existing photo capture still invokes the existing photo path.

### Verification

Run:

```bash
npm run typecheck
```

Manually inspect the camera screen for layout overlap and verify that the photo path remains reachable.

---

## Task 3 — Implement Video Recording State and Start/Stop Flow

**Primary file:** `app/camera.tsx`

### Steps

- Add explicit state for:
  - whether recording is active;
  - recording elapsed seconds;
  - recording error;
  - whether a stop operation is in progress.
- Add a ref for the recording timer and clear it on stop, error, unmount, and screen cleanup.
- Implement a start-recording handler that:
  - returns early if the camera ref is unavailable, camera is not ready, or a recording operation is already active;
  - clears the previous recording error;
  - sets recording state before calling the native API;
  - calls the confirmed `expo-camera` video recording method;
  - does not render the reference overlay inside the camera recording output;
  - handles the returned result safely and rejects an empty/missing URI.
- Implement a stop-recording handler that:
  - returns early if no recording is active or stopping is already in progress;
  - invokes the confirmed camera stop method if required by the installed API;
  - waits for the recording promise/result to settle;
  - clears timer and recording state exactly once;
  - navigates to `/preview` with `capturedUri`, `referenceUri`, and `mediaType: 'video'`.
- Ensure repeated taps cannot start two recordings or trigger duplicate navigation.
- Keep the current photo capture handler separate from the video handler. Do not create one loosely typed function with ambiguous behavior.
- Show a clear visible recording indicator containing text/icon plus elapsed time; do not rely on color alone.
- Use a state-aware accessibility label such as “Start video recording” or “Stop video recording.”

### Acceptance criteria

- Video recording starts only when the camera is ready.
- Video recording stops cleanly and produces a URI before navigation.
- A missing URI shows a recoverable error and does not navigate to a false preview.
- The overlay remains visible in the UI while composing and is excluded from the recorded media.
- The timer is cleared on every exit path.

### Verification

Run:

```bash
npm run typecheck
```

Review the implementation to ensure the overlay is a sibling UI layer over `CameraView`, never a camera input or post-processing layer.

---

## Task 4 — Handle App Backgrounding, Unmounting, and Camera Failure

**Primary file:** `app/camera.tsx`

### Steps

- Extend the existing AppState behavior so an active recording cannot continue silently when the app leaves the foreground.
- Choose the safest behavior supported by the native API: stop the recording and process the resulting file, or stop/cancel it and show a recoverable message.
- Ensure camera screen unmount cleanup stops or safely finalizes an active recording and clears all recording timers.
- Prevent navigation away from leaving a native recording session running.
- Handle camera mount errors and recording promise rejection without crashing.
- Restore the camera to a usable state after a failed recording so the user can retry.
- Do not add background recording support.

### Acceptance criteria

- Backgrounding during recording does not leave a stuck recording state.
- Leaving the camera screen does not leave a recording timer running.
- Camera/recording errors produce actionable user-facing messages.
- The user can retry after a failure.

### Verification

Run `npm run typecheck` and manually test the state transitions where the platform permits them.

---

## Task 5 — Extend Preview Navigation with an Explicit Media Type

**Primary files:** `app/camera.tsx`, `app/preview.tsx`

### Steps

- Add `mediaType: 'photo'` to the existing photo navigation params.
- Add `mediaType: 'video'` to video navigation params.
- Read and validate the value in `app/preview.tsx`.
- Preserve backward compatibility for old photo navigation calls by safely defaulting a missing media type to `photo` only when `capturedUri` is present.
- Reject unsupported media types with a clear recoverable empty state.
- Keep `referenceUri` available for photo comparison only; do not attempt to render a video as an image.

### Acceptance criteria

- Photo preview continues to display the captured image and reference comparison.
- Video preview receives an explicit video type.
- Invalid or missing URI/type states do not crash the screen.

### Verification

Run `npm run typecheck` and inspect all `router.push` / `router.replace` calls involving `/preview`.

---

## Task 6 — Add Video Preview Playback

**Primary file:** `app/preview.tsx`, or a narrowly scoped new route only if required by the existing architecture.

### Steps

- First use an already installed Expo/React Native video playback capability if one exists.
- If none exists, confirm the installed Expo SDK-compatible package before adding it; update `package.json` and `package-lock.json` through the package manager.
- Render the video URI in a playback surface when `mediaType === 'video'`.
- Configure the preview for a usable initial state (paused or controlled playback) and avoid autoplay with sound unless the platform behavior requires it.
- Keep the photo preview branch unchanged except for the smallest necessary conditional structure.
- Show a clear “Video Preview” title and distinguish captured video from reference content.
- Do not show the photo compare control for video.
- Handle playback load/error failures with a recoverable message.

### Acceptance criteria

- A valid recorded video can be viewed from the preview screen.
- Photo preview still renders as before.
- Video preview never attempts to use `Image` for the video URI.
- No new preview dependency is added if an existing capability is sufficient.

### Verification

Run:

```bash
npm run typecheck
```

If a dependency was added, verify the lockfile and confirm the package is compatible with Expo SDK 58.

---

## Task 7 — Save Video to the Device Gallery

**Primary file:** `app/preview.tsx`

### Steps

- Keep the existing photo save function behavior intact.
- Add a separate video save path selected only when `mediaType === 'video'`.
- Request media-library permission through the existing permission flow.
- Use the existing `expo-media-library` asset creation approach after confirming it accepts the recorded video URI.
- Ensure save controls are disabled while saving and after a confirmed save.
- Set success state only after asset creation succeeds.
- Show a video-specific error if permission is denied or asset creation fails.
- Prevent duplicate saves caused by repeated taps.
- Keep web behavior explicit: if video save to a browser gallery is not supported by the existing web flow, provide a clear download/share fallback or a clear unsupported message; do not falsely show “Saved to Photos.”

### Acceptance criteria

- Native devices can save a recorded video to the gallery after permission is granted.
- Permission denial leaves the user on the preview screen with actionable guidance.
- Save failure does not show success.
- Photo save behavior remains unchanged.

### Verification

Run `npm run typecheck`. Test native gallery saving on a physical device; do not treat simulator-only behavior as final verification.

---

## Task 8 — Add Video Share, Retake, and Discard Behavior

**Primary file:** `app/preview.tsx`

### Steps

- Generalize the share action to use the correct MIME type for photo versus video.
- Preserve the current web share/download fallback for photos.
- Use the existing `expo-sharing` integration for native video sharing when available.
- Update accessibility labels and button text to use “Photo” or “Video” correctly.
- Make Retake return to the camera without losing the reference image or crashing due to stale recording state.
- Make Discard return to the appropriate existing home/camera flow and release any preview resources.
- Disable actions while saving/sharing when necessary to prevent duplicate operations.

### Acceptance criteria

- Video can be shared when platform support is available.
- Retake returns to a usable camera screen.
- Discard does not claim that the media was saved.
- Photo share, retake, and discard remain functional.

### Verification

Run `npm run typecheck` and manually test all preview actions for both media types.

---

## Task 9 — Permissions and App Configuration Review

**Files:** `app.json`, `app/settings.tsx`, and any required permission-related screen code.

### Steps

- Confirm that the existing camera permission covers video recording for the target platforms.
- Determine whether audio recording is enabled by the chosen API. If microphone access is required:
  - add the minimum required iOS and Android permission/configuration;
  - use a clear privacy description;
  - request it only when the user starts video recording or at the appropriate user-initiated point;
  - expose its state in settings only if the app actually manages it.
- Do not request microphone permission if the Phase 4 implementation intentionally records video without audio.
- Confirm that media-library save permissions cover video assets on the supported platforms.
- Update settings copy only when the actual implementation requires it.
- Do not weaken or remove existing permission handling.

### Acceptance criteria

- Required permissions are declared accurately and minimally.
- Permission denial produces an actionable path to settings.
- App configuration contains no invented permissions or misleading descriptions.

### Verification

Run the appropriate Expo configuration inspection command available in the environment and run `npm run typecheck`.

---

## Task 10 — Focused Tests and Static Verification

**Files:** Existing test locations if present; otherwise add only focused testable helpers if the repository has a test setup.

### Steps

- Inspect whether the repository has a test runner before adding tests.
- Add focused coverage only where the existing test setup supports it, prioritizing:
  - mode selection defaults to photo;
  - start/stop guards prevent duplicate recording;
  - missing video URI becomes an error;
  - explicit media type is passed to preview;
  - duplicate save attempts are blocked;
  - photo behavior remains selected by default.
- Do not create a fake test script or claim native camera behavior is covered by unit tests.
- Run the available checks from `package.json` and repository documentation.

### Required checks

```bash
npm run typecheck
git diff --check
```

Also run the repository's actual test, lint, format, and build scripts if they exist. Report unavailable scripts honestly.

---

## Task 11 — Physical Device Verification

**Required:** Physical iOS and/or Android device supported by the project.

### Test matrix

- [ ] Camera permission granted; Photo mode captures and previews a photo.
- [ ] Camera permission denied; UI provides recovery/settings guidance.
- [ ] Video mode is selectable and clearly shown.
- [ ] Video starts only after the camera is ready.
- [ ] Recording indicator and elapsed time are visible.
- [ ] Repeated start/stop taps do not create duplicate recordings.
- [ ] Reference overlay remains visible while composing video.
- [ ] Saved video does not contain the reference overlay.
- [ ] Video preview plays or shows a clear playback error.
- [ ] Video saves to the device gallery after permission is granted.
- [ ] Gallery permission denial does not show false success.
- [ ] Video share works where supported.
- [ ] Retake preserves the reference image and returns to the camera.
- [ ] Discard returns safely without saving.
- [ ] Backgrounding during recording leaves no stuck timer or recording state.
- [ ] Existing photo capture/save/share/retake behavior still works.

Record device model, OS version, and any unsupported platform behavior in the final implementation summary.

---

## Task 12 — Documentation, Diff Review, and Completion Report

### Documentation

- Update `README.md` only if the user-facing feature or run instructions need to be documented.
- Update `ARCHITECTURE.md` if the implemented media flow, permissions, routes, or component relationships changed and the file exists or is required by the project engineering standard.
- Add a meaningful entry to `DECISIONS.md` if a real architectural decision was made, such as selecting a preview package or choosing audio/no-audio behavior.
- Update `SECURITY_REVIEW.md` if permissions, microphone access, media storage, or other security-relevant behavior changed.
- Do not invent implementation details or claim physical-device checks that were not executed.

### Final review

Run:

```bash
git status --short
git diff --check
git diff
```

Confirm that only Phase 4 files and necessary implementation files changed. Remove debug logs, temporary files, unused imports, and accidental formatting churn.

### Completion criteria

- [ ] All required behavior in `plan/phase4.md` is implemented.
- [ ] Photo mode has no regression.
- [ ] Video mode records, previews, saves, shares, retakes, and discards correctly within supported platform limits.
- [ ] Overlay is excluded from the recorded video.
- [ ] TypeScript and available automated checks pass.
- [ ] Physical-device results are documented honestly.
- [ ] Security and architecture documentation reflect meaningful implementation changes.
