# CodePulse - Smart Coding Wellness Assistant

CodePulse is a Chrome extension designed to help students improve their coding skills by monitoring coding behavior, focus level, typing patterns, wellness signals, and stuck moments during programming practice.

The project acts as a frustration-aware coding coach. It does not directly give the final answer. Instead, it detects when a student may be stuck, stressed, or repeatedly making mistakes and provides guided hints, debugging tips, and session feedback.

## Project Title

Smart Coding Wellness Assistant for Improving Students Coding Skills

## Problem Statement

Many beginner programmers struggle while solving coding problems because they:

- get stuck and do not know the next step;
- repeatedly make corrections while debugging;
- become stressed or mentally tired during coding;
- lose focus during long coding sessions;
- copy solutions instead of learning problem-solving;
- do not track their coding improvement over time.

CodePulse solves this problem by combining typing behavior analysis, facial wellness detection, stuck detection, guided hints, and session history into a single browser-based assistant.

## Objectives

- Monitor student coding activity during online programming practice.
- Detect correction rate, typing speed, inactivity, and session duration.
- Use facial expression analysis to identify possible stress or fatigue signals.
- Detect stuck moments and debugging struggles.
- Provide guided hints without directly revealing the final solution.
- Generate session reports to help students understand their learning behavior.
- Improve coding discipline, debugging confidence, and problem-solving habits.

## Key Features

- Coding wellness score starting from 100
- Keystroke and typing speed tracking
- Correction/error rate analysis
- Session timer
- Facial expression based wellness monitoring
- Frustration-aware stuck detection
- Problem-solving stage tracker
- Guided hint coach
- Debugging coach
- Smart recommendations
- Session history and learning report
- Privacy-first design: actual code text is not stored

## Architecture Diagram

```mermaid
flowchart TD
    U[Student / User] --> B[Chrome Browser]
    B --> C[Content Script<br/>content.js]
    B --> S[Side Panel Dashboard<br/>sidepanel.html + sidepanel.js]
    B --> P[Popup UI<br/>popup.html + popup.js]

    C -->|Keyboard events<br/>correction flag only| BG[Background Service Worker<br/>background.js]
    BG -->|Typing stats| S

    S --> CAM[Webcam Access<br/>getUserMedia API]
    CAM --> FACE[Pretrained Face API Models<br/>Expression Detection]
    FACE --> S

    S --> ANALYTICS[Analysis Engine]
    BG --> ANALYTICS

    ANALYTICS --> SCORE[Coding Wellness Score]
    ANALYTICS --> STUCK[Stuck / Frustration Detection]
    ANALYTICS --> STAGE[Problem-Solving Stage Tracker]
    ANALYTICS --> HINT[Guided Hint Coach]
    ANALYTICS --> DEBUG[Debugging Coach]

    SCORE --> DASH[Dashboard Output]
    STUCK --> DASH
    STAGE --> DASH
    HINT --> DASH
    DEBUG --> DASH

    DASH --> STORAGE[Chrome Local Storage<br/>Session History]
    DASH --> NOTIFY[Chrome Notifications / Wellness Overlay]
```

## System Workflow

```mermaid
flowchart LR
    A[Student starts coding] --> B[Extension captures safe typing statistics]
    B --> C[Dashboard receives session stats]
    C --> D[Camera detects facial expression signals]
    D --> E[Analysis engine calculates wellness score]
    E --> F{Student stuck or frustrated?}
    F -->|Yes| G[Show guided hint and debugging tip]
    F -->|No| H[Continue monitoring]
    G --> I[Save session report]
    H --> I
    I --> J[Student reviews progress history]
```

## Module Description

### 1. Content Script

File: `content.js`

The content script runs on supported webpages and listens for typing activity. It does not store the actual code typed by the student. It only sends safe statistics such as keystroke activity and whether the key was a correction key.

### 2. Background Service Worker

File: `background.js`

The background service worker receives typing events and calculates:

- total keystrokes;
- typing speed;
- correction rate;
- average key hold time;
- session time;
- inactivity time.

It sends updated statistics to the side panel dashboard.

### 3. Side Panel Dashboard

Files: `sidepanel.html`, `sidepanel.js`

The dashboard displays all student coding analytics. It includes the coding wellness score, session statistics, camera wellness section, frustration-aware coach, guided hints, debugging tips, and session history.

### 4. Facial Wellness Detection

Files: `face-api.min.js`, `models/`

CodePulse uses pretrained face-api models to detect facial expression signals such as happy, sad, angry, and neutral. These signals are used as wellness indicators to estimate possible stress or fatigue.

### 5. Frustration-Aware Coach

The coach analyzes typing behavior and wellness signals to detect:

- long pauses;
- repeated corrections;
- slow progress;
- high frustration risk;
- debugging struggle.

Based on these signals, it provides hints and debugging suggestions.

### 6. Session History

CodePulse uses Chrome local storage to save recent session reports. A saved session includes:

- score;
- session time;
- typing speed;
- correction rate;
- problem-solving stage;
- main issue;
- stuck moments.

## Technologies Used

- HTML
- CSS
- JavaScript
- Chrome Extension Manifest V3
- Chrome Side Panel API
- Chrome Storage API
- Chrome Notifications API
- JavaScript MediaDevices API
- face-api.js
- Pretrained facial expression recognition models

## How to Run the Project

1. Open Google Chrome.
2. Go to:

```text
chrome://extensions
```

3. Enable Developer Mode.
4. Click Load unpacked.
5. Select the `CodePulse` project folder.
6. Open a coding website such as LeetCode, HackerRank, CodeChef, Programiz, or OneCompiler.
7. Click the CodePulse extension icon.
8. Open the dashboard.
9. Allow camera permission if required.
10. Start coding and observe the dashboard updates.

## Privacy and Safety

CodePulse is designed with privacy in mind:

- It does not store actual code typed by the student.
- It only tracks safe typing statistics.
- Webcam data is processed locally in the browser.
- Session history is stored locally using Chrome storage.
- The system gives learning hints but does not directly provide final solutions.

## Use Case

A student solving a coding problem may pause for a long time, make many corrections, or show signs of stress. CodePulse detects this pattern and suggests a useful next step such as:

- break the problem into input, process, and output;
- write pseudocode before coding;
- check loop conditions and return statements;
- debug one small part instead of rewriting everything;
- take a short reset break if frustration is detected.

## Expected Outcome

The system helps students:

- improve coding discipline;
- reduce careless mistakes;
- develop better debugging habits;
- avoid copying solutions too quickly;
- understand their learning behavior;
- improve confidence during programming practice.

## Future Enhancements

- Add Hugging Face based reflection emotion analysis.
- Add progress charts for weekly improvement.
- Add coding topic weakness detection.
- Add AI-based personalized hint generation.
- Add teacher dashboard for student learning analytics.
- Add support for more coding platforms.
- Add exportable session reports.

## Project Summary

CodePulse is a smart Chrome extension that combines coding behavior analysis, facial wellness detection, stuck detection, and guided learning support. It helps students improve their coding skills by identifying frustration and debugging struggles early, then providing practical hints and feedback without directly giving the final answer.
