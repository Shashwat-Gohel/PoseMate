# PoseMate — Phase 4: Videography Support

> **Goal:** Allow users to record videos through the existing PoseMate camera viewfinder while continuing to use a reference image as a visual overlay guide. The overlay must remain a guide only and must not be embedded in the recorded video.

## 1. Scope

Phase 4 adds video recording to the existing camera workflow. Users should be able to:

- Switch between **Photo** and **Video** capture modes.
- Keep the existing reference-image overlay visible while composing a shot.
- Start and stop video recording from the camera screen.
- See an unmistakable recording state, including elapsed duration.
- Review the recorded video on the existing preview flow or a video-capable preview state.
- Save the final video to the device gallery.
- Discard and retake a video without losing the selected reference or overlay setup.

The existing photo workflow must continue to work unchanged.

## 2. Product Behavior

### Camera mode selector

Add a compact mode selector near the shutter controls:

- **Photo**: existing still-image capture behavior.
- **Video**: video recording behavior.

The selected mode must be visually clear and accessible to screen readers.

### Video recording flow

1. User opens the camera with or without a reference image.
2. User selects **Video**.
3. User composes the shot using the live camera and optional reference overlay.
4. User taps the record control to start recording.
5. The control changes to a clear stop state and the elapsed recording time is shown.
6. User taps stop, or recording stops because a supported limit or camera failure is reached.
7. The app navigates to a video preview state.
8. User can save the video, discard it, or retake it.

The reference overlay is a UI-only guide and must not be present in the saved video file.

### Recording controls

The video mode should preserve the camera controls that are supported by the current implementation:

- Front/rear camera switch when the device supports it.
- Torch/flash behavior appropriate for video.
- Camera zoom.
- Reference overlay drag, scale, rotation, flip, lock, reset, and opacity controls before and during recording, unless the native camera API requires controls to be disabled during recording.

If a control cannot safely change during recording, keep its state stable and communicate that limitation through the UI rather than applying a partial or misleading change.

## 3. Technical Approach

### Camera layer

- Extend `app/camera.tsx` to maintain a photo/video capture mode and recording state.
- Use the existing `expo-camera` integration and its supported video recording API; do not add a second camera library.
- Keep the preview and overlay rendered as separate UI layers so the overlay cannot be burned into the native recording output.
- Store the returned video URI in navigation parameters or an equivalent existing app-level flow, following the current photo preview pattern.
- Ensure recording is stopped and camera resources are cleaned up when the screen loses focus or unmounts.

### Preview and gallery export

- Extend `app/preview.tsx`, or introduce a narrowly scoped video-preview route if the current photo preview assumptions make that safer.
- Render a video preview using an existing project dependency or the platform capability already available through Expo.
- Save the video using the existing `expo-media-library` permission and asset-creation flow.
- Keep photo preview and save behavior backward compatible.

### Navigation and types

- Add an explicit media type to the preview flow, such as `photo` or `video`, rather than inferring type from a URI string.
- Validate missing, empty, or unsupported media URIs before rendering or saving.
- Preserve the current retake and discard navigation behavior.

### Configuration and permissions

- Inspect `app.json` and the existing settings permission flow before changing configuration.
- Add only the platform permission/configuration required by the chosen Expo camera API and current SDK.
- Keep permission requests user-initiated and explain failures with actionable UI.
- Update the settings screen if video recording introduces a distinct permission or capability that users need to manage.

## 4. UX and Accessibility Requirements

- Use the existing dark theme and design tokens from `constants/theme.ts`.
- The record control must have a descriptive `accessibilityLabel` and state-aware hint, for example, “Start video recording” and “Stop video recording.”
- Show recording duration in a readable format such as `00:00`.
- Make recording state obvious without relying on color alone; include text, icon, or animation.
- Prevent accidental navigation away while recording, or stop recording safely before navigation.
- Handle denied camera or media-library permissions with the same settings guidance already used by the app.
- Respect device safe areas and landscape/portrait behavior already supported by the application.

## 5. Edge Cases and Failure Handling

- Camera permission denied or revoked while opening the camera.
- Media-library permission denied while saving the result.
- User leaves the camera screen while recording.
- App moves to the background during recording.
- Recording API returns no URI or an invalid URI.
- Device storage is full or the save operation fails.
- Unsupported device/camera capability.
- Very short recordings that produce no usable file.
- Repeated start/stop taps and duplicate save attempts.
- Retake after a video has been saved or discarded.
- Existing photo capture and overlay behavior regresses after adding the mode selector.

Errors should leave the app in a recoverable state and must not claim that a video was saved when the media-library operation failed.

## 6. Likely Files and Components

These paths must be verified against the implementation before editing:

| Area | Likely files | Planned change |
|---|---|---|
| Camera UI and capture | `app/camera.tsx` | Add mode selection, recording state, timer, start/stop flow, and cleanup |
| Preview | `app/preview.tsx` or a new video preview route | Render, discard, retake, and save video results while preserving photos |
| Navigation | `app/_layout.tsx` | Register a new route only if a separate video preview screen is needed |
| Settings/permissions | `app/settings.tsx` | Update permission status/help if required after inspection |
| App configuration | `app.json` | Add only required camera/media configuration |
| Tests/checks | Existing test locations or new focused tests | Cover mode switching, recording state, navigation, and save failures |
| Documentation | `README.md`, `ARCHITECTURE.md`, `DECISIONS.md`, `SECURITY_REVIEW.md` | Update only after implementation changes the documented architecture or creates meaningful decisions/findings |

## 7. Acceptance Criteria

- [ ] The camera screen offers Photo and Video modes.
- [ ] Existing photo capture, preview, save, retake, and discard behavior still works.
- [ ] Video mode starts and stops recording through the supported Expo camera API.
- [ ] Recording state and elapsed duration are visible and accessible.
- [ ] The reference overlay remains available as a composition guide and is excluded from the recorded video.
- [ ] A recorded video can be previewed, discarded, retaken, and saved to the device gallery.
- [ ] Permission denial, missing URI, storage failure, backgrounding, and unsupported capability are handled without a crash or false success message.
- [ ] Repeated taps cannot create overlapping recordings or duplicate saves.
- [ ] TypeScript checks pass.
- [ ] Relevant tests, lint/format checks, and a production build check pass where configured.
- [ ] Physical-device verification confirms camera recording and gallery save behavior; simulator-only verification is insufficient for final sign-off.

## 8. Verification Plan

1. Inspect the current camera, preview, settings, app configuration, and package scripts.
2. Implement the smallest compatible extension using the existing Expo camera/media-library stack.
3. Run the focused tests or add focused coverage for the new state transitions.
4. Run `npm run typecheck`.
5. Run the repository's available lint, formatting, and build checks.
6. Test on a physical iOS and/or Android device as supported by the project:
   - permission grant and denial;
   - photo mode regression;
   - video start/stop;
   - overlay exclusion from saved video;
   - preview, save, discard, and retake;
   - backgrounding and storage failure behavior.
7. Review the final diff and update project engineering documentation when the implementation is complete.

## 9. Out of Scope for Phase 4

- Video editing, trimming, filters, music, or transitions.
- Audio mixing or separate audio-track editing.
- Cloud uploads, accounts, sharing feeds, or social publishing.
- AI pose tracking or automatic overlay alignment.
- Background recording after leaving the camera screen.
- A new video-processing backend or third-party upload service.

## 10. Open Implementation Decisions

These decisions should be made after inspecting the current code and SDK behavior:

- Whether video preview belongs in the existing `app/preview.tsx` or needs a separate route.
- Whether a maximum recording duration is required for the first release.
- Whether audio is enabled by default and how microphone permission should be presented.
- Which camera controls remain mutable during recording on each supported platform.
- Whether the app should preserve the last selected mode between sessions or default to Photo.
